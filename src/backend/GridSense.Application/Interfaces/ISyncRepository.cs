using GridSense.Domain.Entities;
using GridSense.Domain.Enums;

namespace GridSense.Application.Interfaces;

public interface ISyncRepository
{
    Task<PriceSynchronization> CreateAsync(PriceSynchronization sync, CancellationToken ct = default);
    Task UpdateAsync(PriceSynchronization sync, CancellationToken ct = default);
    Task<PriceSynchronization?> GetLatestAsync(string area, DateOnly date, CancellationToken ct = default);
}
