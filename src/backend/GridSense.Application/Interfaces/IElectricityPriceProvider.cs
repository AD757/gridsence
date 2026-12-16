using GridSense.Application.DTOs;

namespace GridSense.Application.Interfaces;

/// <summary>
/// Abstracts an external electricity price data source.
/// All implementations must return normalized DTOs in UTC.
/// </summary>
public interface IElectricityPriceProvider
{
    string ProviderName { get; }

    Task<SpotwattsDayResponse?> GetDayPricesAsync(string area, DateOnly date, CancellationToken ct = default);
    Task<SpotwattsDayResponse?> GetTodayAsync(string area, CancellationToken ct = default);

    /// <summary>Returns null when tomorrow's prices are not yet published (404).</summary>
    Task<SpotwattsDayResponse?> GetTomorrowAsync(string area, CancellationToken ct = default);

    Task<SpotwattsNowResponse?> GetCurrentPriceAsync(string area, CancellationToken ct = default);
}
