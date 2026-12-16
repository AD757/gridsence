import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { PriceApiService } from '../../services/price-api.service';
import { AreaSelectorService } from '../../services/area-selector.service';
import { I18nService } from '../../services/i18n.service';
import { AreaComparison, HourlyPrice } from '../../models/price.models';

interface AreaData {
  area: string;
  name: string;
  avgOre: number;
  isAvailable: boolean;
  hours: HourlyPrice[];
}

@Component({
  selector: 'app-price-areas',
  standalone: true,
  imports: [CommonModule, RouterLink, NgxEchartsDirective],
  template: `
    <div class="gs-container pt-10 pb-16">
      <p class="gs-label mb-5">{{ t().areas_breadcrumb }}</p>
      <h1 class="text-3xl sm:text-4xl font-bold text-charcoal mb-3 animate-fade-up">{{ t().areas_headline }}</h1>
      <p class="text-sm text-charcoal-400 mb-10">{{ t().areas_body }}</p>

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          @for (i of [1,2,3,4]; track i) {
            <div class="bg-charcoal-100 animate-pulse rounded h-48"></div>
          }
        </div>
      } @else {
        @if (barOptions()) {
          <div class="mb-10">
            <p class="text-sm font-semibold text-charcoal mb-3">{{ t().areas_chart_title }}</p>
            <div echarts [options]="barOptions()!" style="height: 200px;" class="w-full"></div>
          </div>
        }

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          @for (a of areaData(); track a.area) {
            <div class="border border-charcoal-100 p-6 rounded-sm
                         hover:border-charcoal-200 hover:-translate-y-px hover:shadow-sm
                         transition-all duration-200 cursor-pointer"
                 (click)="selectAndGo(a.area)">
              <div class="flex items-start justify-between mb-4">
                <div>
                  <span class="text-xs font-semibold tracking-widest uppercase text-charcoal-400">{{ a.area }}</span>
                  <h3 class="text-lg font-bold text-charcoal">{{ a.name }}</h3>
                </div>
                @if (a.isAvailable) {
                  <div class="text-right">
                    <span class="text-3xl font-bold text-charcoal">{{ a.avgOre | number:'1.1-1' }}</span>
                    <span class="text-sm text-charcoal-400 ml-1">öre/kWh</span>
                  </div>
                }
              </div>
              @if (a.hours.length) {
                <div echarts [options]="miniChart(a.hours)" style="height: 80px;" class="w-full"></div>
              }
            </div>
          }
        </div>

        <p class="mt-8 text-xs text-charcoal-400">
          <a href="https://spotwatts.com/" class="underline underline-offset-2 hover:text-charcoal">Prices: Spotwatts</a>
          · {{ t().areas_attribution }}
        </p>
      }
    </div>
  `
})
export class PriceAreasComponent implements OnInit {
  private api = inject(PriceApiService);
  private areaService = inject(AreaSelectorService);
  private i18n = inject(I18nService);

  t = computed(() => this.i18n.t());
  loading = signal(true);
  comparison = signal<AreaComparison[]>([]);
  hourlyMap = signal<Record<string, HourlyPrice[]>>({});

  private areaNames: Record<string, string> = {
    SE1: 'Luleå', SE2: 'Sundsvall', SE3: 'Stockholm', SE4: 'Malmö'
  };

  areaData = () => {
    const c = this.comparison();
    const h = this.hourlyMap();
    return c.map(a => ({
      area: a.area,
      name: this.areaNames[a.area] ?? a.area,
      avgOre: a.todayAverageOre,
      isAvailable: a.isAvailable,
      hours: h[a.area] ?? []
    } as AreaData));
  };

  barOptions = () => {
    const data = this.comparison();
    if (!data.length) return null;
    return {
      grid: { top: 10, right: 10, bottom: 30, left: 50 },
      xAxis: {
        type: 'category',
        data: data.map(a => `${a.area}\n${this.areaNames[a.area]}`),
        axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { fontSize: 11, color: '#9A9A93' }
      },
      yAxis: {
        type: 'value', min: 0,
        axisLabel: { fontSize: 11, color: '#9A9A93' },
        splitLine: { lineStyle: { color: '#E8E8E2' } },
        axisLine: { show: false }, axisTick: { show: false }
      },
      series: [{
        type: 'bar',
        data: data.map(a => a.todayAverageOre),
        itemStyle: { color: '#2B4D3A', borderRadius: [3, 3, 0, 0] },
        barMaxWidth: 48,
        label: {
          show: true, position: 'top', fontSize: 12, color: '#1C1C1A',
          formatter: (p: any) => `${Number(p.value).toFixed(1)}`
        }
      }],
      tooltip: {
        trigger: 'axis', backgroundColor: '#1C1C1A', borderWidth: 0,
        textStyle: { color: '#F5F4EF', fontSize: 12 },
        formatter: (p: any) => {
          const pt = Array.isArray(p) ? p[0] : p;
          return `${pt.axisValue.split('\n')[0]}: ${Number(pt.value).toFixed(1)} öre/kWh`;
        }
      }
    } as EChartsOption;
  };

  miniChart = (hours: HourlyPrice[]): EChartsOption => ({
    grid: { top: 4, right: 4, bottom: 4, left: 4, containLabel: false },
    xAxis: { type: 'category', show: false, boundaryGap: false },
    yAxis: { type: 'value', show: false, min: 0 },
    series: [{
      type: 'line', data: hours.map(h => h.priceOre),
      smooth: 0.4, symbol: 'none',
      lineStyle: { color: '#2B4D3A', width: 1.5 },
      areaStyle: { color: 'rgba(43,77,58,0.12)' }
    }],
    animation: false
  });

  ngOnInit() {
    this.api.getAreaComparison().subscribe(c => {
      this.comparison.set(c);
      c.forEach(a => {
        this.api.getHourlyPrices(a.area).subscribe(r => {
          if (r?.prices) {
            this.hourlyMap.update(m => ({ ...m, [a.area]: r.prices }));
          }
        });
      });
      this.loading.set(false);
    });
  }

  selectAndGo(code: string) {
    this.areaService.selectArea(code);
  }
}
