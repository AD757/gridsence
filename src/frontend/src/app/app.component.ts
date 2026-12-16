import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { FooterComponent } from './layout/footer/footer.component';
import { ScrollTopComponent } from './components/scroll-top/scroll-top.component';
import { I18nService } from './services/i18n.service';
import { inject, effect } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent, ScrollTopComponent],
  template: `
    <!-- Skip navigation link (WCAG 2.4.1) -->
    <a href="#main-content"
       class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50
              focus:px-4 focus:py-2 focus:bg-charcoal focus:text-canvas focus:text-sm
              focus:font-semibold focus:rounded-sm focus:shadow-lg">
      {{ lang === 'sv' ? 'Hoppa till huvudinnehåll' : 'Skip to main content' }}
    </a>

    <div class="min-h-screen bg-canvas flex flex-col">
      <app-navbar />

      <main id="main-content" class="flex-1" tabindex="-1">
        <router-outlet />
      </main>

      <app-footer />
      <app-scroll-top />

      <!-- Live region for dynamic announcements (WCAG 4.1.3) -->
      <div aria-live="polite" aria-atomic="true" class="sr-only" id="gs-live-region"></div>
    </div>
  `
})
export class AppComponent {
  private i18n = inject(I18nService);
  lang = this.i18n.lang();

  constructor() {
    // Keep <html lang> in sync with language toggle (WCAG 3.1.1)
    effect(() => {
      const l = this.i18n.lang();
      this.lang = l;
      document.documentElement.lang = l;
    });
  }
}
