using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using GridSense.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace GridSense.Application.Services;

/// <summary>
/// Returns normalized price data from either the DB (history) or the provider (live).
/// All öre values are SEK/kWh × 100.
/// Timestamps are in UTC; callers convert to Europe/Stockholm for display.
/// </summary>
public class PriceQueryService
{
    private static readonly TimeZoneInfo StockholmTz =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Stockholm");

    private readonly IPriceRepository _repo;
    private readonly IElectricityPriceProvider _provider;
    private readonly ILogger<PriceQueryService> _logger;

    public PriceQueryService(
        IPriceRepository repo,
        IElectricityPriceProvider provider,
        ILogger<PriceQueryService> logger)
    {
        _repo = repo;
        _provider = provider;
        _logger = logger;
    }

    public async Task<CurrentPriceDto?> GetCurrentPriceAsync(string area, CancellationToken ct = default)
    {
        var now = await _provider.GetCurrentPriceAsync(area, ct);
        if (now == null) return null;

        return new CurrentPriceDto(
            Area: now.Zone,
            PriceOre: Math.Round(now.Price * 100, 1),
            PriceVatOre: Math.Round(now.PriceVat * 100, 1),
            EurMwh: now.EurMwh,
            IntervalStartUtc: now.Start.UtcDateTime,
            IntervalEndUtc: now.End.UtcDateTime,
            Attribution: now.Attribution == null ? null : new AttributionDto(
                now.Attribution.Text,
                now.Attribution.Url,
                now.Attribution.Html)
        );
    }

    public async Task<List<HourlyPriceDto>> GetHourlyPricesAsync(
        string area, DateOnly date, CancellationToken ct = default)
    {
        // Prefer DB data
        var dbPrices = await _repo.GetHourlyPricesAsync(area, date, ct);

        if (dbPrices.Count > 0)
        {
            return dbPrices.Select(p => new HourlyPriceDto(
                StartUtc: p.StartUtc,
                EndUtc: p.EndUtc,
                PriceOre: Math.Round(p.Price * 100, 1),
                PriceVatOre: Math.Round(p.PriceVat * 100, 1),
                EurMwh: p.EurMwh,
                HourLabel: FormatHourLocal(p.StartUtc)
            )).ToList();
        }

        // Fall back to provider
        var response = await _provider.GetDayPricesAsync(area, date, ct);
        if (response == null) return [];

        return response.Hours.Select(h => new HourlyPriceDto(
            StartUtc: h.Start.UtcDateTime,
            EndUtc: h.End.UtcDateTime,
            PriceOre: Math.Round(h.Price * 100, 1),
            PriceVatOre: Math.Round(h.PriceVat * 100, 1),
            EurMwh: h.EurMwh,
            HourLabel: FormatHourLocal(h.Start.UtcDateTime)
        )).ToList();
    }

    public async Task<DaySummaryDto?> GetDaySummaryAsync(
        string area, DateOnly date, bool isTomorrow = false, CancellationToken ct = default)
    {
        SpotwattsDayResponse? response = isTomorrow
            ? await _provider.GetTomorrowAsync(area, ct)
            : await _provider.GetTodayAsync(area, ct);

        if (response == null)
        {
            return new DaySummaryDto(area, date, 0, 0, 0,
                DateTime.MinValue, DateTime.MinValue, "", "",
                [], null, isTomorrow, false);
        }

        var cheapestWindows = response.CheapestWindows.Select(w => new CheapestWindowDto(
            Hours: w.Hours,
            StartUtc: w.Start.UtcDateTime,
            EndUtc: w.End.UtcDateTime,
            PriceOre: Math.Round(w.Price * 100, 1),
            StartLocal: FormatHourLocal(w.Start.UtcDateTime),
            EndLocal: FormatHourLocal(w.End.UtcDateTime)
        )).ToList();

        return new DaySummaryDto(
            Area: response.Zone,
            Date: DateOnly.Parse(response.Date),
            AverageOre: response.Average == null ? 0 : Math.Round(response.Average.Price * 100, 1),
            MinOre: response.Min == null ? 0 : Math.Round(response.Min.Price * 100, 1),
            MaxOre: response.Max == null ? 0 : Math.Round(response.Max.Price * 100, 1),
            MinStartUtc: response.Min?.Start.UtcDateTime ?? DateTime.MinValue,
            MaxStartUtc: response.Max?.Start.UtcDateTime ?? DateTime.MinValue,
            MinHourLocal: response.Min == null ? "" : FormatHourRangeLocal(response.Min.Start.UtcDateTime, response.Min.End.UtcDateTime),
            MaxHourLocal: response.Max == null ? "" : FormatHourRangeLocal(response.Max.Start.UtcDateTime, response.Max.End.UtcDateTime),
            CheapestWindows: cheapestWindows,
            Attribution: response.Attribution == null ? null : new AttributionDto(
                response.Attribution.Text,
                response.Attribution.Url,
                response.Attribution.Html),
            IsTomorrow: isTomorrow,
            IsAvailable: true
        );
    }

    public async Task<List<HistoryDayDto>> GetHistoryAsync(
        string area, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var prices = await _repo.GetHistoricalHourlyAsync(area, from, to, ct);

        return prices
            .GroupBy(p => DateOnly.FromDateTime(
                TimeZoneInfo.ConvertTimeFromUtc(p.StartUtc, StockholmTz)))
            .OrderBy(g => g.Key)
            .Select(g => new HistoryDayDto(
                Date: g.Key,
                AverageOre: Math.Round(g.Average(p => p.Price) * 100, 1),
                MinOre: Math.Round(g.Min(p => p.Price) * 100, 1),
                MaxOre: Math.Round(g.Max(p => p.Price) * 100, 1),
                DataPoints: g.Count()
            ))
            .ToList();
    }

    public async Task<List<AreaComparisonDto>> GetAreaComparisonAsync(CancellationToken ct = default)
    {
        var areas = new[] { ("SE1", "Luleå"), ("SE2", "Sundsvall"), ("SE3", "Stockholm"), ("SE4", "Malmö") };
        var result = new List<AreaComparisonDto>();

        foreach (var (code, name) in areas)
        {
            try
            {
                var response = await _provider.GetTodayAsync(code, ct);
                result.Add(new AreaComparisonDto(
                    Area: code,
                    AreaName: name,
                    TodayAverageOre: response?.Average == null ? 0 : Math.Round(response.Average.Price * 100, 1),
                    IsAvailable: response != null
                ));
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to get comparison data for {Area}", code);
                result.Add(new AreaComparisonDto(code, name, 0, false));
            }
        }

        return result;
    }

    private static string FormatHourLocal(DateTime utc)
    {
        var local = TimeZoneInfo.ConvertTimeFromUtc(utc, StockholmTz);
        return local.ToString("HH:mm");
    }

    private static string FormatHourRangeLocal(DateTime startUtc, DateTime endUtc)
    {
        var start = TimeZoneInfo.ConvertTimeFromUtc(startUtc, StockholmTz);
        var end = TimeZoneInfo.ConvertTimeFromUtc(endUtc, StockholmTz);
        return $"{start:HH:mm}–{end:HH:mm}";
    }
}
