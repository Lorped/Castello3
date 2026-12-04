import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { User } from './global';
import { SessionService } from './session.service';

describe('SessionService', () => {
  const key = 'castello-sessione';

  function start(): { user: User; session: SessionService } {
    TestBed.configureTestingModule({ providers: [User] });
    return { user: TestBed.inject(User), session: TestBed.inject(SessionService) };
  }

  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('restores a logged-in user and updated scores after reloading the PWA', () => {
    const { user, session } = start();
    Object.assign(user, { IDutente: 42, NomePG: 'Personaggio', PF: 3 });
    session.save();
    user.PF = 1;
    user.punteggiAggiornati.next();

    TestBed.resetTestingModule();
    const restored = start().user;
    expect(restored.IDutente).toBe(42);
    expect(restored.NomePG).toBe('Personaggio');
    expect(restored.PF).toBe(1);
    expect(sessionStorage.getItem(key)).not.toContain('password');
  });

  it('removes the saved session on logout and does not restore it on reload', () => {
    const { user, session } = start();
    user.IDutente = 42;
    session.save();
    user.reset();
    expect(sessionStorage.getItem(key)).toBeNull();

    TestBed.resetTestingModule();
    expect(start().user.IDutente).toBe(0);
  });

  it('rejects invalid stored data instead of restoring a partial user', () => {
    sessionStorage.setItem(key, JSON.stringify({ IDutente: 42, NomePG: { invalid: true } }));
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { user } = start();

    expect(user.IDutente).toBe(0);
    expect(sessionStorage.getItem(key)).toBeNull();
    expect(error).toHaveBeenCalledOnce();
  });

  it('does not persist or restore sessions on native platforms', () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    sessionStorage.setItem(key, JSON.stringify({ IDutente: 42 }));
    const { user, session } = start();
    expect(user.IDutente).toBe(0);
    user.IDutente = 43;
    session.save();
    expect(JSON.parse(sessionStorage.getItem(key) ?? '{}').IDutente).toBe(42);
  });
});
