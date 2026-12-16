import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PriceApiService } from '../../services/price-api.service';
import { AreaSelectorService, SWEDISH_AREAS } from '../../services/area-selector.service';
import { I18nService } from '../../services/i18n.service';
import { PriceChartComponent } from '../../components/price-chart/price-chart.component';
import { AttributionComponent } from '../../components/attribution/attribution.component';
import { DaySummary, HourlyResponse } from '../../models/price.models';

@Component({
  selector: 'app-prices',
  standalone: true,
  imports: [CommonModule, FormsModule, PriceChartComponent, AttributionComponent],
  template: `
    <div class="gs-container pt-10 pb-16">
      <p class="gs-label mb-5">{{ t().prices_breadcrumb }}</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-charcoal mb-8 animate-fade-up">{{ t().prices_headline }}</h1>

      <!-- Controls -->
      <div class="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:gap-6 items-start sm:items-end mb-8 pb-6 gs-divider" role="group" [attr.aria-label]="t().prices_label_area + ' and date controls'">
        <div>
          <label for="prices-area-select" class="gs-label mb-1.5 block">{{ t().prices_label_area }}</label>
          <select id="prices-area-select" class="gs-selector" [ngModel]="selectedArea().code" (ngModelChange)="changeArea($event)"
                  [attr.aria-label]="t().prices_label_area">
            @for (a of areas; track a.code) {
              <option [value]="a.code">{{ a.code }} · {{ a.name }}</option>
            }
          </select>
        </div>
        <div class="flex gap-2" role="group" [attr.aria-label]="lang() === 'sv' ? 'Välj dag' : 'Select day'">
          <button (click)="setDay('today')"
            [attr.aria-pressed]="activeDay() === 'today'"
            class="text-sm px-4 py-1.5 rounded-sm border transition-colors"
            [class]="activeDay() === 'today' ? 'border-charcoal bg-charcoal text-canvas' : 'border-charcoal-200 text-charcoal hover:border-charcoal'">
            {{ t().prices_btn_today }}
          </button>
          <button (click)="setDay('tomorrow')"
            [attr.aria-pressed]="activeDay() === 'tomorrow'"
            class="text-sm px-4 py-1.5 rounded-sm border transition-colors"
            [class]="activeDay() === 'tomorrow' ? 'border-charcoal bg-charcoal text-canvas' : 'border-charcoal-200 text-charcoal hover:border-charcoal'">
            {{ t().prices_btn_tomorrow }}
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="w-full bg-charcoal-100 animate-pulse rounded" style="height:300px"></div>
      } @else if (activeDay() === 'tomorrow' && !tomorrow()?.isAvailable) {
        <div class="py-16 text-center">
          <p class="text-2xl font-bold text-charcoal mb-2">{{ t().prices_not_published_title }}</p>
          <p class="text-sm text-charcoal-400">{{ t().prices_not_published_body }}</p>
        </div>
      } @else if (hourly()?.prices?.length) {
        <div class="mb-8">
          <app-price-chart [prices]="hourly()!.prices" [area]="selectedArea().code" />
        </div>

        @if (activeSummary(); as s) {
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 py-6 gs-divider">
            <div>
              <p class="gs-label mb-1">{{ t().prices_col_average }}</p>
              <p class="text-xl sm:text-2xl font-bold">{{ s.averageOre | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
            </div>
            <div>
              <p class="gs-label mb-1">{{ t().prices_col_lowest }}</p>
              <p class="text-xl sm:text-2xl font-bold text-forest">{{ s.minOre | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
              <p class="text-xs text-charcoal-400 mt-0.5">{{ s.minHourLocal }}</p>
            </div>
            <div>
              <p class="gs-label mb-1">{{ t().prices_col_highest }}</p>
              <p class="text-xl sm:text-2xl font-bold text-amber-spot">{{ s.maxOre | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
              <p class="text-xs text-charcoal-400 mt-0.5">{{ s.maxHourLocal }}</p>
            </div>
            <div>
              <p class="gs-label mb-1">{{ t().prices_col_cheapest_window }}</p>
              @if (s.cheapestWindows.length) {
                <p class="text-sm font-semibold text-forest">{{ s.cheapestWindows[0].startLocal }} – {{ s.cheapestWindows[0].endLocal }}</p>
                <p class="text-xs text-charcoal-400">{{ s.cheapestWindows[0].priceOre | number:'1.1-1' }} öre/kWh {{ t().prices_col_avg_suffix }}</p>
              }
            </div>
          </div>
        }

        <table class="w-full text-sm mt-6" [attr.aria-label]="t().prices_headline + ' ' + selectedArea().code">
          <thead>
            <tr class="gs-divider">
              <th scope="col" class="gs-label pb-3 text-left font-medium">{{ t().prices_table_hour }}</th>
              <th scope="col" class="gs-label pb-3 text-right font-medium">{{ t().prices_table_ore }}</th>
              <th scope="col" class="gs-label pb-3 text-right font-medium hidden md:table-cell">{{ t().prices_table_eur }}</th>
              <th scope="col" class="gs-label pb-3 text-right font-medium hidden md:table-cell">{{ t().prices_table_vat }}</th>
            </tr>
          </thead>
          <tbody>
            @for (p of hourly()!.prices; track p.startUtc) {
              <tr class="border-t border-charcoal-100 hover:bg-charcoal-100/40 transition-colors"
                  [class.bg-forest-pale]="isMinPrice(p.priceOre)"
                  [class.bg-orange-50]="isMaxPrice(p.priceOre)"
                  [attr.aria-label]="p.hourLabel + ': ' + p.priceOre.toFixed(1) + ' öre/kWh' + (isMinPrice(p.priceOre) ? (lang() === 'sv' ? ', lägst' : ', lowest') : '') + (isMaxPrice(p.priceOre) ? (lang() === 'sv' ? ', högst' : ', highest') : '')">
                <td class="py-2.5 font-medium">{{ p.hourLabel }}</td>
                <td class="py-2.5 text-right font-semibold">{{ p.priceOre | number:'1.1-1' }}</td>
                <td class="py-2.5 text-right text-charcoal-400 hidden md:table-cell">{{ p.eurMwh | number:'1.1-1' }}</td>
                <td class="py-2.5 text-right text-charcoal-400 hidden md:table-cell">{{ p.priceVatOre | number:'1.1-1' }}</td>
              </tr>
            }
          </tbody>
        </table>

        @if (activeSummary()?.attribution; as attr) {
          <div class="mt-6">
            <app-attribution [attribution]="attr" />
          </div>
        }
      }
    </div>
  `
})
export class PricesComponent implements OnInit {
  private api = inject(PriceApiService);
  private areaService = inject(AreaSelectorService);
  private i18n = inject(I18nService);

  areas = SWEDISH_AREAS;
  selectedArea = computed(() => this.areaService.selectedArea());
  t = computed(() => this.i18n.t());
  lang = computed(() => this.i18n.lang());
  loading = signal(true);
  activeDay = signal<'today' | 'tomorrow'>('today');
  today = signal<DaySummary | null>(null);
  tomorrow = signal<DaySummary | null>(null);
  hourlyToday = signal<HourlyResponse | null>(null);
  hourlyTomorrow = signal<HourlyResponse | null>(null);

  hourly = computed(() => this.activeDay() === 'today' ? this.hourlyToday() : this.hourlyTomorrow());
  activeSummary = computed(() => this.activeDay() === 'today' ? this.today() : this.tomorrow());

  ngOnInit() { this.loadData(); }

  changeArea(code: string) { this.areaService.selectArea(code); this.loadData(); }

  setDay(day: 'today' | 'tomorrow') {
    this.activeDay.set(day);
    if (day === 'tomorrow' && !this.tomorrow()) this.loadTomorrow();
  }

  private loadData() {
    this.loading.set(true);
    const area = this.areaService.selectedArea().code;
    this.api.getDaySummary(area).subscribe(s => { this.today.set(s); this.loading.set(false); });
    this.api.getHourlyPrices(area).subscribe(h => this.hourlyToday.set(h));
  }

  private loadTomorrow() {
    const area = this.areaService.selectedArea().code;
    this.api.getTomorrowSummary(area).subscribe(s => this.tomorrow.set(s));
    const d = new Date(); d.setDate(d.getDate() + 1);
    this.api.getHourlyPrices(area, d.toISOString().split('T')[0]).subscribe(h => this.hourlyTomorrow.set(h));
  }

  isMinPrice(ore: number): boolean {
    const p = this.hourly()?.prices.map(p => p.priceOre) ?? [];
    return p.length > 0 && ore === Math.min(...p);
  }

  isMaxPrice(ore: number): boolean {
    const p = this.hourly()?.prices.map(p => p.priceOre) ?? [];
    return p.length > 0 && ore === Math.max(...p);
  }
}
