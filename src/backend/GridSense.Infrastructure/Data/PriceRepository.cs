using GridSense.Application.Interfaces;
using GridSense.Domain.Entities;
using GridSense.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace GridSense.Infrastructure.Data;

public class PriceRepository : IPriceRepository
{
    private readonly GridSenseDbContext _db;

    public PriceRepository(GridSenseDbContext db) => _db = db;

    public async Task<List<ElectricityPrice>> GetHourlyPricesAsync(
        string area, DateOnly date, CancellationToken ct = default)
    {
        var start = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var end = start.AddDays(1).AddHours(2); // Generous window for DST (25-hour days)

        return await _db.ElectricityPrices
            .Where(p => p.Area == area
                     && p.Resolution == PriceResolution.Hourly
                     && p.StartUtc >= start
                     && p.StartUtc < end)
            .OrderBy(p => p.StartUtc)
            .ToListAsync(ct);
    }

    public async Task<List<ElectricityPrice>> GetIntervalPricesAsync(
        string area, DateOnly date, CancellationToken ct = default)
    {
        var start = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var end = start.AddDays(1).AddHours(2);

        return await _db.ElectricityPrices
            .Where(p => p.Area == area
                     && p.Resolution == PriceResolution.FifteenMinutes
                     && p.StartUtc >= start
                     && p.StartUtc < end)
            .OrderBy(p => p.StartUtc)
            .ToListAsync(ct);
    }

    public async Task<List<ElectricityPrice>> GetHistoricalHourlyAsync(
        string area, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var start = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var end = to.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddDays(1).AddHours(2);

        return await _db.ElectricityPrices
            .Where(p => p.Area == area
                     && p.Resolution == PriceResolution.Hourly
                     && p.StartUtc >= start
                     && p.StartUtc < end)
            .OrderBy(p => p.StartUtc)
            .ToListAsync(ct);
    }

    public async Task<bool> HasPricesForDayAsync(
        string area, DateOnly date, PriceResolution resolution, CancellationToken ct = default)
    {
        var start = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var end = start.AddDays(1).AddHours(2);

        return await _db.ElectricityPrices
            .AnyAsync(p => p.Area == area
                        && p.Resolution == resolution
                        && p.StartUtc >= start
                        && p.StartUtc < end, ct);
    }

    public async Task<int> UpsertPricesAsync(
        IEnumerable<ElectricityPrice> prices, CancellationToken ct = default)
    {
        int inserted = 0;

        foreach (var price in prices)
        {
            var existing = await _db.ElectricityPrices.FirstOrDefaultAsync(
                p => p.Area == price.Area
                  && p.StartUtc == price.StartUtc
                  && p.Resolution == price.Resolution
                  && p.Source == price.Source,
                ct);

            if (existing == null)
            {
                _db.ElectricityPrices.Add(price);
                inserted++;
            }
            else
            {
                existing.Price = price.Price;
                existing.PriceVat = price.PriceVat;
                existing.EurMwh = price.EurMwh;
                existing.UpdatedAt = DateTime.UtcNow;
            }
        }

        await _db.SaveChangesAsync(ct);
        return inserted;
    }

    public async Task<List<string>> GetAreasAsync(CancellationToken ct = default)
    {
        return await _db.ElectricityPrices
            .Select(p => p.Area)
            .Distinct()
            .OrderBy(a => a)
            .ToListAsync(ct);
    }
}
