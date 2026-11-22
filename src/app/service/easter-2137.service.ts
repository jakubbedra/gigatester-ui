import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * Easter egg: o 21:37 w sidebarze pojawia się pozycja "Barka gier".
 * Raz pokazana zostaje do odświeżenia strony.
 * Można ją też wywołać z konsoli: `enable2137 = true` (albo `window['enable-2137'] = true`).
 *
 * Barka gier to osobny projekt (repo barka-gier) — tylko linkujemy do niej.
 */
@Injectable({ providedIn: 'root' })
export class Easter2137Service implements OnDestroy {
  /** Adres Barki gier. Lokalnie jej dev server stoi na porcie 2137. */
  static readonly BARKA_GIER_URL = 'https://barka-gier.netlify.app/';

  private readonly visibleSubject = new BehaviorSubject<boolean>(false);
  readonly visible$ = this.visibleSubject.asObservable();

  private timerId?: ReturnType<typeof setInterval>;

  constructor(private zone: NgZone) {
    this.exposeConsoleSwitch();
    if (Easter2137Service.isPapieskaGodzina()) {
      this.show();
      return;
    }
    // Sprawdzamy co sekundę poza strefą Angulara, żeby nie odpalać change detection bez potrzeby.
    this.zone.runOutsideAngular(() => {
      this.timerId = setInterval(() => {
        if (Easter2137Service.isPapieskaGodzina()) this.zone.run(() => this.show());
      }, 1000);
    });
  }

  get barkaUrl(): string {
    const url = new URL(Easter2137Service.BARKA_GIER_URL);
    url.searchParams.set('powrot', window.location.origin + '/home');
    return url.toString();
  }

  static isPapieskaGodzina(now = new Date()): boolean {
    return now.getHours() === 21 && now.getMinutes() === 37;
  }

  show(): void {
    this.stopTimer();
    if (!this.visibleSubject.value) {
      this.visibleSubject.next(true);
      console.log('%c⛵ Barka gier odblokowana. Pan kiedyś stanął nad brzegiem...', 'color:#f5c542;font-weight:bold');
    }
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private stopTimer(): void {
    if (this.timerId !== undefined) {
      clearInterval(this.timerId);
      this.timerId = undefined;
    }
  }

  private exposeConsoleSwitch(): void {
    const self = this;
    const descriptor: PropertyDescriptor = {
      configurable: true,
      get: () => self.visibleSubject.value,
      set: (v: unknown) => {
        if (v === true || v === 'true') self.zone.run(() => self.show());
      }
    };
    Object.defineProperty(window, 'enable2137', descriptor);
    Object.defineProperty(window, 'enable-2137', descriptor);
  }
}
