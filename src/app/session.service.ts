import { DestroyRef, inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Capacitor } from '@capacitor/core';
import { User } from './global';

const SESSION_KEY = 'castello-sessione';
const SESSION_FIELDS = [
  'IDutente', 'NomePG', 'CognomePG', 'IDprofessione', 'nomeprofessione', 'desc',
  'IDspecial', 'nomespecial', 'bonus', 'Miti', 'Sanita', 'PF', 'URLimg',
  'IDbp', 'descbp', 'gg', 'mm', 'aaaa', 'xspecpg', 'IDspecialx', 'xbonus',
] as const satisfies readonly (keyof User)[];

@Service()
export class SessionService {
  private readonly user = inject(User);
  private readonly destroyRef = inject(DestroyRef);
  private readonly enabled = !Capacitor.isNativePlatform();

  constructor() {
    if (!this.enabled) {
      return;
    }

    this.restore();
    this.user.punteggiAggiornati.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.save());
    this.user.sessioneTerminata.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.clear());
  }

  save(): void {
    if (!this.enabled || !Number.isInteger(Number(this.user.IDutente)) || Number(this.user.IDutente) <= 0) {
      return;
    }

    const data = Object.fromEntries(
      SESSION_FIELDS.map((key) => [key, this.user[key]]),
    );
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch (error: unknown) {
      console.error('Impossibile salvare la sessione della PWA', error);
    }
  }

  private restore(): void {
    try {
      const saved = window.sessionStorage.getItem(SESSION_KEY);
      if (saved === null) {
        return;
      }

      const data: unknown = JSON.parse(saved);
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Dati della sessione non validi');
      }
      const values = data as Record<string, unknown>;
      const id = values['IDutente'];
      if ((typeof id !== 'number' && typeof id !== 'string')
          || !Number.isInteger(Number(id)) || Number(id) <= 0) {
        throw new Error('Identificativo della sessione non valido');
      }

      const restored: Record<string, string | number | null> = {};
      for (const key of SESSION_FIELDS) {
        if (!(key in values)) {
          continue;
        }
        const defaultValue = this.user[key];
        const value = values[key];
        const valid = value === null
          || (typeof defaultValue === 'string' && typeof value === 'string')
          || (typeof defaultValue === 'number'
            && (typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))
            && Number.isFinite(Number(value)));
        if (!valid || (typeof value !== 'string' && typeof value !== 'number' && value !== null)) {
          throw new Error('Campo della sessione non valido: ' + key);
        }
        restored[key] = value;
      }
      Object.assign(this.user, restored);
    } catch (error: unknown) {
      console.error('Impossibile ripristinare la sessione della PWA', error);
      this.clear();
    }
  }

  private clear(): void {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch (error: unknown) {
      console.error('Impossibile eliminare la sessione della PWA', error);
    }
  }
}
