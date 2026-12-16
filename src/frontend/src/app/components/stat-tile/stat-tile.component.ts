import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-tile',
  standalone: true,
  imports: [CommonModule],
  template: `
    <dl class="py-5 px-0">
      <dt class="gs-label mb-3">{{ label }}</dt>
      <dd class="flex items-baseline gap-0 m-0">
        <span class="gs-stat-number"
              [attr.aria-label]="value + (unit ? ' ' + unit : '')">
          {{ value }}
        </span>
        @if (unit) {
          <span class="gs-stat-unit" aria-hidden="true">{{ unit }}</span>
        }
      </dd>
      @if (sub) {
        <dd class="mt-1.5 text-xs m-0" [class]="subClass">{{ sub }}</dd>
      }
    </dl>
  `
})
export class StatTileComponent {
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() unit = '';
  @Input() sub = '';
  @Input() subClass = 'text-charcoal-400';
}
