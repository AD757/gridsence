namespace GridSense.Domain.Entities;

public class PriceAlertEvent
{
    public long Id { get; set; }
    public long PriceAlertId { get; set; }
    public PriceAlert Alert { get; set; } = default!;

    /// <summary>Price that triggered the alert in öre/kWh.</summary>
    public decimal TriggeredPriceOre { get; set; }

    public DateTime TriggeredAt { get; set; } = DateTime.UtcNow;
    public DateTime IntervalStartUtc { get; set; }
}
