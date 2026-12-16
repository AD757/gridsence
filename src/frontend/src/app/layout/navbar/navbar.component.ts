import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule, LucideAngularModule],
  templateUrl: './navbar.component.html'
})
export class NavbarComponent {
  i18n = inject(I18nService);
  private router = inject(Router);
  t = computed(() => this.i18n.t());
  mobileMenuOpen = signal(false);

  get isOverview() { return this.router.url === '/overview' || this.router.url === '/'; }

  toggleMenu() { this.mobileMenuOpen.update(v => !v); }
  toggleLang() { this.i18n.toggle(); }
}
