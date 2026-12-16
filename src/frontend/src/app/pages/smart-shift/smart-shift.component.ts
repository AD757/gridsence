import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, WashingMachine, Zap, Wind, Utensils, type LucideIconData } from 'lucide-angular';
import { PriceApiService } from '../../services/price-api.service';
import { AreaSelectorService, SWEDISH_AREAS } from '../../services/area-selector.service';
import { I18nService } from '../../services/i18n.service';
import { SmartShiftRecommendation } from '../../models/price.models';
import { DatePickerComponent } from '../../components/date-picker/date-picker.component';

interface ActivityPreset {
  key: 'washing' | 'dishwasher' | 'ev' | 'dryer';
  energyKwh: number;
  durationMinutes: number;
  icon: LucideIconData;
  nameEn: string;
  nameSv: string;
  descEn: string;
  descSv: string;
}

@Component({
  selector: 'app-smart-shift',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, DatePickerComponent],
  template: `
    <div class="gs-container pt-10 pb-16">
      <p class="gs-label mb-5">{{ t().smart_breadcrumb }}</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-charcoal mb-3 animate-fade-up">{{ t().smart_headline }}</h1>
      <p class="text-sm text-charcoal-400 max-w-lg mb-10">{{ t().smart_subheadline }}</p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-12">

        <!-- Left: inputs -->
        <div>
          <!-- Activity selector -->
          <div class="mb-8">
            <p class="gs-label mb-3">{{ t().smart_presets_label }}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              @for (p of presets; track p.key) {
                <button (click)="selectPreset(p)"
                  [attr.aria-pressed]="activePreset()?.key === p.key"
                  [attr.aria-label]="presetName(p) + ', ' + presetDesc(p)"
                  class="flex items-center gap-3 p-3 sm:p-4 rounded-sm border text-left
                         transition-all duration-150 active:scale-[0.98]"
                  [class]="activePreset()?.key === p.key
                    ? 'border-charcoal bg-charcoal text-canvas'
                    : 'border-charcoal-200 text-charcoal hover:border-charcoal hover:-translate-y-px hover:shadow-sm'">
                  <lucide-icon [img]="p.icon" [size]="16" [strokeWidth]="1.75"
                    class="shrink-0 opacity-70"></lucide-icon>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold leading-tight truncate">{{ presetName(p) }}</p>
                    <p class="text-xs mt-0.5 opacity-60 truncate">{{ presetDesc(p) }}</p>
                  </div>
                  <!-- Checkmark when selected -->
                  @if (activePreset()?.key === p.key) {
                    <svg class="ml-auto shrink-0 w-4 h-4 text-canvas opacity-80" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3 8l3.5 3.5L13 5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  }
                </button>
              }
            </div>
          </div>

          <div class="space-y-5">
            <!-- Area -->
            <div>
              <label class="gs-label mb-1.5 block" [attr.for]="'smart-area-select'">{{ t().smart_label_area }}</label>
              <select id="smart-area-select"
                class="gs-selector border border-charcoal-200 rounded-sm px-3 py-2.5 w-full"
                [(ngModel)]="area"
                [attr.aria-label]="t().smart_label_area"
                autocomplete="off">
                @for (a of areas; track a.code) {
                  <option [value]="a.code">{{ a.code }} · {{ a.name }}</option>
                }
              </select>
            </div>

            <!-- Time window: date picker + hour select -->
            <div class="space-y-4">
              <!-- Earliest start -->
              <div>
                <label class="gs-label mb-1.5 block">{{ t().smart_label_earliest }}</label>
                <div class="flex flex-col sm:flex-row gap-2">
                  <div class="flex-1 border border-charcoal-200 rounded-sm px-3 py-2.5 bg-transparent relative z-10">
                    <app-date-picker
                      [value]="startDate()"
                      [min]="todayIso()"
                      [max]="tomorrowIso()"
                      [label]="startDateLabel()"
                      variant="block"
                      (valueChange)="onStartDateChange($event)">
                    </app-date-picker>
                  </div>
                  <select
                    [ngModel]="startHour()"
                    (ngModelChange)="onStartHourChange($event)"
                    class="sm:w-28 text-sm border border-charcoal-200 rounded-sm px-3 py-2.5
                           bg-transparent focus:outline-none focus:border-charcoal gs-selector">
                    @for (h of availableStartHours(); track h.value) {
                      <option [value]="h.value">{{ h.label }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Latest end -->
              <div>
                <label class="gs-label mb-1.5 block">{{ t().smart_label_latest }}</label>
                <div class="flex flex-col sm:flex-row gap-2">
                  <div class="flex-1 border border-charcoal-200 rounded-sm px-3 py-2.5 bg-transparent relative z-10">
                    <app-date-picker
                      [value]="endDate()"
                      [min]="startDate()"
                      [max]="tomorrowIso()"
                      [label]="endDateLabel()"
                      variant="block"
                      (valueChange)="onEndDateChange($event)">
                    </app-date-picker>
                  </div>
                  <select
                    [ngModel]="endHour()"
                    (ngModelChange)="onEndHourChange($event)"
                    class="sm:w-28 text-sm border border-charcoal-200 rounded-sm px-3 py-2.5
                           bg-transparent focus:outline-none focus:border-charcoal gs-selector">
                    @for (h of availableEndHours(); track h.value) {
                      <option [value]="h.value">{{ h.label }}</option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <!-- Validation hint -->
            @if (windowError()) {
              <p class="text-xs text-amber-spot" role="alert" aria-live="polite">{{ windowError() }}</p>
            }

            <button (click)="findRecommendation()"
              [disabled]="submitting() || !activePreset() || !!windowError()"
              [attr.aria-busy]="submitting()"
              [attr.aria-describedby]="error() ? 'smart-shift-error' : null"
              class="w-full py-3 bg-charcoal text-canvas text-sm font-semibold rounded-sm
                     hover:bg-charcoal-600 disabled:opacity-50 transition-colors">
              @if (submitting()) { {{ t().smart_btn_finding }} } @else { {{ t().smart_btn_find }} }
            </button>

            @if (error()) {
              <p id="smart-shift-error" class="text-sm text-red-600" role="alert">{{ error() }}</p>
            }
          </div>
        </div>

        <!-- Right: result panel -->
        <div>
          @if (result(); as r) {
            <div class="border border-charcoal-100 p-6 rounded-sm">
              <p class="gs-label mb-5">{{ t().smart_result_recommendation }} {{ r.activityName }}</p>

              <div class="mb-6">
                <p class="gs-label mb-2">{{ t().smart_result_best_time }}</p>
                <p class="text-5xl font-bold text-forest leading-none tracking-tight">
                  {{ r.recommendedStartLocal }}
                </p>
                <p class="text-sm text-charcoal-400 mt-2">
                  – {{ r.recommendedEndLocal }} · {{ r.area }}
                </p>
              </div>

              <div class="gs-divider pt-5 pb-5 grid grid-cols-2 gap-6">
                <div>
                  <p class="gs-label mb-1.5">{{ t().smart_result_estimated_cost }}</p>
                  <p class="text-2xl font-bold text-charcoal">
                    {{ r.estimatedCostSek | number:'1.2-2' }}
                    <span class="text-sm font-normal text-charcoal-400 ml-0.5">SEK</span>
                  </p>
                </div>
                <div>
                  <p class="gs-label mb-1.5">{{ t().smart_result_run_now }}</p>
                  <p class="text-2xl font-bold text-charcoal">
                    {{ r.immediateCostSek | number:'1.2-2' }}
                    <span class="text-sm font-normal text-charcoal-400 ml-0.5">SEK</span>
                  </p>
                </div>
              </div>

              @if (r.estimatedSavingsSek > 0) {
                <div class="mt-1 mb-5 p-4 bg-forest-pale rounded-sm">
                  <p class="text-sm font-semibold text-forest">
                    {{ t().smart_result_savings }} {{ r.estimatedSavingsSek | number:'1.2-2' }} SEK
                    ({{ r.estimatedSavingsPercent | number:'1.0-0' }}% {{ t().smart_result_cheaper }})
                  </p>
                  <p class="text-xs text-charcoal-400 mt-1">{{ r.reasonText }}</p>
                </div>
              }

              @if (r.windowPrices.length) {
                <div class="mt-4">
                  <table class="w-full text-sm" [attr.aria-label]="t().smart_result_window_prices">
                    <thead>
                      <tr class="gs-divider">
                        <th scope="col" class="gs-label pb-3 text-left font-medium">{{ t().prices_table_hour }}</th>
                        <th scope="col" class="gs-label pb-3 text-right font-medium">{{ t().prices_table_ore }}</th>
                        <th scope="col" class="gs-label pb-3 text-right font-medium hidden md:table-cell">{{ t().prices_table_eur }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (wp of r.windowPrices; track wp.startUtc) {
                        <tr class="border-t border-charcoal-100">
                          <td class="py-2.5 font-medium text-charcoal">{{ wp.hourLabel }}</td>
                          <td class="py-2.5 text-right font-semibold text-charcoal">{{ wp.priceOre | number:'1.1-1' }}</td>
                          <td class="py-2.5 text-right text-charcoal-400 hidden md:table-cell">{{ wp.eurMwh | number:'1.1-1' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          } @else if (!submitting()) {
            <div class="border border-dashed border-charcoal-200 p-10 rounded-sm flex flex-col items-center justify-center text-center min-h-64">
              <p class="text-xl font-bold text-charcoal mb-2">{{ t().smart_empty_title }}</p>
              <p class="text-sm text-charcoal-400">{{ t().smart_empty_body }}</p>
            </div>
          } @else {
            <div class="border border-charcoal-100 p-6 rounded-sm space-y-4">
              <div class="h-3 bg-charcoal-100 rounded animate-pulse w-24"></div>
              <div class="h-12 bg-charcoal-100 rounded animate-pulse w-40"></div>
              <div class="h-3 bg-charcoal-100 rounded animate-pulse w-32"></div>
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class SmartShiftComponent implements OnInit {
  private api = inject(PriceApiService);
  private areaService = inject(AreaSelectorService);
  private i18n = inject(I18nService);

  private static readonly StockholmTz = 'Europe/Stockholm';

  areas = SWEDISH_AREAS;
  t = computed(() => this.i18n.t());
  lang = computed(() => this.i18n.lang());
  submitting = signal(false);
  error = signal('');
  result = signal<SmartShiftRecommendation | null>(null);
  activePreset = signal<ActivityPreset | null>(null);

  area = this.areaService.selectedArea().code;

  // Date/hour state — stored as Stockholm-local values
  startDate = signal('');
  startHour = signal(0);
  endDate = signal('');
  endHour = signal(23);

  presets: ActivityPreset[] = [
    {
      key: 'washing', icon: WashingMachine, energyKwh: 1.0, durationMinutes: 120,
      nameEn: 'Washing machine', nameSv: 'Tvättmaskin',
      descEn: '1.0 kWh · 2 hours', descSv: '1,0 kWh · 2 timmar',
    },
    {
      key: 'dishwasher', icon: Utensils, energyKwh: 1.2, durationMinutes: 90,
      nameEn: 'Dishwasher', nameSv: 'Diskmaskin',
      descEn: '1.2 kWh · 90 min', descSv: '1,2 kWh · 90 min',
    },
    {
      key: 'ev', icon: Zap, energyKwh: 20, durationMinutes: 240,
      nameEn: 'EV charging', nameSv: 'Elbilsladdning',
      descEn: '20 kWh · 4 hours', descSv: '20 kWh · 4 timmar',
    },
    {
      key: 'dryer', icon: Wind, energyKwh: 3.0, durationMinutes: 60,
      nameEn: 'Tumble dryer', nameSv: 'Torktumlare',
      descEn: '3.0 kWh · 1 hour', descSv: '3,0 kWh · 1 timme',
    },
  ];

  ngOnInit(): void {
    // Default: now → end of tomorrow, in Stockholm local time
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    this.startDate.set(this.toStockholmDateIso(now));
    this.startHour.set(now.getHours());
    this.endDate.set(this.toStockholmDateIso(tomorrow));
    this.endHour.set(23);
  }


  startDateLabel = computed(() => this.formatDateShort(this.startDate()));
  endDateLabel   = computed(() => this.formatDateShort(this.endDate()));


  /** All 24 hours as options */
  private allHours = Array.from({ length: 24 }, (_, h) => ({
    value: h,
    label: `${String(h).padStart(2, '0')}:00`
  }));

  /** Start hours: today → only from current hour forward; tomorrow → all */
  availableStartHours = computed(() => {
    if (this.startDate() === this.todayIso()) {
      const nowHour = new Date().getHours();
      return this.allHours.filter(h => h.value >= nowHour);
    }
    return this.allHours;
  });

  /** End hours: same day as start → only after startHour; different day → all */
  availableEndHours = computed(() => {
    if (this.endDate() === this.startDate()) {
      return this.allHours.filter(h => h.value > this.startHour());
    }
    return this.allHours;
  });

  /** Validation: returns error string or '' */
  windowError = computed((): string => {
    const startMs = this.buildDate(this.startDate(), this.startHour()).getTime();
    const endMs   = this.buildDate(this.endDate(), this.endHour()).getTime();
    const p = this.activePreset();
    if (endMs <= startMs) {
      return this.lang() === 'sv'
        ? 'Senast klart måste vara efter tidigast start.'
        : 'Latest end must be after earliest start.';
    }
    if (p && (endMs - startMs) < p.durationMinutes * 60 * 1000) {
      return this.lang() === 'sv'
        ? `Fönstret är kortare än aktivitetens längd (${p.durationMinutes} min).`
        : `Window is shorter than the activity duration (${p.durationMinutes} min).`;
    }
    return '';
  });


  onStartDateChange(date: string): void {
    if (!date) return;
    this.startDate.set(date);
    // If start is today and current hour is now past, clamp
    if (date === this.todayIso()) {
      const nowHour = new Date().getHours();
      if (this.startHour() < nowHour) this.startHour.set(nowHour);
    }
    // Ensure end is not before start
    if (this.endDate() < date) {
      this.endDate.set(date);
      this.endHour.set(Math.min(this.endHour(), 23));
    }
    this.result.set(null);
  }

  onStartHourChange(hour: number): void {
    this.startHour.set(Number(hour));
    // If same day, make sure endHour is after startHour
    if (this.endDate() === this.startDate() && this.endHour() <= Number(hour)) {
      this.endHour.set(Math.min(Number(hour) + 1, 23));
    }
    this.result.set(null);
  }

  onEndDateChange(date: string): void {
    if (!date) return;
    this.endDate.set(date);
    this.result.set(null);
  }

  onEndHourChange(hour: number): void {
    this.endHour.set(Number(hour));
    this.result.set(null);
  }

  presetName(p: ActivityPreset): string { return this.lang() === 'sv' ? p.nameSv : p.nameEn; }
  presetDesc(p: ActivityPreset): string { return this.lang() === 'sv' ? p.descSv : p.descEn; }

  selectPreset(p: ActivityPreset): void {
    this.activePreset.set(p);
    this.result.set(null);
    this.error.set('');
  }

  findRecommendation(): void {
    const p = this.activePreset();
    const tr = this.t();
    this.error.set('');
    if (!p || this.windowError()) return;

    const earliestStart = this.buildDate(this.startDate(), this.startHour());
    const latestEnd     = this.buildDate(this.endDate(), this.endHour());

    this.submitting.set(true);
    this.api.getSmartShiftRecommendation({
      area: this.area,
      activityName: p.nameEn,
      energyKwh: p.energyKwh,
      durationMinutes: p.durationMinutes,
      earliestStart: earliestStart.toISOString(),
      latestEnd: latestEnd.toISOString()
    }).subscribe(r => {
      this.submitting.set(false);
      if (r) {
        this.result.set(r);
      } else {
        this.error.set(tr.smart_error_no_prices);
      }
    });
  }


  /** Today's date as YYYY-MM-DD in Stockholm time */
  todayIso(): string {
    return new Date().toLocaleDateString('sv-SE', { timeZone: SmartShiftComponent.StockholmTz });
  }

  /** Tomorrow's date as YYYY-MM-DD in Stockholm time */
  tomorrowIso(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toLocaleDateString('sv-SE', { timeZone: SmartShiftComponent.StockholmTz });
  }

  /** Convert any Date → YYYY-MM-DD in Stockholm time */
  private toStockholmDateIso(d: Date): string {
    return d.toLocaleDateString('sv-SE', { timeZone: SmartShiftComponent.StockholmTz });
  }

  /**
   * Build a UTC Date from a Stockholm YYYY-MM-DD + hour.
   * Treats the date+hour as local Stockholm time, then converts to UTC.
   */
  private buildDate(dateIso: string, hour: number): Date {
    // Parse as Stockholm midnight, add hours
    const [y, m, d] = dateIso.split('-').map(Number);
    // Create a date that represents midnight Stockholm time by using
    // the Intl API to find the correct UTC offset
    const localStr = `${dateIso}T${String(hour).padStart(2, '0')}:00:00`;
    // Use a trick: format a known UTC time in Stockholm to find the offset
    const probe = new Date(`${dateIso}T12:00:00Z`);
    const stockholmNoon = new Date(probe.toLocaleString('en-US', { timeZone: SmartShiftComponent.StockholmTz }));
    const utcOffset = probe.getTime() - stockholmNoon.getTime(); // ms offset (UTC - Stockholm_local)

    // Build the target Stockholm local time
    const stockholmLocal = new Date(y, m - 1, d, hour, 0, 0, 0);
    // Convert to UTC by adding the offset back
    return new Date(stockholmLocal.getTime() + utcOffset);
  }

  /** Short human-readable date label */
  private formatDateShort(iso: string): string {
    if (!iso) return '—';
    const locale = this.lang() === 'sv' ? 'sv-SE' : 'en-GB';
    const today = this.todayIso();
    const tomorrow = this.tomorrowIso();
    if (iso === today) return this.lang() === 'sv' ? 'Idag' : 'Today';
    if (iso === tomorrow) return this.lang() === 'sv' ? 'Imorgon' : 'Tomorrow';
    return new Date(iso + 'T12:00:00Z').toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  }
}
