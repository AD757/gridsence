using GridSense.Domain.Enums;

namespace GridSense.Domain.Entities;

public class PriceSynchronization
{
    public long Id { get; set; }
    public string Area { get; set; } = default!;
    public DateOnly Date { get; set; }
    public string Source { get; set; } = "spotwatts";
    public SyncStatus Status { get; set; }
    public int RecordsFetched { get; set; }
    public int RecordsInserted { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
}
