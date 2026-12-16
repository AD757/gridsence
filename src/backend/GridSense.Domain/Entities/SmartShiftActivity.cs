namespace GridSense.Domain.Entities;

public class SmartShiftActivity
{
    public long Id { get; set; }
    public string Name { get; set; } = default!;
    public string Area { get; set; } = default!;

    /// <summary>Energy consumption in kWh.</summary>
    public decimal EnergyKwh { get; set; }

    /// <summary>Activity duration in minutes.</summary>
    public int DurationMinutes { get; set; }

    public DateTime EarliestStart { get; set; }
    public DateTime LatestEnd { get; set; }

    /// <summary>Recommended start time (UTC), set after recommendation.</summary>
    public DateTime? RecommendedStartUtc { get; set; }

    /// <summary>Estimated spot cost in SEK at recommended time.</summary>
    public decimal? EstimatedCostSek { get; set; }

    /// <summary>Estimated cost if started immediately in SEK.</summary>
    public decimal? ImmediateCostSek { get; set; }

    /// <summary>Estimated savings in SEK.</summary>
    public decimal? EstimatedSavingsSek { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
