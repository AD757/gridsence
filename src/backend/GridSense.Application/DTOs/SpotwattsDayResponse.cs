using System.Text.Json.Serialization;

namespace GridSense.Application.DTOs;

/// <summary>Deserialized response from Spotwatts /{zone}/today.json and /{zone}/{date}.json</summary>
public class SpotwattsDayResponse
{
    [JsonPropertyName("zone")] public string Zone { get; set; } = default!;
    [JsonPropertyName("country")] public string Country { get; set; } = default!;
    [JsonPropertyName("timezone")] public string Timezone { get; set; } = default!;
    [JsonPropertyName("currency")] public string Currency { get; set; } = default!;
    [JsonPropertyName("unit")] public string Unit { get; set; } = default!;
    [JsonPropertyName("date")] public string Date { get; set; } = default!;
    [JsonPropertyName("vat_rate")] public decimal VatRate { get; set; }
    [JsonPropertyName("resolution")] public int Resolution { get; set; }

    [JsonPropertyName("average")] public SpotwattsPricePoint? Average { get; set; }
    [JsonPropertyName("min")] public SpotwattsInterval? Min { get; set; }
    [JsonPropertyName("max")] public SpotwattsInterval? Max { get; set; }
    [JsonPropertyName("cheapest_windows")] public List<SpotwattsCheapestWindow> CheapestWindows { get; set; } = new();
    [JsonPropertyName("intervals")] public List<SpotwattsInterval> Intervals { get; set; } = new();
    [JsonPropertyName("hours")] public List<SpotwattsInterval> Hours { get; set; } = new();
    [JsonPropertyName("attribution")] public SpotwattsAttribution? Attribution { get; set; }
    [JsonPropertyName("page")] public string? Page { get; set; }
    [JsonPropertyName("source")] public string? Source { get; set; }
}

public class SpotwattsPricePoint
{
    [JsonPropertyName("price")] public decimal Price { get; set; }
    [JsonPropertyName("price_vat")] public decimal PriceVat { get; set; }
    [JsonPropertyName("eur_mwh")] public decimal EurMwh { get; set; }
}

public class SpotwattsInterval
{
    [JsonPropertyName("start")] public DateTimeOffset Start { get; set; }
    [JsonPropertyName("end")] public DateTimeOffset End { get; set; }
    [JsonPropertyName("price")] public decimal Price { get; set; }
    [JsonPropertyName("price_vat")] public decimal PriceVat { get; set; }
    [JsonPropertyName("eur_mwh")] public decimal EurMwh { get; set; }
}

public class SpotwattsCheapestWindow
{
    [JsonPropertyName("hours")] public int Hours { get; set; }
    [JsonPropertyName("start")] public DateTimeOffset Start { get; set; }
    [JsonPropertyName("end")] public DateTimeOffset End { get; set; }
    [JsonPropertyName("price")] public decimal Price { get; set; }
    [JsonPropertyName("price_vat")] public decimal PriceVat { get; set; }
    [JsonPropertyName("eur_mwh")] public decimal EurMwh { get; set; }
}

public class SpotwattsAttribution
{
    [JsonPropertyName("text")] public string Text { get; set; } = default!;
    [JsonPropertyName("url")] public string Url { get; set; } = default!;
    [JsonPropertyName("html")] public string Html { get; set; } = default!;
}

public class SpotwattsNowResponse
{
    [JsonPropertyName("zone")] public string Zone { get; set; } = default!;
    [JsonPropertyName("currency")] public string Currency { get; set; } = default!;
    [JsonPropertyName("unit")] public string Unit { get; set; } = default!;
    [JsonPropertyName("start")] public DateTimeOffset Start { get; set; }
    [JsonPropertyName("end")] public DateTimeOffset End { get; set; }
    [JsonPropertyName("price")] public decimal Price { get; set; }
    [JsonPropertyName("price_vat")] public decimal PriceVat { get; set; }
    [JsonPropertyName("eur_mwh")] public decimal EurMwh { get; set; }
    [JsonPropertyName("vat_rate")] public decimal VatRate { get; set; }
    [JsonPropertyName("attribution")] public SpotwattsAttribution? Attribution { get; set; }
}
