namespace GridSense.Domain.Entities;

public class PriceAlert
{
    public long Id { get; set; }
    public string Area { get; set; } = default!;

    /// <summary>Threshold in öre/kWh.</summary>
    public decimal ThresholdOre { get; set; }

    /// <summary>true = alert when price is below threshold, false = above.</summary>
    public bool AlertBelow { get; set; }

    public bool IsActive { get; set; } = true;
    public string? Label { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PriceAlertEvent> Events { get; set; } = new List<PriceAlertEvent>();
}
