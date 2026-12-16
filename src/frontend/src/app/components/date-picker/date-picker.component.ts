import {
  Component, Input, Output, EventEmitter, inject,
  signal, computed, HostListener, ElementRef, OnChanges, OnDestroy
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../services/i18n.service';

type Variant = 'inline' | 'block';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Only the trigger lives here, inside whatever stacking context the parent has -->
    <button
      type="button"
      [id]="triggerId"
      [attr.aria-haspopup]="'dialog'"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="(lang() === 'sv' ? 'Välj datum, valt datum: ' : 'Choose date, selected: ') + label"
      (click)="toggle()"
      (keydown)="onTriggerKeydown($event)"
      [class]="variant === 'block'
        ? 'flex items-center justify-between gap-2 w-full cursor-pointer group'
        : 'flex items-center gap-1.5 cursor-pointer group'">
      <span class="font-semibold text-charcoal group-hover:text-charcoal-600
                   transition-colors select-none"
            [class]="variant === 'block' ? 'text-sm truncate' : 'text-base'">
        {{ label }}
      </span>
      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true"
           class="shrink-0 text-charcoal transition-transform duration-150"
           [class.rotate-180]="open()">
        <path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </button>
    <!-- The calendar portal is rendered into document.body — see ngOnInit -->
  `
})
export class DatePickerComponent implements OnChanges, OnDestroy {
  @Input() value = '';
  @Input() min = '2023-01-01';
  @Input() max = '';
  @Input() label = '';
  @Input() variant: Variant = 'inline';
  @Output() valueChange = new EventEmitter<string>();

  private i18n = inject(I18nService);
  private el = inject(ElementRef);
  private document = inject(DOCUMENT) as Document;

  open = signal(false);
  showYearPicker = signal(false);
  viewYear = signal(new Date().getFullYear());
  viewMonth = signal(new Date().getMonth());
  readonly currentYear = new Date().getFullYear();
  readonly triggerId = `dp-${Math.random().toString(36).slice(2, 7)}`;

  /** The DOM node we inject into <body> */
  private portalEl: HTMLDivElement | null = null;

  lang = computed(() => this.i18n.lang());


  monthLabel = computed(() => {
    const locale = this.lang() === 'sv' ? 'sv-SE' : 'en-GB';
    return new Date(this.viewYear(), this.viewMonth(), 1)
      .toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  });

  weekDaysFull = computed(() =>
    this.lang() === 'sv'
      ? [
          { short: 'M', full: 'Måndag'   }, { short: 'T', full: 'Tisdag'    },
          { short: 'O', full: 'Onsdag'   }, { short: 'T', full: 'Torsdag'   },
          { short: 'F', full: 'Fredag'   }, { short: 'L', full: 'Lördag'    },
          { short: 'S', full: 'Söndag'   },
        ]
      : [
          { short: 'M', full: 'Monday'    }, { short: 'T', full: 'Tuesday'   },
          { short: 'W', full: 'Wednesday' }, { short: 'T', full: 'Thursday'  },
          { short: 'F', full: 'Friday'    }, { short: 'S', full: 'Saturday'  },
          { short: 'S', full: 'Sunday'    },
        ]
  );

  yearRange = computed(() => {
    const minY = parseInt(this.min.slice(0, 4), 10);
    const maxY = this.max ? parseInt(this.max.slice(0, 4), 10) : this.currentYear + 1;
    const years: number[] = [];
    for (let y = minY; y <= maxY; y++) years.push(y);
    return years;
  });

  isNextMonthDisabled = computed(() => {
    if (!this.max) return false;
    return new Date(this.viewYear(), this.viewMonth() + 1, 1) > new Date(this.max);
  });

  calendarWeeks = computed(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    let startOffset = new Date(year, month, 1).getDay() - 1;
    if (startOffset < 0) startOffset = 6;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    type Day = { iso: string; label: number | ''; selectable: boolean };
    const days: Day[] = [];
    for (let i = 0; i < startOffset; i++)
      days.push({ iso: '', label: '', selectable: false });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ iso, label: d, selectable: iso >= this.min && (!this.max || iso <= this.max) });
    }
    while (days.length % 7 !== 0) days.push({ iso: '', label: '', selectable: false });
    const weeks: Day[][] = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
    return weeks;
  });


  ngOnChanges() {
    if (this.value) {
      const d = new Date(this.value + 'T12:00:00Z');
      this.viewYear.set(d.getFullYear());
      this.viewMonth.set(d.getMonth());
    }
    if (this.open()) this.renderPortal();
  }

  ngOnDestroy() {
    this.destroyPortal();
  }


  private getPosition(): { top: number; left: number } {
    const btn = this.el.nativeElement.querySelector(`#${this.triggerId}`) as HTMLElement;
    if (!btn) return { top: 0, left: 0 };
    const rect = btn.getBoundingClientRect();
    const margin = 12;
    const calW = Math.min(288, window.innerWidth - margin * 2);
    const calH = 360;

    let top = rect.bottom + 6;
    if (top + calH > window.innerHeight - margin) top = rect.top - calH - 6;
    top = Math.max(margin, Math.min(top, window.innerHeight - calH - margin));

    let left = rect.left;
    if (left + calW > window.innerWidth - margin) left = window.innerWidth - calW - margin;
    left = Math.max(margin, left);

    return { top: Math.round(top), left: Math.round(left) };
  }

  private renderPortal() {
    this.destroyPortal();

    const pos = this.getPosition();
    const calW = Math.min(288, window.innerWidth - 24);

    const div = this.document.createElement('div');
    div.setAttribute('role', 'dialog');
    div.setAttribute('aria-modal', 'true');
    div.setAttribute('aria-label', this.lang() === 'sv' ? 'Datumväljare' : 'Date picker');
    div.style.cssText = `
      position: fixed;
      top: ${pos.top}px;
      left: ${pos.left}px;
      z-index: 99999;
      width: ${calW}px;
      background: #F5F4EF;
      border: 1px solid #E8E8E2;
      border-radius: 2px;
      box-shadow: 0 8px 24px rgba(28,28,26,0.12);
      padding: 16px;
      user-select: none;
      font-family: Inter, system-ui, -apple-system, sans-serif;
    `;

    div.innerHTML = this.buildCalendarHTML();
    this.document.body.appendChild(div);
    this.portalEl = div;

    // Attach events via delegation
    div.addEventListener('click', (e: MouseEvent) => this.handlePortalClick(e));
    div.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') this.close();
    });
  }

  private buildCalendarHTML(): string {
    if (this.showYearPicker()) {
      return this.buildYearPickerHTML();
    }
    return this.buildMonthCalendarHTML();
  }

  private buildMonthCalendarHTML(): string {
    const monthLabel = this.monthLabel();
    const weeks = this.calendarWeeks();
    const wd = this.weekDaysFull();
    const sv = this.lang() === 'sv';
    const prevDisabled = false;
    const nextDisabled = this.isNextMonthDisabled();

    const weekHeaders = wd.map(d =>
      `<th scope="col" abbr="${d.full}" style="text-align:center;font-size:11px;color:#9A9A93;font-weight:500;padding:4px 0;width:36px">${d.short}</th>`
    ).join('');

    const rows = weeks.map(week => {
      const cells = week.map(day => {
        if (!day.iso) return '<td role="gridcell" style="padding:0"><span style="display:block;width:32px;height:32px"></span></td>';
        const isSelected = day.iso === this.value;
        const isTodayDay = this.isToday(day.iso);
        let bg = 'transparent', color = '#1C1C1A', fw = '400', cursor = 'pointer';
        if (isSelected)       { bg = '#1C1C1A'; color = '#F5F4EF'; fw = '600'; }
        else if (isTodayDay)  { color = '#2B4D3A'; fw = '600'; }
        else if (!day.selectable) { color = '#C5C5BC'; cursor = 'default'; }
        const hoverClass = day.selectable && !isSelected ? 'dp-day-hover' : '';
        return `<td role="gridcell" style="padding:0">
          <button type="button" data-action="day" data-iso="${day.iso}" data-selectable="${day.selectable}"
            aria-selected="${isSelected}" aria-current="${isTodayDay ? 'date' : 'false'}"
            ${!day.selectable ? 'disabled' : ''}
            class="${hoverClass}"
            style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;
                   margin:0 auto;font-size:13px;border:none;border-radius:2px;cursor:${cursor};
                   background:${bg};color:${color};font-weight:${fw};font-family:inherit;
                   transition:background 0.1s">
            ${day.label}
          </button>
        </td>`;
      }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    return `
      <style>
        .dp-day-hover:hover { background: #E8E8E2 !important; }
        .dp-nav-btn:hover { background: #E8E8E2 !important; }
      </style>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <button type="button" data-action="prev" class="dp-nav-btn"
          aria-label="${sv ? 'Föregående månad' : 'Previous month'}"
          style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;
                 border:none;border-radius:2px;background:transparent;cursor:pointer;color:#7A7A73;font-family:inherit">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 11L5 7l4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <button type="button" data-action="toggle-year"
          aria-label="${sv ? 'Välj år' : 'Select year'}: ${monthLabel}"
          style="font-size:13px;font-weight:600;color:#1C1C1A;border:none;background:transparent;
                 cursor:pointer;font-family:inherit;text-transform:capitalize">${monthLabel}</button>
        <button type="button" data-action="next" class="dp-nav-btn"
          aria-label="${sv ? 'Nästa månad' : 'Next month'}"
          ${nextDisabled ? 'disabled' : ''}
          style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;
                 border:none;border-radius:2px;background:transparent;
                 cursor:${nextDisabled ? 'not-allowed' : 'pointer'};
                 opacity:${nextDisabled ? '0.3' : '1'};color:#7A7A73;font-family:inherit">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 3l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
      <table role="grid" aria-label="${monthLabel}" style="width:100%;border-collapse:collapse">
        <thead><tr>${weekHeaders}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #E8E8E2;
                  display:flex;justify-content:space-between;align-items:center">
        <button type="button" data-action="clear"
          style="font-size:11px;color:#9A9A93;border:none;background:transparent;
                 cursor:pointer;font-family:inherit">
          ${sv ? 'Rensa' : 'Clear'}
        </button>
        <button type="button" data-action="today"
          style="font-size:11px;font-weight:600;color:#2B4D3A;border:none;background:transparent;
                 cursor:pointer;font-family:inherit">
          ${sv ? 'Idag' : 'Today'}
        </button>
      </div>`;
  }

  private buildYearPickerHTML(): string {
    const sv = this.lang() === 'sv';
    const years = this.yearRange();
    const buttons = years.map(y => {
      const isCurrent = y === this.viewYear();
      const isThisYear = y === this.currentYear;
      const bg = isCurrent ? '#1C1C1A' : 'transparent';
      const color = isCurrent ? '#F5F4EF' : isThisYear ? '#2B4D3A' : '#1C1C1A';
      const fw = isCurrent || isThisYear ? '600' : '400';
      return `<button type="button" data-action="year" data-year="${y}"
        style="font-size:11px;padding:6px 2px;border:none;border-radius:2px;
               background:${bg};color:${color};font-weight:${fw};cursor:pointer;
               font-family:inherit;text-align:center;transition:background 0.1s"
        class="dp-day-hover">
        ${y}
      </button>`;
    }).join('');

    return `
      <style>.dp-day-hover:hover { background: #E8E8E2 !important; }</style>
      <p style="font-size:13px;font-weight:600;color:#1C1C1A;text-align:center;margin:0 0 12px">
        ${sv ? 'Välj år' : 'Choose year'}
      </p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${buttons}</div>
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #E8E8E2">
        <button type="button" data-action="back-to-calendar"
          style="font-size:11px;color:#9A9A93;border:none;background:transparent;
                 cursor:pointer;font-family:inherit">
          ${sv ? '← Tillbaka' : '← Back'}
        </button>
      </div>`;
  }

  private handlePortalClick(e: Event) {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    const btn = target.closest('button[data-action]') as HTMLElement | null;
    if (!btn) return;

    const action = btn.dataset['action'];
    switch (action) {
      case 'prev': this.prevMonth(); this.rerenderPortal(); break;
      case 'next': if (!this.isNextMonthDisabled()) { this.nextMonth(); this.rerenderPortal(); } break;
      case 'toggle-year': this.showYearPicker.update(v => !v); this.rerenderPortal(); break;
      case 'back-to-calendar': this.showYearPicker.set(false); this.rerenderPortal(); break;
      case 'year': {
        const y = parseInt(btn.dataset['year'] ?? '0', 10);
        if (y) { this.viewYear.set(y); this.showYearPicker.set(false); this.rerenderPortal(); }
        break;
      }
      case 'day': {
        if (btn.dataset['selectable'] !== 'true') break;
        const iso = btn.dataset['iso'] ?? '';
        if (iso) this.selectDay(iso);
        break;
      }
      case 'today': this.goToday(); break;
      case 'clear': this.clear(); break;
    }
  }

  private rerenderPortal() {
    if (!this.portalEl) return;
    this.portalEl.innerHTML = this.buildCalendarHTML();
    // Re-attach click (bubbles, so the existing delegation listener still works)
  }

  private destroyPortal() {
    if (this.portalEl) {
      this.portalEl.remove();
      this.portalEl = null;
    }
  }


  toggle() {
    if (this.open()) {
      this.close();
    } else {
      this.showYearPicker.set(false);
      this.open.set(true);
      // Render portal after Angular has painted the trigger
      setTimeout(() => this.renderPortal());
    }
  }

  close() {
    this.open.set(false);
    this.destroyPortal();
    (this.el.nativeElement.querySelector(`#${this.triggerId}`) as HTMLElement)?.focus();
  }

  prevMonth() {
    if (this.viewMonth() === 0) { this.viewMonth.set(11); this.viewYear.update(y => y - 1); }
    else this.viewMonth.update(m => m - 1);
  }

  nextMonth() {
    if (this.viewMonth() === 11) { this.viewMonth.set(0); this.viewYear.update(y => y + 1); }
    else this.viewMonth.update(m => m + 1);
  }

  selectDay(iso: string) {
    this.valueChange.emit(iso);
    this.close();
  }

  goToday() {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
    this.viewYear.set(new Date().getFullYear());
    this.viewMonth.set(new Date().getMonth());
    this.valueChange.emit(today);
    this.close();
  }

  clear() { this.valueChange.emit(''); this.close(); }

  isToday(iso: string): boolean {
    return iso === new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
  }

  onTriggerKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.open()) { e.preventDefault(); this.close(); }
  }


  @HostListener('window:scroll', ['$event'])
  @HostListener('window:resize')
  onScrollOrResize() {
    if (!this.open() || !this.portalEl) return;
    const pos = this.getPosition();
    const calW = Math.min(288, window.innerWidth - 24);
    this.portalEl.style.top = `${pos.top}px`;
    this.portalEl.style.left = `${pos.left}px`;
    this.portalEl.style.width = `${calW}px`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent) {
    if (!this.open()) return;
    const target = e.target as Node;
    if (this.el.nativeElement.contains(target)) return;
    if (this.portalEl?.contains(target)) return;
    this.close();
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(e: KeyboardEvent) {
    if (this.open() && e.key === 'Escape') { e.preventDefault(); this.close(); }
  }
}
