import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  {
    path: 'overview',
    loadComponent: () =>
      import('./pages/overview/overview.component').then(m => m.OverviewComponent)
  },
  {
    path: 'prices',
    loadComponent: () =>
      import('./pages/prices/prices.component').then(m => m.PricesComponent)
  },
  {
    path: 'price-areas',
    loadComponent: () =>
      import('./pages/price-areas/price-areas.component').then(m => m.PriceAreasComponent)
  },
  {
    path: 'smart-shift',
    loadComponent: () =>
      import('./pages/smart-shift/smart-shift.component').then(m => m.SmartShiftComponent)
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./pages/history/history.component').then(m => m.HistoryComponent)
  },
  { path: '**', redirectTo: 'overview' }
];
