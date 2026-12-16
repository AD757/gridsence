import { Injectable, signal } from '@angular/core';

export interface AreaOption {
  code: string;
  name: string;
}

export const SWEDISH_AREAS: AreaOption[] = [
  { code: 'SE1', name: 'Luleå' },
  { code: 'SE2', name: 'Sundsvall' },
  { code: 'SE3', name: 'Stockholm' },
  { code: 'SE4', name: 'Malmö' },
];

@Injectable({ providedIn: 'root' })
export class AreaSelectorService {
  readonly selectedArea = signal<AreaOption>(SWEDISH_AREAS[2]); // SE3 default
  readonly areas = SWEDISH_AREAS;

  selectArea(code: string): void {
    const found = SWEDISH_AREAS.find(a => a.code === code);
    if (found) this.selectedArea.set(found);
  }
}
