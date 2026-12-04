import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular, Platform, RefresherCustomEvent } from '@ionic/angular';
import { EMPTY } from 'rxjs';
import { vi } from 'vitest';

import { Tab1Page } from './tab1.page';
import { Oggetto, Status, User } from '../global';
import { UserService } from '../user.service';
import { PushNotificationService } from '../push-notification.service';
import { SessionService } from '../session.service';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Tab1Page],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        User,
        Oggetto,
        Status,
        { provide: PushNotificationService, useValue: { clearSession: vi.fn() } },
        {
          provide: UserService,
          useValue: {
            getuser: () => EMPTY,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not apply iOS styles on web', () => {
    expect(fixture.nativeElement.classList.contains('ios-tab1')).toBe(
      TestBed.inject(Platform).is('ios'),
    );
  });

  it('clears shared state and navigation history without removing remembered credentials', () => {
    const user = TestBed.inject(User);
    const oggetto = TestBed.inject(Oggetto);
    const status = TestBed.inject(Status);
    const push = TestBed.inject(PushNotificationService);
    const navigate = vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
    const scores = user.punteggiAggiornati;
    const session = user.sessioneTerminata;
    const savedSession = TestBed.inject(SessionService);
    const scoresChanged = vi.fn();
    scores.subscribe(scoresChanged);
    Object.assign(user, { IDutente: 42, NomePG: 'Personaggio', PF: 1, registrationID: 'token' });
    savedSession.save();
    oggetto.id = 'object';
    status.magie = true;
    status.generico = true;
    localStorage.setItem('castellouserid', 'remembered');
    localStorage.setItem('castellopassword', 'remembered-password');

    component.logout();

    expect(user).toEqual({ ...new User(), punteggiAggiornati: scores, sessioneTerminata: session });
    expect(scoresChanged).toHaveBeenCalledOnce();
    expect(oggetto.id).toBe('');
    expect(status.magie).toBe(false);
    expect(status.generico).toBe(false);
    expect(push.clearSession).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem('castello-sessione')).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login', { replaceUrl: true });
    expect(localStorage.getItem('castellouserid')).toBe('remembered');
    expect(localStorage.getItem('castellopassword')).toBe('remembered-password');
    localStorage.removeItem('castellouserid');
    localStorage.removeItem('castellopassword');
  });

  it('cancels a scheduled refresh on logout', () => {
    vi.useFakeTimers();
    try {
      const getuser = vi.spyOn(TestBed.inject(UserService), 'getuser');
      vi.spyOn(TestBed.inject(NavController), 'navigateRoot').mockResolvedValue(true);
      const refresher = document.createElement('ion-refresher');
      const complete = vi.spyOn(refresher, 'complete').mockResolvedValue();
      refresher.addEventListener('ionRefresh', (event) => {
        component.handleRefresh(event as RefresherCustomEvent);
      });
      refresher.dispatchEvent(new CustomEvent('ionRefresh'));

      component.logout();
      vi.advanceTimersByTime(2000);

      expect(getuser).not.toHaveBeenCalled();
      expect(complete).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});
