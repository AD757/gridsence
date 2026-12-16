import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { PriceApiService } from '../../services/price-api.service';
import { AreaSelectorService, SWEDISH_AREAS } from '../../services/area-selector.service';
import { I18nService } from '../../services/i18n.service';
import { HistoryDay } from '../../models/price.models';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxEchartsDirective],
  template: `
    <div class="gs-container pt-10 pb-16">
      <p class="gs-label mb-5">{{ t().history_breadcrumb }}</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-charcoal mb-8 animate-fade-up">{{ t().history_headline }}</h1>

      <!-- Controls — stacked on mobile, row on sm+ -->
      <div class="flex flex-col sm:flex-row sm:flex-wrap gap-4 sm:gap-6 items-start sm:items-end mb-8 pb-6 gs-divider">
        <div>
          <label for="history-area-select" class="gs-label mb-1.5 block">{{ t().history_label_area }}</label>
          <select id="history-area-select" class="gs-selector" [ngModel]="selectedArea().code" (ngModelChange)="changeArea($event)"
                  [attr.aria-label]="t().history_label_area">
            @for (a of areas; track a.code) {
              <option [value]="a.code">{{ a.code }} · {{ a.name }}</option>
            }
          </select>
        </div>
        <div class="flex flex-wrap gap-2" role="group" [attr.aria-label]="lang() === 'sv' ? 'Välj period' : 'Select period'">
          @for (r of ranges(); track r.days) {
            <button (click)="setRange(r.days)"
              [attr.aria-pressed]="activeRange() === r.days"
              class="text-sm px-4 py-1.5 rounded-sm border transition-colors"
              [class]="activeRange() === r.days ? 'border-charcoal bg-charcoal text-canvas' : 'border-charcoal-200 text-charcoal hover:border-charcoal'">
              {{ r.label }}
            </button>
          }
        </div>
        <!-- Date inputs — hidden on mobile, visible on sm+ -->
        <div class="hidden sm:flex gap-3 items-end sm:ml-auto">
          <div>
            <p class="gs-label mb-1">{{ t().history_label_from }}</p>
            <input type="date" [ngModel]="fromDate()" (ngModelChange)="setCustomFrom($event)"
              class="text-sm border border-charcoal-200 rounded-sm px-3 py-1.5 bg-transparent max-w-[140px]">
          </div>
          <div>
            <p class="gs-label mb-1">{{ t().history_label_to }}</p>
            <input type="date" [ngModel]="toDate()" (ngModelChange)="setCustomTo($event)"
              class="text-sm border border-charcoal-200 rounded-sm px-3 py-1.5 bg-transparent max-w-[140px]">
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="w-full bg-charcoal-100 animate-pulse rounded mb-6" style="height:300px"></div>
      } @else if (chartOptions()) {
        <div echarts [options]="chartOptions()!" class="w-full mb-8" style="height:300px"></div>

        @if (historyData().length) {
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 py-6 gs-divider mb-8">
            <div>
              <p class="gs-label mb-1">{{ t().history_period_avg }}</p>
              <p class="text-xl sm:text-2xl font-bold">{{ periodAvg() | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
            </div>
            <div>
              <p class="gs-label mb-1">{{ t().history_period_low }}</p>
              <p class="text-xl sm:text-2xl font-bold text-forest">{{ periodMin() | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
            </div>
            <div>
              <p class="gs-label mb-1">{{ t().history_period_high }}</p>
              <p class="text-xl sm:text-2xl font-bold text-amber-spot">{{ periodMax() | number:'1.1-1' }} <span class="text-sm font-normal text-charcoal-400">öre/kWh</span></p>
            </div>
          </div>

          <table class="w-full text-sm" [attr.aria-label]="t().history_headline + ' ' + selectedArea().code">
            <thead>
              <tr class="gs-divider">
                <th scope="col" class="gs-label pb-3 text-left">{{ t().history_table_date }}</th>
                <th scope="col" class="gs-label pb-3 text-right">{{ t().history_table_avg }}</th>
                <th scope="col" class="gs-label pb-3 text-right hidden md:table-cell">{{ t().history_table_low }}</th>
                <th scope="col" class="gs-label pb-3 text-right hidden md:table-cell">{{ t().history_table_high }}</th>
              </tr>
            </thead>
            <tbody>
              @for (d of historyData(); track d.date) {
                <tr class="border-t border-charcoal-100 hover:bg-charcoal-100/40 transition-colors">
                  <td class="py-2.5 font-medium">{{ formatDate(d.date) }}</td>
                  <td class="py-2.5 text-right font-semibold">{{ d.averageOre | number:'1.1-1' }}</td>
                  <td class="py-2.5 text-right text-forest hidden md:table-cell">{{ d.minOre | number:'1.1-1' }}</td>
                  <td class="py-2.5 text-right text-amber-spot hidden md:table-cell">{{ d.maxOre | number:'1.1-1' }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      } @else {
        <p class="text-sm text-charcoal-400 py-10 text-center">{{ t().history_no_data }}</p>
      }
    </div>
  `
})
export class HistoryComponent implements OnInit {
  private api = inject(PriceApiService);
  private areaService = inject(AreaSelectorService);
  private i18n = inject(I18nService);

  areas = SWEDISH_AREAS;
  selectedArea = computed(() => this.areaService.selectedArea());
  t = computed(() => this.i18n.t());
  lang = computed(() => this.i18n.lang());

  loading = signal(true);
  activeRange = signal(7);
  fromDate = signal(this.dateString(-7));
  toDate = signal(this.dateString(0));
  historyData = signal<HistoryDay[]>([]);

  // Reactive range labels — update when language changes
  ranges = computed(() => [
    { label: this.t().history_range_7,  days: 7  },
    { label: this.t().history_range_30, days: 30 },
    { label: this.t().history_range_90, days: 90 },
  ]);

  chartOptions = computed<EChartsOption | null>(() => {
    const data = this.historyData();
    if (!data.length) return null;
    return {
      grid: { top: 20, right: 16, bottom: 40, left: 48 },
      xAxis: {
        type: 'category',
        data: data.map(d => d.date.slice(5)),
        axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { fontSize: 11, color: '#9A9A93', interval: Math.floor(data.length / 8) }
      },
      yAxis: {
        type: 'value', min: 0,
        axisLabel: { fontSize: 11, color: '#9A9A93' },
        splitLine: { lineStyle: { color: '#E8E8E2' } },
        axisLine: { show: false }, axisTick: { show: false }
      },
      series: [{
        type: 'bar',
        data: data.map(d => d.averageOre),
        itemStyle: { color: '#2B4D3A', borderRadius: [2, 2, 0, 0] },
        barMaxWidth: 20,
      }],
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#1C1C1A', borderWidth: 0,
        textStyle: { color: '#F5F4EF', fontSize: 12 },
        formatter: (p: any) => {
          const pt = Array.isArray(p) ? p[0] : p;
          return `<strong>${pt.axisValue}</strong> · ${Number(pt.value).toFixed(1)} öre/kWh`;
        }
      }
    };
  });

  periodAvg = computed(() => {
    const d = this.historyData();
    return d.length ? d.reduce((a, b) => a + b.averageOre, 0) / d.length : 0;
  });
  periodMin = computed(() => this.historyData().length ? Math.min(...this.historyData().map(d => d.minOre)) : 0);
  periodMax = computed(() => this.historyData().length ? Math.max(...this.historyData().map(d => d.maxOre)) : 0);

  ngOnInit() { this.loadData(); }

  changeArea(code: string) { this.areaService.selectArea(code); this.loadData(); }

  setRange(days: number) {
    this.activeRange.set(days);
    this.fromDate.set(this.dateString(-days));
    this.toDate.set(this.dateString(0));
    this.loadData();
  }

  setCustomFrom(d: string) { this.fromDate.set(d); this.activeRange.set(0); this.loadData(); }
  setCustomTo(d: string) { this.toDate.set(d); this.activeRange.set(0); this.loadData(); }

  private loadData() {
    this.loading.set(true);
    const area = this.areaService.selectedArea().code;
    this.api.getHistory(area, this.fromDate(), this.toDate()).subscribe(r => {
      this.historyData.set(r?.days ?? []);
      this.loading.set(false);
    });
  }

  formatDate(d: string): string {
    const locale = this.lang() === 'sv' ? 'sv-SE' : 'en-GB';
    return new Date(d + 'T12:00:00Z').toLocaleDateString(locale, {
      weekday: 'short', day: 'numeric', month: 'short'
    });
  }

  private dateString(offsetDays: number): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }
}
