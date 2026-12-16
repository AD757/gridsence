import { Component, Input, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AreaComparison } from '../../models/price.models';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-area-strip',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gs-divider pt-6 pb-4 animate-fade-up">
      <div class="gs-container">
        <div class="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-0">
          <div class="sm:w-48 shrink-0">
            <p class="gs-label mb-1">{{ t().area_strip_label }}</p>
            <p class="text-xs text-charcoal-400">{{ t().area_strip_sub }}</p>
          </div>
          <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-4 sm:gap-6 md:gap-10">
            @for (area of areas; track area.area) {
              <div class="flex flex-col gap-0.5">
                <div class="flex items-baseline gap-2 sm:gap-3">
                  <span class="text-sm font-semibold text-charcoal">{{ area.area }}</span>
                  @if (area.isAvailable) {
                    <span class="text-lg sm:text-xl font-bold text-charcoal">
                      {{ area.todayAverageOre | number:'1.1-1' }}
                      <span class="text-xs font-normal text-charcoal-400 ml-0.5">öre</span>
                    </span>
                  } @else {
                    <span class="text-sm text-charcoal-300">—</span>
                  }
                </div>
                <span class="text-xs text-charcoal-400">{{ getName(area.area) }}</span>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class AreaStripComponent {
  @Input() areas: AreaComparison[] = [];
  private i18n = inject(I18nService);
  t = computed(() => this.i18n.t());

  private areaNames: Record<string, string> = {
    SE1: 'Luleå', SE2: 'Sundsvall', SE3: 'Stockholm', SE4: 'Malmö'
  };

  getName(code: string): string {
    return this.areaNames[code] ?? code;
  }
}
