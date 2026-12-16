import { Component, Input, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CheapestWindow } from '../../models/price.models';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-cheapest-window',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (window) {
      <dl>
        <dt class="gs-label mb-2">{{ t().cheapest_window_label }}</dt>
        <dd class="text-3xl font-bold text-forest leading-none m-0"
            [attr.aria-label]="t().cheapest_window_label + ': ' + window.startLocal + ' to ' + window.endLocal">
          {{ window.startLocal }} — {{ window.endLocal }}
        </dd>
        <dd class="mt-1.5 text-sm text-charcoal-400 m-0">
          {{ t().cheapest_window_avg }} {{ window.priceOre | number:'1.1-1' }} öre/kWh
        </dd>
      </dl>
    }
  `
})
export class CheapestWindowComponent {
  @Input() window: CheapestWindow | null = null;
  private i18n = inject(I18nService);
  t = computed(() => this.i18n.t());
}
