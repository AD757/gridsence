using GridSense.Application.Interfaces;
using GridSense.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace GridSense.Infrastructure.Data;

public class AlertRepository : IAlertRepository
{
    private readonly GridSenseDbContext _db;

    public AlertRepository(GridSenseDbContext db) => _db = db;

    public async Task<List<PriceAlert>> GetActiveAlertsAsync(string area, CancellationToken ct = default)
    {
        return await _db.PriceAlerts
            .Where(a => a.Area == area && a.IsActive)
            .ToListAsync(ct);
    }

    public async Task<PriceAlert> CreateAsync(PriceAlert alert, CancellationToken ct = default)
    {
        _db.PriceAlerts.Add(alert);
        await _db.SaveChangesAsync(ct);
        return alert;
    }

    public async Task AddEventAsync(PriceAlertEvent alertEvent, CancellationToken ct = default)
    {
        _db.PriceAlertEvents.Add(alertEvent);
        await _db.SaveChangesAsync(ct);
    }
}
