import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideEchartsCore } from 'ngx-echarts';
import * as echarts from 'echarts';
import { routes } from './app.routes';

import { LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import {
  WashingMachine, Zap, Wind, Utensils,
  Clock, ChevronDown, ArrowUpRight, Check,
  CalendarDays, BatteryCharging, Timer, Languages
} from 'lucide-angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    provideEchartsCore({ echarts: () => Promise.resolve(echarts) }),
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({
        WashingMachine, Zap, Wind, Utensils,
        Clock, ChevronDown, ArrowUpRight, Check,
        CalendarDays, BatteryCharging, Timer, Languages
      })
    }
  ]
};
