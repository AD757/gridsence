using GridSense.Domain.Entities;

namespace GridSense.Application.Interfaces;

public interface IAlertRepository
{
    Task<List<PriceAlert>> GetActiveAlertsAsync(string area, CancellationToken ct = default);
    Task<PriceAlert> CreateAsync(PriceAlert alert, CancellationToken ct = default);
    Task AddEventAsync(PriceAlertEvent alertEvent, CancellationToken ct = default);
}
