export interface Attribution {
  text: string;
  url: string;
  html: string;
}

export interface CurrentPrice {
  area: string;
  priceOre: number;
  priceVatOre: number;
  eurMwh: number;
  intervalStartUtc: string;
  intervalEndUtc: string;
  attribution: Attribution | null;
}

export interface HourlyPrice {
  startUtc: string;
  endUtc: string;
  priceOre: number;
  priceVatOre: number;
  eurMwh: number;
  hourLabel: string;
}

export interface CheapestWindow {
  hours: number;
  startUtc: string;
  endUtc: string;
  priceOre: number;
  startLocal: string;
  endLocal: string;
}

export interface DaySummary {
  area: string;
  date: string;
  averageOre: number;
  minOre: number;
  maxOre: number;
  minStartUtc: string;
  maxStartUtc: string;
  minHourLocal: string;
  maxHourLocal: string;
  cheapestWindows: CheapestWindow[];
  attribution: Attribution | null;
  isTomorrow: boolean;
  isAvailable: boolean;
}

export interface HourlyResponse {
  area: string;
  date: string;
  prices: HourlyPrice[];
}

export interface HistoryDay {
  date: string;
  averageOre: number;
  minOre: number;
  maxOre: number;
  dataPoints: number;
}

export interface HistoryResponse {
  area: string;
  from: string;
  to: string;
  days: HistoryDay[];
}

export interface AreaComparison {
  area: string;
  areaName: string;
  todayAverageOre: number;
  isAvailable: boolean;
}

export interface ElectricityArea {
  code: string;
  name: string;
  country: string;
  timezone: string;
}

export interface SmartShiftRequest {
  area: string;
  activityName: string;
  energyKwh: number;
  durationMinutes: number;
  earliestStart: string;
  latestEnd: string;
}

export interface SmartShiftRecommendation {
  area: string;
  activityName: string;
  recommendedStartUtc: string;
  recommendedEndUtc: string;
  recommendedStartLocal: string;
  recommendedEndLocal: string;
  estimatedCostSek: number;
  immediateCostSek: number;
  estimatedSavingsSek: number;
  estimatedSavingsPercent: number;
  reasonText: string;
  windowPrices: HourlyPrice[];
}
