using GridSense.Domain.Enums;

namespace GridSense.Domain.Entities;

/// <summary>
/// One price interval stored in UTC. price is SEK/kWh excl. VAT.
/// Multiply by 100 for öre/kWh when displaying.
/// </summary>
public class ElectricityPrice
{
    public long Id { get; set; }

    /// <summary>Swedish price area: SE1–SE4.</summary>
    public string Area { get; set; } = default!;

    /// <summary>Interval start, stored in UTC.</summary>
    public DateTime StartUtc { get; set; }

    /// <summary>Interval end, stored in UTC.</summary>
    public DateTime EndUtc { get; set; }

    /// <summary>Price excl. VAT in SEK/kWh.</summary>
    public decimal Price { get; set; }

    /// <summary>Price incl. VAT in SEK/kWh.</summary>
    public decimal PriceVat { get; set; }

    /// <summary>Auction price in EUR/MWh.</summary>
    public decimal EurMwh { get; set; }

    public PriceResolution Resolution { get; set; }

    /// <summary>Source identifier, e.g. "spotwatts".</summary>
    public string Source { get; set; } = "spotwatts";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
