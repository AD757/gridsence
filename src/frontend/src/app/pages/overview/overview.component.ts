import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, Subject, takeUntil } from 'rxjs';
import { startWith } from 'rxjs/operators';
import { LucideAngularModule, WashingMachine, Zap, Wind, Utensils, type LucideIconData } from 'lucide-angular';

import { PriceApiService } from '../../services/price-api.service';
import { AreaSelectorService, SWEDISH_AREAS } from '../../services/area-selector.service';
import { I18nService } from '../../services/i18n.service';
import { StatTileComponent } from '../../components/stat-tile/stat-tile.component';
import { PriceChartComponent } from '../../components/price-chart/price-chart.component';
import { AreaStripComponent } from '../../components/area-strip/area-strip.component';
import { CheapestWindowComponent } from '../../components/cheapest-window/cheapest-window.component';
import { AttributionComponent } from '../../components/attribution/attribution.component';
import { DatePickerComponent } from '../../components/date-picker/date-picker.component';
import {
  CurrentPrice, DaySummary, HourlyResponse,
  AreaComparison, SmartShiftRecommendation
} from '../../models/price.models';
export interface QuickPreset {
  key: string;
  labelEn: string;
  labelSv: string;
  energyKwh: number;
  durationMinutes: number;
  icon: LucideIconData;
}

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    StatTileComponent, PriceChartComponent, AreaStripComponent,
    CheapestWindowComponent, AttributionComponent,
    LucideAngularModule, DatePickerComponent
  ],
  templateUrl: './overview.component.html'
})
export class OverviewComponent implements OnInit, OnDestroy {
  private api = inject(PriceApiService);
  public areaService = inject(AreaSelectorService);
  private i18n = inject(I18nService);

  private destroy$ = new Subject<void>();
  current = signal<CurrentPrice | null>(null);
  summary = signal<DaySummary | null>(null);
  hourly = signal<HourlyResponse | null>(null);
  comparison = signal<AreaComparison[]>([]);
  loading = signal(true);
  lastUpdated = signal<Date | null>(null);

  selectedDate = signal<string>(this.todayString());

  // Smart Shift live widget
  smartPresets: QuickPreset[] = [
    { key: 'washing',    labelEn: 'Washing machine', labelSv: 'Tvättmaskin',    energyKwh: 1.0, durationMinutes: 120, icon: WashingMachine },
    { key: 'dishwasher', labelEn: 'Dishwasher',      labelSv: 'Diskmaskin',     energyKwh: 1.2, durationMinutes: 90,  icon: Utensils },
    { key: 'ev',         labelEn: 'EV charging',      labelSv: 'Elbilsladdning', energyKwh: 20,  durationMinutes: 240, icon: Zap },
    { key: 'dryer',      labelEn: 'Tumble dryer',     labelSv: 'Torktumlare',    energyKwh: 3.0, durationMinutes: 60,  icon: Wind },
  ];
  activePreset = signal<QuickPreset>(this.smartPresets[0]);
  smartResult = signal<SmartShiftRecommendation | null>(null);
  smartLoading = signal(false);

  areas = SWEDISH_AREAS;
  t = computed(() => this.i18n.t());
  lang = computed(() => this.i18n.lang());
  readonly selectedArea = computed(() => this.areaService.selectedArea());

  readonly minDate = '2023-01-01';
  readonly maxDate = computed(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });

  readonly isToday = computed(() => this.selectedDate() === this.todayString());
  readonly isTomorrow = computed(() => this.selectedDate() === this.tomorrowString());

  readonly dateLabelDisplay = computed(() => {
    const tr = this.t();
    const locale = this.lang() === 'sv' ? 'sv-SE' : 'en-GB';
    if (this.isToday()) return `${tr.overview_date_today}, ${this.formatDateLong(new Date(), locale)}`;
    if (this.isTomorrow()) return `${tr.overview_date_tomorrow}, ${this.formatDateLong(this.tomorrowDate(), locale)}`;
    return this.formatDateLong(new Date(this.selectedDate() + 'T12:00:00Z'), locale);
  });

  readonly chartTitle = computed(() => {
    const tr = this.t();
    if (this.isToday()) return tr.overview_chart_title;
    if (this.isTomorrow()) return tr.overview_date_tomorrow;
    const locale = this.lang() === 'sv' ? 'sv-SE' : 'en-GB';
    return this.formatDateLong(new Date(this.selectedDate() + 'T12:00:00Z'), locale);
  });

  readonly currentPriceDisplay = computed(() => {
    if (!this.isToday()) return this.summary()?.averageOre?.toFixed(1) ?? '—';
    return this.current()?.priceOre.toFixed(1) ?? '—';
  });

  readonly currentPriceTileLabel = computed(() =>
    this.isToday() ? this.t().overview_tile_current : this.t().overview_tile_average
  );

  readonly peakLabel = computed(() => {
    const s = this.summary();
    if (!s?.isAvailable) return '';
    return `Peak at ${s.maxHourLocal} · ${s.maxOre.toFixed(1)} öre/kWh`;
  });

  readonly insight = computed(() => {
    const s = this.summary();
    const tr = this.t();
    if (!s?.isAvailable || !s.cheapestWindows.length) return null;
    const minHour = new Date(s.minStartUtc).getHours();
    if (minHour >= 0 && minHour < 6)
      return { title: tr.overview_insight_night_title, body: tr.overview_insight_night_body };
    if (minHour >= 6 && minHour < 12)
      return { title: tr.overview_insight_morning_title, body: tr.overview_insight_morning_body };
    return { title: tr.overview_insight_flexible_title, body: tr.overview_insight_flexible_body };
  });

  presetLabel(p: QuickPreset): string {
    return this.lang() === 'sv' ? p.labelSv : p.labelEn;
  }

  ngOnInit(): void {
    this.loadAll();
    interval(5 * 60 * 1000).pipe(
      takeUntil(this.destroy$),
      startWith(0)
    ).subscribe(() => { if (this.isToday()) this.loadCurrent(); });
    this.api.getAreaComparison().subscribe(c => this.comparison.set(c));
    this.runSmartShift(this.activePreset());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  changeArea(code: string): void {
    this.areaService.selectArea(code);
    this.loadAll();
    this.runSmartShift(this.activePreset());
  }

  onDatePickerChange(value: string): void {
    if (!value) return;
    this.selectedDate.set(value);
    this.loadAll();
  }

  selectPreset(p: QuickPreset): void {
    this.activePreset.set(p);
    this.runSmartShift(p);
  }

  runSmartShift(p: QuickPreset): void {
    this.smartLoading.set(true);
    this.smartResult.set(null);
    const area = this.areaService.selectedArea().code;
    const now = new Date();
    const latestEnd = new Date();
    latestEnd.setDate(latestEnd.getDate() + 1);
    latestEnd.setHours(23, 0, 0, 0);

    this.api.getSmartShiftRecommendation({
      area,
      activityName: p.labelEn,
      energyKwh: p.energyKwh,
      durationMinutes: p.durationMinutes,
      earliestStart: now.toISOString(),
      latestEnd: latestEnd.toISOString()
    }).subscribe(r => {
      this.smartResult.set(r);
      this.smartLoading.set(false);
    });
  }

  private loadAll(): void {
    this.loading.set(true);
    const area = this.areaService.selectedArea().code;
    const isTomorrow = this.isTomorrow();

    if (isTomorrow) {
      this.api.getTomorrowSummary(area).subscribe(s => { this.summary.set(s); this.loading.set(false); });
    } else {
      const dateParam = this.isToday() ? undefined : this.selectedDate();
      this.api.getDaySummary(area, dateParam).subscribe(s => { this.summary.set(s); this.loading.set(false); });
    }

    const hourlyDate = this.isToday() ? undefined : this.selectedDate();
    this.api.getHourlyPrices(area, hourlyDate).subscribe(h => this.hourly.set(h));

    if (this.isToday()) this.loadCurrent();
    else this.current.set(null);
  }

  private loadCurrent(): void {
    const area = this.areaService.selectedArea().code;
    this.api.getCurrentPrice(area).subscribe(c => {
      this.current.set(c);
      this.lastUpdated.set(new Date());
    });
  }

  formatUpdated(d: Date | null): string {
    if (!d) return '';
    return d.toLocaleTimeString('sv-SE', {
      timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
    });
  }

  private formatDateLong(d: Date, locale: string): string {
    return d.toLocaleDateString(locale, {
      weekday: 'long', day: 'numeric', month: 'long',
      timeZone: 'Europe/Stockholm'
    });
  }

  todayString(): string {
    return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
  }

  private tomorrowString(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
  }

  private tomorrowDate(): Date {
    const d = new Date(); d.setDate(d.getDate() + 1); return d;
  }

  barWidth(ore: number): number {
    const prices = this.smartResult()?.windowPrices.map(p => p.priceOre) ?? [];
    const max = prices.length ? Math.max(...prices) : ore;
    return max > 0 ? Math.round((ore / max) * 100) : 0;
  }
}
