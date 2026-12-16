using GridSense.Domain.Entities;
using GridSense.Domain.Enums;

namespace GridSense.Application.Interfaces;

public interface IPriceRepository
{
    Task<List<ElectricityPrice>> GetHourlyPricesAsync(string area, DateOnly date, CancellationToken ct = default);
    Task<List<ElectricityPrice>> GetIntervalPricesAsync(string area, DateOnly date, CancellationToken ct = default);
    Task<List<ElectricityPrice>> GetHistoricalHourlyAsync(string area, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<bool> HasPricesForDayAsync(string area, DateOnly date, PriceResolution resolution, CancellationToken ct = default);
    Task<int> UpsertPricesAsync(IEnumerable<ElectricityPrice> prices, CancellationToken ct = default);
    Task<List<string>> GetAreasAsync(CancellationToken ct = default);
}
