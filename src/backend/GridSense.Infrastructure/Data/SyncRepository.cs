using GridSense.Application.Interfaces;
using GridSense.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace GridSense.Infrastructure.Data;

public class SyncRepository : ISyncRepository
{
    private readonly GridSenseDbContext _db;

    public SyncRepository(GridSenseDbContext db) => _db = db;

    public async Task<PriceSynchronization> CreateAsync(PriceSynchronization sync, CancellationToken ct = default)
    {
        _db.PriceSynchronizations.Add(sync);
        await _db.SaveChangesAsync(ct);
        return sync;
    }

    public async Task UpdateAsync(PriceSynchronization sync, CancellationToken ct = default)
    {
        _db.PriceSynchronizations.Update(sync);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<PriceSynchronization?> GetLatestAsync(
        string area, DateOnly date, CancellationToken ct = default)
    {
        return await _db.PriceSynchronizations
            .Where(s => s.Area == area && s.Date == date)
            .OrderByDescending(s => s.StartedAt)
            .FirstOrDefaultAsync(ct);
    }
}
