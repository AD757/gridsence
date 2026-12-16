import { Component, Input, OnChanges, SimpleChanges, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxEchartsDirective } from 'ngx-echarts';
import { EChartsOption } from 'echarts';
import { HourlyPrice } from '../../models/price.models';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-price-chart',
  standalone: true,
  imports: [NgxEchartsDirective, CommonModule],
  template: `
    <!-- Accessible wrapper: role="img" with descriptive aria-label (WCAG 1.1.1) -->
    <div [attr.aria-label]="chartAriaLabel()"
         [attr.aria-describedby]="tableId"
         role="img"
         class="w-full"
         style="height: 280px;">
      <div echarts [options]="chartOptions" class="w-full h-full" aria-hidden="true"></div>
    </div>

    <!-- Visually hidden data table for screen readers (WCAG 1.1.1) -->
    <table [id]="tableId" class="sr-only" [attr.aria-label]="chartAriaLabel()">
      <caption class="sr-only">{{ chartAriaLabel() }}</caption>
      <thead>
        <tr>
          <th scope="col">{{ lang() === 'sv' ? 'Timme' : 'Hour' }}</th>
          <th scope="col">{{ lang() === 'sv' ? 'Pris (öre/kWh)' : 'Price (öre/kWh)' }}</th>
        </tr>
      </thead>
      <tbody>
        @for (p of prices; track p.startUtc) {
          <tr>
            <td>{{ p.hourLabel }}</td>
            <td>{{ p.priceOre | number:'1.1-1' }}</td>
          </tr>
        }
      </tbody>
    </table>
  `
})
export class PriceChartComponent implements OnChanges {
  @Input() prices: HourlyPrice[] = [];
  @Input() area = 'SE3';

  private i18n = inject(I18nService);
  lang = computed(() => this.i18n.lang());
  readonly tableId = `chart-table-${Math.random().toString(36).slice(2, 7)}`;

  chartOptions: EChartsOption = {};

  chartAriaLabel = computed(() => {
    if (!this.prices.length) return '';
    const min = Math.min(...this.prices.map(p => p.priceOre));
    const max = Math.max(...this.prices.map(p => p.priceOre));
    return this.lang() === 'sv'
      ? `Spotprisutveckling ${this.area}, ${this.prices.length} timmar. Lägst ${min.toFixed(1)} öre/kWh, högst ${max.toFixed(1)} öre/kWh.`
      : `Spot price chart for ${this.area}, ${this.prices.length} hours. Low ${min.toFixed(1)} öre/kWh, high ${max.toFixed(1)} öre/kWh.`;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['prices'] || changes['area']) {
      this.buildChart();
    }
  }

  private buildChart(): void {
    if (!this.prices.length) return;

    const labels = this.prices.map(p => p.hourLabel || this.toLocalHour(p.startUtc));
    const values = this.prices.map(p => p.priceOre);

    const maxIdx = values.indexOf(Math.max(...values));
    const maxPrice = values[maxIdx];
    const maxLabel = labels[maxIdx];

    this.chartOptions = {
      grid: { top: 20, right: 16, bottom: 40, left: 48, containLabel: false },
      xAxis: {
        type: 'category',
        data: labels,
        boundaryGap: false,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontSize: 11,
          color: '#9A9A93',
          interval: 3,
          formatter: (val: string) => val.padStart(2, '0')
        },
        splitLine: { show: false }
      },
      yAxis: {
        type: 'value',
        axisLabel: { fontSize: 11, color: '#9A9A93' },
        splitLine: { lineStyle: { color: '#E8E8E2', width: 1 } },
        axisLine: { show: false },
        axisTick: { show: false },
        min: 0
      },
      series: [
        {
          type: 'line',
          data: values,
          smooth: 0.4,
          symbol: 'none',
          lineStyle: { color: '#2B4D3A', width: 2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(43,77,58,0.18)' },
                { offset: 1, color: 'rgba(43,77,58,0.01)' }
              ]
            }
          },
          markPoint: {
            data: [
              {
                name: 'Peak',
                coord: [maxLabel, maxPrice],
                symbol: 'circle',
                symbolSize: 8,
                itemStyle: { color: '#D4844A' },
                label: { show: false }
              }
            ]
          },
          tooltip: { valueFormatter: (v: any) => `${Number(v).toFixed(1)} öre/kWh` }
        }
      ],
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'line',
          lineStyle: { color: '#D4844A', type: 'dashed', width: 1 }
        },
        backgroundColor: '#1C1C1A',
        borderWidth: 0,
        textStyle: { color: '#F5F4EF', fontSize: 12 },
        formatter: (params: any) => {
          const p = Array.isArray(params) ? params[0] : params;
          return `<strong>${p.axisValue}:00</strong>&nbsp;&nbsp;${Number(p.value).toFixed(1)} öre/kWh`;
        }
      },
      animation: true,
      animationDuration: 600,
      animationEasing: 'cubicOut'
    };
  }

  private toLocalHour(utc: string): string {
    const d = new Date(utc);
    return d.toLocaleTimeString('sv-SE', {
      timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
    });
  }
}
