import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { LoginPage } from './login.page';
import { Status, User } from '../global';
import { UserService } from '../user.service';
import { PushNotificationService } from '../push-notification.service';

const { removeKeyboardListener } = vi.hoisted(() => ({
  removeKeyboardListener: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@capacitor/keyboard', () => ({
  Keyboard: {
    addListener: vi.fn().mockImplementation(async () => ({
      remove: removeKeyboardListener,
    })),
  },
}));

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;
  const login = vi.fn();
  const registerPush = vi.fn().mockResolvedValue(undefined);
  const navigate = vi.fn().mockResolvedValue(true);

  beforeEach(async () => {
    sessionStorage.clear();
    login.mockReset();
    registerPush.mockClear();
    removeKeyboardListener.mockClear();

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideHttpClient(),
        provideIonicAngular(),
        User,
        Status,
        {
          provide: Router,
          useValue: { navigate },
        },
        {
          provide: UserService,
          useValue: { login },
        },
        {
          provide: PushNotificationService,
          useValue: { register: registerPush },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should register push notifications after login', () => {
    login.mockReturnValue(
      of({
        user: {
          IDutente: 42,
        },
      }),
    );
    component.login.controls.email.setValue('player');
    component.login.controls.password.setValue('secret');

    component.doLogin();

    expect(registerPush).toHaveBeenCalledOnce();
    expect(registerPush).toHaveBeenCalledWith(42);
    expect(JSON.parse(sessionStorage.getItem('castello-sessione') ?? '{}').IDutente).toBe(42);
  });

  it('should remove keyboard listeners when destroyed', async () => {
    component.ngOnDestroy();
    await Promise.resolve();

    expect(removeKeyboardListener).toHaveBeenCalledTimes(2);
  });
});
