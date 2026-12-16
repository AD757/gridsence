import { Component, inject, computed } from '@angular/core';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="border-t border-charcoal-100 mt-16" role="contentinfo">
      <div class="gs-container py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <span class="text-xs text-charcoal-400">
          {{ t().footer_description.replace('{year}', year.toString()) }}
        </span>
        <span class="text-xs text-charcoal-400">
          <a href="https://spotwatts.com/"
             target="_blank"
             rel="noopener noreferrer"
             class="hover:text-charcoal underline underline-offset-2"
             aria-label="Prices: Spotwatts (opens in new tab)">
            {{ t().footer_attribution }}
          </a>
          · Source: ENTSO-E Transparency Platform
        </span>
      </div>
    </footer>
  `
})
export class FooterComponent {
  private i18n = inject(I18nService);
  t = computed(() => this.i18n.t());
  year = new Date().getFullYear();
}
