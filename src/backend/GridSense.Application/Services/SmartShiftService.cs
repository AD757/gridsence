using GridSense.Application.DTOs;
using GridSense.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace GridSense.Application.Services;

/// <summary>
/// Finds the cheapest continuous time window for a flexible activity.
/// Uses a sliding window over real hourly prices from the DB or provider.
/// </summary>
public class SmartShiftService
{
    private static readonly TimeZoneInfo StockholmTz =
        TimeZoneInfo.FindSystemTimeZoneById("Europe/Stockholm");

    private readonly IPriceRepository _repo;
    private readonly IElectricityPriceProvider _provider;
    private readonly ILogger<SmartShiftService> _logger;

    public SmartShiftService(
        IPriceRepository repo,
        IElectricityPriceProvider provider,
        ILogger<SmartShiftService> logger)
    {
        _repo = repo;
        _provider = provider;
        _logger = logger;
    }

    public async Task<SmartShiftRecommendationDto?> RecommendAsync(
        SmartShiftRequestDto request, CancellationToken ct = default)
    {
        // Gather hourly prices covering the [earliest, latest] window
        var from = DateOnly.FromDateTime(request.EarliestStart.ToUniversalTime());
        var to = DateOnly.FromDateTime(request.LatestEnd.ToUniversalTime());

        var allPrices = new List<HourlyPriceDto>();
        for (var d = from; d <= to; d = d.AddDays(1))
        {
            var hours = await GetHoursAsync(request.Area, d, ct);
            allPrices.AddRange(hours);
        }

        // Filter to only the hours within the user's constraint window
        var eligible = allPrices
            .Where(h => h.StartUtc >= request.EarliestStart.ToUniversalTime()
                     && h.EndUtc <= request.LatestEnd.ToUniversalTime())
            .OrderBy(h => h.StartUtc)
            .ToList();

        if (eligible.Count == 0)
        {
            _logger.LogWarning("No eligible prices for SmartShift in [{Start},{End}]",
                request.EarliestStart, request.LatestEnd);
            return null;
        }

        // Convert duration to whole hours (round up)
        int durationHours = (int)Math.Ceiling(request.DurationMinutes / 60.0);
        durationHours = Math.Max(1, durationHours);

        if (eligible.Count < durationHours)
        {
            // Not enough hours; use all available
            durationHours = eligible.Count;
        }

        // Sliding window — find minimum average price over `durationHours` consecutive hours
        var bestStart = 0;
        var bestAvg = decimal.MaxValue;

        for (int i = 0; i <= eligible.Count - durationHours; i++)
        {
            // Check hours are actually consecutive (no gaps)
            bool consecutive = true;
            for (int j = i; j < i + durationHours - 1; j++)
            {
                if ((eligible[j + 1].StartUtc - eligible[j].EndUtc).TotalMinutes > 1)
                {
                    consecutive = false;
                    break;
                }
            }
            if (!consecutive) continue;

            var avg = eligible.Skip(i).Take(durationHours).Average(h => h.PriceOre);
            if (avg < bestAvg)
            {
                bestAvg = avg;
                bestStart = i;
            }
        }

        var window = eligible.Skip(bestStart).Take(durationHours).ToList();
        if (window.Count == 0) return null;

        var windowStart = window.First().StartUtc;
        var windowEnd = window.Last().EndUtc;
        var windowAvgOre = window.Average(h => h.PriceOre);

        // Immediate cost: use the first available hours from now
        var immediatePrices = eligible.Take(durationHours).ToList();
        var immediateAvgOre = immediatePrices.Count > 0
            ? immediatePrices.Average(h => h.PriceOre)
            : windowAvgOre;

        // Convert öre/kWh → SEK/kWh for cost calculation
        var estimatedCostSek = Math.Round(request.EnergyKwh * windowAvgOre / 100, 2);
        var immediateCostSek = Math.Round(request.EnergyKwh * immediateAvgOre / 100, 2);
        var savings = Math.Round(immediateCostSek - estimatedCostSek, 2);
        var savingsPct = immediateCostSek > 0
            ? Math.Round(savings / immediateCostSek * 100, 1)
            : 0;

        var localStart = TimeZoneInfo.ConvertTimeFromUtc(windowStart, StockholmTz);
        var localEnd = TimeZoneInfo.ConvertTimeFromUtc(windowEnd, StockholmTz);

        return new SmartShiftRecommendationDto(
            Area: request.Area,
            ActivityName: request.ActivityName,
            RecommendedStartUtc: windowStart,
            RecommendedEndUtc: windowEnd,
            RecommendedStartLocal: localStart.ToString("HH:mm"),
            RecommendedEndLocal: localEnd.ToString("HH:mm"),
            EstimatedCostSek: estimatedCostSek,
            ImmediateCostSek: immediateCostSek,
            EstimatedSavingsSek: savings,
            EstimatedSavingsPercent: savingsPct,
            ReasonText: BuildReasonText(localStart, localEnd, windowAvgOre, savings),
            WindowPrices: window
        );
    }

    private async Task<List<HourlyPriceDto>> GetHoursAsync(
        string area, DateOnly date, CancellationToken ct)
    {
        var dbPrices = await _repo.GetHourlyPricesAsync(area, date, ct);
        if (dbPrices.Count > 0)
        {
            return dbPrices.Select(p => new HourlyPriceDto(
                StartUtc: p.StartUtc,
                EndUtc: p.EndUtc,
                PriceOre: Math.Round(p.Price * 100, 1),
                PriceVatOre: Math.Round(p.PriceVat * 100, 1),
                EurMwh: p.EurMwh,
                HourLabel: p.StartUtc.ToString("HH")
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
            HourLabel: h.Start.ToString("HH")
        )).ToList();
    }

    private static string BuildReasonText(
        DateTime localStart, DateTime localEnd, decimal avgOre, decimal savings)
    {
        var timeStr = $"{localStart:HH:mm}–{localEnd:HH:mm}";
        if (savings > 0)
            return $"Running between {timeStr} saves approximately {savings:0.00} SEK compared to running now.";
        return $"The cheapest window is {timeStr} at {avgOre:0.0} öre/kWh.";
    }
}
