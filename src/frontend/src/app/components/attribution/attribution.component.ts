import { Component, Input } from '@angular/core';
import { Attribution } from '../../models/price.models';

@Component({
  selector: 'app-attribution',
  standalone: true,
  template: `
    @if (attribution) {
      <span class="gs-attribution">
        <a [href]="attribution.url"
           target="_blank"
           rel="noopener noreferrer"
           [attr.aria-label]="attribution.text + ' (opens in new tab)'">
          {{ attribution.text }}
        </a>
      </span>
    }
  `
})
export class AttributionComponent {
  @Input() attribution: Attribution | null = null;
}
