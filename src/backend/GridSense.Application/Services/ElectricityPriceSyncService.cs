using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace GridSense.Application.Services;

public class ElectricityPriceSyncService
{
    private static readonly string[] SwedishAreas = ["SE1", "SE2", "SE3", "SE4"];

    private readonly IElectricityPriceProvider _provider;
    private readonly IPriceRepository _priceRepository;
    private readonly ISyncRepository _syncRepository;
    private readonly ILogger<ElectricityPriceSyncService> _logger;

    public ElectricityPriceSyncService(
        IElectricityPriceProvider provider,
        IPriceRepository priceRepository,
        ISyncRepository syncRepository,
        ILogger<ElectricityPriceSyncService> logger)
    {
        _provider = provider;
        _priceRepository = priceRepository;
        _syncRepository = syncRepository;
        _logger = logger;
    }

    public async Task SyncAllAreasAsync(CancellationToken ct = default)
    {
        var stockholmTz = TimeZoneInfo.FindSystemTimeZoneById("Europe/Stockholm");
        var localNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, stockholmTz);
        var today = DateOnly.FromDateTime(localNow);
        var tomorrow = today.AddDays(1);

        foreach (var area in SwedishAreas)
        {
            await SyncDayAsync(area, today, isTomorrow: false, ct);
            await SyncDayAsync(area, tomorrow, isTomorrow: true, ct);
        }
    }

    public async Task SyncDayAsync(string area, DateOnly date, bool isTomorrow, CancellationToken ct = default)
    {
        var existing = await _syncRepository.GetLatestAsync(area, date, ct);

        // Skip today if already synced recently and have data; always re-check tomorrow
        if (!isTomorrow && existing?.Status == SyncStatus.Completed)
        {
            var hasData = await _priceRepository.HasPricesForDayAsync(area, date, PriceResolution.Hourly, ct);
            if (hasData)
            {
                _logger.LogDebug("Prices for {Area} on {Date} already in DB, skipping", area, date);
                return;
            }
        }

        var sync = await _syncRepository.CreateAsync(new PriceSynchronization
        {
            Area = area,
            Date = date,
            Source = _provider.ProviderName,
            Status = SyncStatus.InProgress,
            StartedAt = DateTime.UtcNow
        }, ct);

        try
        {
            SpotwattsDayResponse? response = isTomorrow
                ? await _provider.GetTomorrowAsync(area, ct)
                : await _provider.GetTodayAsync(area, ct);

            if (response == null)
            {
                sync.Status = isTomorrow ? SyncStatus.TomorrowUnavailable : SyncStatus.Failed;
                sync.ErrorMessage = isTomorrow ? "Tomorrow's prices not yet published" : "Provider returned null";
                sync.CompletedAt = DateTime.UtcNow;
                await _syncRepository.UpdateAsync(sync, ct);
                return;
            }

            var prices = NormalizePrices(response);
            var inserted = await _priceRepository.UpsertPricesAsync(prices, ct);

            sync.Status = SyncStatus.Completed;
            sync.RecordsFetched = prices.Count;
            sync.RecordsInserted = inserted;
            sync.CompletedAt = DateTime.UtcNow;
            await _syncRepository.UpdateAsync(sync, ct);

            _logger.LogInformation("Synced {Area} {Date}: {Inserted} records inserted", area, date, inserted);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to sync {Area} {Date}", area, date);
            sync.Status = SyncStatus.Failed;
            sync.ErrorMessage = ex.Message;
            sync.CompletedAt = DateTime.UtcNow;
            await _syncRepository.UpdateAsync(sync, ct);
        }
    }

    private static List<ElectricityPrice> NormalizePrices(SpotwattsDayResponse response)
    {
        var prices = new List<ElectricityPrice>();

        // Store hourly prices
        foreach (var hour in response.Hours)
        {
            prices.Add(new ElectricityPrice
            {
                Area = response.Zone,
                StartUtc = hour.Start.UtcDateTime,
                EndUtc = hour.End.UtcDateTime,
                Price = hour.Price,
                PriceVat = hour.PriceVat,
                EurMwh = hour.EurMwh,
                Resolution = PriceResolution.Hourly,
                Source = "spotwatts",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }

        // Store 15-minute interval prices (only available from 1 Oct 2025)
        if (response.Resolution == 15)
        {
            foreach (var interval in response.Intervals)
            {
                prices.Add(new ElectricityPrice
                {
                    Area = response.Zone,
                    StartUtc = interval.Start.UtcDateTime,
                    EndUtc = interval.End.UtcDateTime,
                    Price = interval.Price,
                    PriceVat = interval.PriceVat,
                    EurMwh = interval.EurMwh,
                    Resolution = PriceResolution.FifteenMinutes,
                    Source = "spotwatts",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        return prices;
    }

    public async Task SyncHistoricalRangeAsync(string area, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        for (var date = from; date <= to; date = date.AddDays(1))
        {
            var hasData = await _priceRepository.HasPricesForDayAsync(area, date, PriceResolution.Hourly, ct);
            if (hasData) continue;

            var response = await _provider.GetDayPricesAsync(area, date, ct);
            if (response == null) continue;

            var prices = NormalizePrices(response);
            await _priceRepository.UpsertPricesAsync(prices, ct);
            _logger.LogInformation("Historical sync {Area} {Date}: {Count} prices", area, date, prices.Count);

            // Brief delay to respect rate limits
            await Task.Delay(200, ct);
        }
    }
}
