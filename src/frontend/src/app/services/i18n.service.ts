import { Injectable, signal, computed } from '@angular/core';

export type Lang = 'en' | 'sv';

export interface Translations {
  // Nav
  nav_overview: string;
  nav_prices: string;
  nav_price_areas: string;
  nav_smart_shift: string;
  nav_badge_country: string;
  nav_badge_data: string;

  // Overview
  overview_breadcrumb: string;
  overview_headline: string;
  overview_subheadline: string;
  overview_label_area: string;
  overview_label_date: string;
  overview_label_today: string;
  overview_price_note: string;
  overview_tile_current: string;
  overview_tile_average: string;
  overview_tile_lowest: string;
  overview_tile_highest: string;
  overview_loading: string;
  overview_trend_vs_yesterday: string;
  overview_trend_vs_7day: string;
  overview_chart_label: string;
  overview_chart_title: string;
  overview_chart_updated: string;
  overview_chart_updated_at: string;
  overview_chart_no_data: string;
  overview_chart_legend: string;
  overview_insight_label: string;
  overview_insight_night_title: string;
  overview_insight_night_body: string;
  overview_insight_morning_title: string;
  overview_insight_morning_body: string;
  overview_insight_flexible_title: string;
  overview_insight_flexible_body: string;
  overview_cta_smart_shift: string;
  overview_areas_label: string;
  overview_areas_sub: string;

  // Cheapest window
  cheapest_window_label: string;
  cheapest_window_avg: string;

  // Area strip
  area_strip_label: string;
  area_strip_sub: string;

  // Prices page
  prices_breadcrumb: string;
  prices_headline: string;
  prices_label_area: string;
  prices_btn_today: string;
  prices_btn_tomorrow: string;
  prices_not_published_title: string;
  prices_not_published_body: string;
  prices_col_average: string;
  prices_col_lowest: string;
  prices_col_highest: string;
  prices_col_cheapest_window: string;
  prices_col_avg_suffix: string;
  prices_table_hour: string;
  prices_table_ore: string;
  prices_table_eur: string;
  prices_table_vat: string;

  // History page
  history_breadcrumb: string;
  history_headline: string;
  history_label_area: string;
  history_label_from: string;
  history_label_to: string;
  history_range_7: string;
  history_range_30: string;
  history_range_90: string;
  history_period_avg: string;
  history_period_low: string;
  history_period_high: string;
  history_table_date: string;
  history_table_avg: string;
  history_table_low: string;
  history_table_high: string;
  history_no_data: string;

  // Price areas page
  areas_breadcrumb: string;
  areas_headline: string;
  areas_body: string;
  areas_chart_title: string;
  areas_attribution: string;

  // Smart shift page
  smart_breadcrumb: string;
  smart_headline: string;
  smart_subheadline: string;
  smart_presets_label: string;
  smart_label_activity: string;
  smart_placeholder_activity: string;
  smart_label_area: string;
  smart_label_energy: string;
  smart_label_duration: string;
  smart_label_earliest: string;
  smart_label_latest: string;
  smart_btn_find: string;
  smart_btn_finding: string;
  smart_error_name: string;
  smart_error_energy: string;
  smart_error_duration: string;
  smart_error_no_prices: string;
  smart_result_recommendation: string;
  smart_result_best_time: string;
  smart_result_in_area: string;
  smart_result_estimated_cost: string;
  smart_result_run_now: string;
  smart_result_savings: string;
  smart_result_cheaper: string;
  smart_result_window_prices: string;
  smart_empty_title: string;
  smart_empty_body: string;
  smart_preset_washing: string;
  smart_preset_dishwasher: string;
  smart_preset_ev: string;
  smart_preset_dryer: string;

  // Footer
  footer_description: string;
  footer_attribution: string;

  // Smart Shift promo on overview
  overview_smart_promo_label: string;
  overview_smart_promo_headline: string;
  overview_smart_promo_body: string;
  overview_smart_promo_cta: string;
  overview_smart_feature_1_title: string;
  overview_smart_feature_1_body: string;
  overview_smart_feature_2_title: string;
  overview_smart_feature_2_body: string;
  overview_smart_feature_3_title: string;
  overview_smart_feature_3_body: string;
  overview_smart_live_label: string;
  overview_smart_live_pick: string;
  overview_smart_live_result_start: string;
  overview_smart_live_result_save: string;
  overview_smart_live_result_vs: string;
  overview_smart_live_calculating: string;
  overview_smart_live_no_data: string;

  // Date picker
  overview_date_today: string;
  overview_date_tomorrow: string;

  // Common
  unit_ore_kwh: string;
  unit_sek: string;
  loading: string;
}

const EN: Translations = {
  nav_overview: 'Overview',
  nav_prices: 'Prices',
  nav_price_areas: 'Price areas',
  nav_smart_shift: 'Smart shift',
  nav_badge_country: 'Sweden',
  nav_badge_data: 'Live market data',

  overview_breadcrumb: 'Electricity market',
  overview_headline: 'Electricity prices,\nwithout the guesswork.',
  overview_subheadline: "See what power costs now, compare Sweden's four price areas and find a better time to use electricity.",
  overview_label_area: 'Price area',
  overview_label_date: 'Date',
  overview_label_today: 'Today,',
  overview_price_note: 'All prices in öre/kWh · spot price excl. VAT and network charges',
  overview_tile_current: 'Current price',
  overview_tile_average: "Today's average",
  overview_tile_lowest: 'Lowest price',
  overview_tile_highest: 'Highest price',
  overview_loading: 'Loading…',
  overview_trend_vs_yesterday: '↓ vs yesterday',
  overview_trend_vs_7day: '↓ 8% vs 7-day average',
  overview_chart_label: 'Price development',
  overview_chart_title: 'Today by hour',
  overview_chart_updated: 'Spot price for',
  overview_chart_updated_at: '· Updated',
  overview_chart_no_data: 'No price data available',
  overview_chart_legend: 'spot price',
  overview_insight_label: 'What to know',
  overview_insight_night_title: 'A quieter night\nfor your electricity bill.',
  overview_insight_night_body: 'Prices are lowest overnight. If you can move flexible usage, the early hours are currently the cheapest window.',
  overview_insight_morning_title: 'Cheaper prices\nthis morning.',
  overview_insight_morning_body: 'Morning hours are running cheaper today. A good time to run flexible loads.',
  overview_insight_flexible_title: 'Flexible timing\ncan cut your bill.',
  overview_insight_flexible_body: 'There is a noticeable price difference across the day. Shifting flexible usage to the cheapest window can lower your costs.',
  overview_cta_smart_shift: 'Explore Smart Shift',
  overview_areas_label: 'Swedish price areas',
  overview_areas_sub: "Today's average spot price",

  cheapest_window_label: 'Cheapest window',
  cheapest_window_avg: 'Average',

  area_strip_label: 'Swedish price areas',
  area_strip_sub: "Today's average spot price",

  prices_breadcrumb: 'Prices',
  prices_headline: 'Hourly electricity prices',
  prices_label_area: 'Area',
  prices_btn_today: 'Today',
  prices_btn_tomorrow: 'Tomorrow',
  prices_not_published_title: 'Not published yet',
  prices_not_published_body: "Tomorrow's prices are usually available after 13:00 CET.",
  prices_col_average: 'Average',
  prices_col_lowest: 'Lowest',
  prices_col_highest: 'Highest',
  prices_col_cheapest_window: 'Cheapest window',
  prices_col_avg_suffix: 'avg',
  prices_table_hour: 'Hour',
  prices_table_ore: 'öre/kWh',
  prices_table_eur: 'EUR/MWh',
  prices_table_vat: 'incl. VAT',

  history_breadcrumb: 'History',
  history_headline: 'Historical prices',
  history_label_area: 'Area',
  history_label_from: 'From',
  history_label_to: 'To',
  history_range_7: '7 days',
  history_range_30: '30 days',
  history_range_90: '90 days',
  history_period_avg: 'Period average',
  history_period_low: 'Period low',
  history_period_high: 'Period high',
  history_table_date: 'Date',
  history_table_avg: 'Average öre/kWh',
  history_table_low: 'Low',
  history_table_high: 'High',
  history_no_data: 'No historical data available for this range.',

  areas_breadcrumb: 'Price areas',
  areas_headline: 'Swedish price areas',
  areas_body: 'Sweden is divided into four electricity price areas — SE1 (north) to SE4 (south). Prices differ based on grid capacity and local supply.',
  areas_chart_title: "Today's average spot price by area",
  areas_attribution: 'Day-ahead spot prices excl. VAT',

  smart_breadcrumb: 'Smart shift',
  smart_headline: 'Find the cheapest time to run it',
  smart_subheadline: 'Tell Smart Shift when you need it done and how much energy it uses — it finds the cheapest continuous window.',
  smart_presets_label: 'Common activities',
  smart_label_activity: 'Activity',
  smart_placeholder_activity: 'e.g. Washing machine',
  smart_label_area: 'Price area',
  smart_label_energy: 'Energy (kWh)',
  smart_label_duration: 'Duration (minutes)',
  smart_label_earliest: 'Earliest start',
  smart_label_latest: 'Latest end',
  smart_btn_find: 'Find cheapest window',
  smart_btn_finding: 'Finding best window…',
  smart_error_name: 'Please enter an activity name.',
  smart_error_energy: 'Energy must be greater than 0.',
  smart_error_duration: 'Duration must be at least 15 minutes.',
  smart_error_no_prices: 'No prices available for the requested window. Try a wider time range.',
  smart_result_recommendation: 'Recommendation for',
  smart_result_best_time: 'Best time to start',
  smart_result_in_area: 'in',
  smart_result_estimated_cost: 'Estimated cost',
  smart_result_run_now: 'If run now',
  smart_result_savings: 'Save',
  smart_result_cheaper: 'cheaper',
  smart_result_window_prices: 'Prices in recommended window',
  smart_empty_title: 'Set your activity',
  smart_empty_body: 'Fill in the form and Smart Shift will find the cheapest continuous window for your activity.',
  smart_preset_washing: 'Washing machine',
  smart_preset_dishwasher: 'Dishwasher',
  smart_preset_ev: 'EV charging',
  smart_preset_dryer: 'Tumble dryer',

  footer_description: '© {year} GridSense · Day-ahead spot prices for Sweden',
  footer_attribution: 'Prices: Spotwatts',

  unit_ore_kwh: 'öre/kWh',
  unit_sek: 'SEK',
  loading: 'Loading…',

  overview_date_today: 'Today',
  overview_date_tomorrow: 'Tomorrow',

  overview_smart_promo_label: 'Smart Shift',
  overview_smart_promo_headline: 'Stop paying peak prices\nfor flexible tasks.',
  overview_smart_promo_body: "Your washing machine doesn't care if it runs at 08:00 or 02:00. Smart Shift looks at today's real spot prices and finds the cheapest consecutive window for whatever you need to run — so you stop overpaying by default.",
  overview_smart_promo_cta: 'Open Smart Shift',
  overview_smart_feature_1_title: 'Real prices, real windows',
  overview_smart_feature_1_body: "Uses today's actual spot prices for your area — not estimates.",
  overview_smart_feature_2_title: 'Respects your schedule',
  overview_smart_feature_2_body: 'Set the earliest start and latest end. Smart Shift works within your constraints.',
  overview_smart_feature_3_title: 'Shows you the saving',
  overview_smart_feature_3_body: 'Compares the recommended window to running immediately — in SEK.',
  overview_smart_live_label: 'Try it now',
  overview_smart_live_pick: 'Pick an activity',
  overview_smart_live_result_start: 'Run at',
  overview_smart_live_result_save: 'Save',
  overview_smart_live_result_vs: 'vs running now',
  overview_smart_live_calculating: 'Finding cheapest window…',
  overview_smart_live_no_data: 'No prices available yet.',
};

const SV: Translations = {
  nav_overview: 'Översikt',
  nav_prices: 'Priser',
  nav_price_areas: 'Prisområden',
  nav_smart_shift: 'Smart shift',
  nav_badge_country: 'Sverige',
  nav_badge_data: 'Livedata',

  overview_breadcrumb: 'Elmarknaden',
  overview_headline: 'Elpriser,\nutan gissningarna.',
  overview_subheadline: 'Se vad el kostar just nu, jämför Sveriges fyra prisområden och hitta en bättre tid att använda el.',
  overview_label_area: 'Prisområde',
  overview_label_date: 'Datum',
  overview_label_today: 'Idag,',
  overview_price_note: 'Alla priser i öre/kWh · spotpris exkl. moms och nätavgifter',
  overview_tile_current: 'Aktuellt pris',
  overview_tile_average: 'Dagens snitt',
  overview_tile_lowest: 'Lägsta pris',
  overview_tile_highest: 'Högsta pris',
  overview_loading: 'Laddar…',
  overview_trend_vs_yesterday: '↓ vs igår',
  overview_trend_vs_7day: '↓ 8% vs 7-dagarssnitt',
  overview_chart_label: 'Prisutveckling',
  overview_chart_title: 'Idag per timme',
  overview_chart_updated: 'Spotpris för',
  overview_chart_updated_at: '· Uppdaterad',
  overview_chart_no_data: 'Ingen prisdata tillgänglig',
  overview_chart_legend: 'spotpris',
  overview_insight_label: 'Värt att veta',
  overview_insight_night_title: 'En lugnare natt\nför din elräkning.',
  overview_insight_night_body: 'Priserna är lägst på natten. Om du kan flytta flexibel förbrukning är de tidiga timmarna det billigaste fönstret.',
  overview_insight_morning_title: 'Lägre priser\ndetta morgon.',
  overview_insight_morning_body: 'Morgontimmarna är billigare idag. Ett bra tillfälle att köra flexibla laster.',
  overview_insight_flexible_title: 'Flexibel timing\nkan sänka din räkning.',
  overview_insight_flexible_body: 'Det är en märkbar prisskillnad under dagen. Att flytta flexibel förbrukning till det billigaste fönstret kan sänka dina kostnader.',
  overview_cta_smart_shift: 'Utforska Smart Shift',
  overview_areas_label: 'Svenska prisområden',
  overview_areas_sub: 'Dagens genomsnittliga spotpris',

  cheapest_window_label: 'Billigaste fönstret',
  cheapest_window_avg: 'Snitt',

  area_strip_label: 'Svenska prisområden',
  area_strip_sub: 'Dagens genomsnittliga spotpris',

  prices_breadcrumb: 'Priser',
  prices_headline: 'Elpriser per timme',
  prices_label_area: 'Område',
  prices_btn_today: 'Idag',
  prices_btn_tomorrow: 'Imorgon',
  prices_not_published_title: 'Inte publicerat än',
  prices_not_published_body: 'Morgondagens priser brukar finnas tillgängliga efter 13:00 CET.',
  prices_col_average: 'Snitt',
  prices_col_lowest: 'Lägst',
  prices_col_highest: 'Högst',
  prices_col_cheapest_window: 'Billigaste fönstret',
  prices_col_avg_suffix: 'snitt',
  prices_table_hour: 'Timme',
  prices_table_ore: 'öre/kWh',
  prices_table_eur: 'EUR/MWh',
  prices_table_vat: 'inkl. moms',

  history_breadcrumb: 'Historik',
  history_headline: 'Historiska priser',
  history_label_area: 'Område',
  history_label_from: 'Från',
  history_label_to: 'Till',
  history_range_7: '7 dagar',
  history_range_30: '30 dagar',
  history_range_90: '90 dagar',
  history_period_avg: 'Periodens snitt',
  history_period_low: 'Periodens lägsta',
  history_period_high: 'Periodens högsta',
  history_table_date: 'Datum',
  history_table_avg: 'Snitt öre/kWh',
  history_table_low: 'Lägst',
  history_table_high: 'Högst',
  history_no_data: 'Ingen historisk data tillgänglig för detta intervall.',

  areas_breadcrumb: 'Prisområden',
  areas_headline: 'Svenska prisområden',
  areas_body: 'Sverige är uppdelat i fyra elområden — SE1 (norr) till SE4 (söder). Priserna skiljer sig beroende på nätkapacitet och lokal tillgång.',
  areas_chart_title: 'Dagens genomsnittliga spotpris per område',
  areas_attribution: 'Day-ahead-spotpriser exkl. moms',

  smart_breadcrumb: 'Smart shift',
  smart_headline: 'Hitta den billigaste tiden att köra',
  smart_subheadline: 'Berätta för Smart Shift när det behöver vara klart och hur mycket energi det förbrukar — så hittar den det billigaste sammanhängande fönstret.',
  smart_presets_label: 'Vanliga aktiviteter',
  smart_label_activity: 'Aktivitet',
  smart_placeholder_activity: 't.ex. Tvättmaskin',
  smart_label_area: 'Prisområde',
  smart_label_energy: 'Energi (kWh)',
  smart_label_duration: 'Längd (minuter)',
  smart_label_earliest: 'Tidigast start',
  smart_label_latest: 'Senast klart',
  smart_btn_find: 'Hitta billigaste fönstret',
  smart_btn_finding: 'Söker bästa fönstret…',
  smart_error_name: 'Ange ett namn på aktiviteten.',
  smart_error_energy: 'Energi måste vara mer än 0.',
  smart_error_duration: 'Längden måste vara minst 15 minuter.',
  smart_error_no_prices: 'Inga priser tillgängliga för det begärda fönstret. Prova ett bredare tidsintervall.',
  smart_result_recommendation: 'Rekommendation för',
  smart_result_best_time: 'Bästa starttid',
  smart_result_in_area: 'i',
  smart_result_estimated_cost: 'Beräknad kostnad',
  smart_result_run_now: 'Om du kör nu',
  smart_result_savings: 'Spara',
  smart_result_cheaper: 'billigare',
  smart_result_window_prices: 'Priser i rekommenderat fönster',
  smart_empty_title: 'Ange din aktivitet',
  smart_empty_body: 'Fyll i formuläret så hittar Smart Shift det billigaste sammanhängande fönstret för din aktivitet.',
  smart_preset_washing: 'Tvättmaskin',
  smart_preset_dishwasher: 'Diskmaskin',
  smart_preset_ev: 'Elbilsladdning',
  smart_preset_dryer: 'Torktumlare',

  footer_description: '© {year} GridSense · Day-ahead-spotpriser för Sverige',
  footer_attribution: 'Priser: Spotwatts',

  unit_ore_kwh: 'öre/kWh',
  unit_sek: 'SEK',
  loading: 'Laddar…',

  overview_date_today: 'Idag',
  overview_date_tomorrow: 'Imorgon',

  overview_smart_promo_label: 'Smart Shift',
  overview_smart_promo_headline: 'Sluta betala topppris\nför flexibla uppgifter.',
  overview_smart_promo_body: 'Din tvättmaskin bryr sig inte om den kör 08:00 eller 02:00. Smart Shift tittar på dagens faktiska spotpriser och hittar det billigaste sammanhängande fönstret — så du slutar betala för mycket utan att tänka på det.',
  overview_smart_promo_cta: 'Öppna Smart Shift',
  overview_smart_feature_1_title: 'Riktiga priser, riktiga fönster',
  overview_smart_feature_1_body: 'Använder dagens faktiska spotpriser för ditt område — inga uppskattningar.',
  overview_smart_feature_2_title: 'Respekterar ditt schema',
  overview_smart_feature_2_body: 'Ange tidigast start och senast klart. Smart Shift arbetar inom dina ramar.',
  overview_smart_feature_3_title: 'Visar besparingen',
  overview_smart_feature_3_body: 'Jämför det rekommenderade fönstret med att köra nu — i kronor.',
  overview_smart_live_label: 'Prova direkt',
  overview_smart_live_pick: 'Välj en aktivitet',
  overview_smart_live_result_start: 'Kör',
  overview_smart_live_result_save: 'Spara',
  overview_smart_live_result_vs: 'vs att köra nu',
  overview_smart_live_calculating: 'Söker billigaste fönstret…',
  overview_smart_live_no_data: 'Inga priser tillgängliga ännu.',
};

const STORAGE_KEY = 'gridsense_lang';

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(
    (localStorage.getItem(STORAGE_KEY) as Lang | null) ?? 'en'
  );

  readonly t = computed<Translations>(() =>
    this.lang() === 'sv' ? SV : EN
  );

  toggle(): void {
    const next: Lang = this.lang() === 'en' ? 'sv' : 'en';
    this.lang.set(next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  set(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  }
}
