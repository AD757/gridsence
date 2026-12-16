namespace GridSense.Application.DTOs;

public record PriceIntervalDto(
    DateTime StartUtc,
    DateTime EndUtc,
    /// <summary>Price in öre/kWh excl. VAT</summary>
    decimal PriceOre,
    decimal PriceVatOre,
    decimal EurMwh
);

public record CurrentPriceDto(
    string Area,
    decimal PriceOre,
    decimal PriceVatOre,
    decimal EurMwh,
    DateTime IntervalStartUtc,
    DateTime IntervalEndUtc,
    AttributionDto? Attribution
);

public record DaySummaryDto(
    string Area,
    DateOnly Date,
    decimal AverageOre,
    decimal MinOre,
    decimal MaxOre,
    DateTime MinStartUtc,
    DateTime MaxStartUtc,
    string MinHourLocal,
    string MaxHourLocal,
    List<CheapestWindowDto> CheapestWindows,
    AttributionDto? Attribution,
    bool IsTomorrow,
    bool IsAvailable
);

public record CheapestWindowDto(
    int Hours,
    DateTime StartUtc,
    DateTime EndUtc,
    decimal PriceOre,
    string StartLocal,
    string EndLocal
);

public record HourlyPriceDto(
    DateTime StartUtc,
    DateTime EndUtc,
    decimal PriceOre,
    decimal PriceVatOre,
    decimal EurMwh,
    string HourLabel
);

public record HistoryDayDto(
    DateOnly Date,
    decimal AverageOre,
    decimal MinOre,
    decimal MaxOre,
    int DataPoints
);

public record AreaComparisonDto(
    string Area,
    string AreaName,
    decimal TodayAverageOre,
    bool IsAvailable
);

public record AttributionDto(
    string Text,
    string Url,
    string Html
);

public record SmartShiftRequestDto(
    string Area,
    string ActivityName,
    decimal EnergyKwh,
    int DurationMinutes,
    DateTime EarliestStart,
    DateTime LatestEnd
);

public record SmartShiftRecommendationDto(
    string Area,
    string ActivityName,
    DateTime RecommendedStartUtc,
    DateTime RecommendedEndUtc,
    string RecommendedStartLocal,
    string RecommendedEndLocal,
    decimal EstimatedCostSek,
    decimal ImmediateCostSek,
    decimal EstimatedSavingsSek,
    decimal EstimatedSavingsPercent,
    string ReasonText,
    List<HourlyPriceDto> WindowPrices
);
