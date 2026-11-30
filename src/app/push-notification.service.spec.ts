import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { vi } from 'vitest';

import { PushNotificationService } from './push-notification.service';

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  requestPermissions: vi.fn(),
  register: vi.fn(),
  isSupported: vi.fn(),
  getToken: vi.fn(),
  onMessage: vi.fn(),
}));

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    addListener: mocks.addListener,
    requestPermissions: mocks.requestPermissions,
    register: mocks.register,
  },
}));

vi.mock('firebase/app', () => ({
  getApp: vi.fn(),
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({})),
}));

vi.mock('firebase/messaging', () => ({
  isSupported: mocks.isSupported,
  getMessaging: vi.fn(() => ({})),
  getToken: mocks.getToken,
  onMessage: mocks.onMessage,
}));

describe('PushNotificationService logout', () => {
  let service: PushNotificationService;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PushNotificationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ignores native registration events after logout and uses the next user', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
    let registration: (token: { value: string }) => void = () => {
      throw new Error('Listener non registrato');
    };
    mocks.addListener.mockImplementation(async (event: string, listener: typeof registration) => {
      if (event === 'registration') {
        registration = listener;
      }
      return { remove: vi.fn() };
    });
    mocks.requestPermissions.mockResolvedValue({ receive: 'granted' });
    mocks.register.mockResolvedValue(undefined);

    await service.register(42);
    service.clearSession();
    registration({ value: 'token' });
    http.expectNone(() => true);

    await service.register(43);
    registration({ value: 'token' });
    const request = http.expectOne((req) => req.params.get('userid') === '43');
    expect(request.request.params.get('id')).toBe('token');
    request.flush({});
  });

  it('does not save a web token from a session that ended during registration', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    mocks.isSupported.mockResolvedValue(true);
    vi.stubGlobal('Notification', { requestPermission: vi.fn().mockResolvedValue('granted') });
    vi.stubGlobal('navigator', {
      serviceWorker: { register: vi.fn().mockResolvedValue({}) },
    });
    let resolveOldToken: (token: string) => void = () => {
      throw new Error('Token non richiesto');
    };
    mocks.getToken
      .mockImplementationOnce(() => new Promise<string>((resolve) => { resolveOldToken = resolve; }))
      .mockResolvedValueOnce('new-token');

    const oldRegistration = service.register(42);
    await vi.waitFor(() => expect(mocks.getToken).toHaveBeenCalledTimes(1));
    service.clearSession();
    const newRegistration = service.register(43);
    await vi.waitFor(() => expect(mocks.getToken).toHaveBeenCalledTimes(2));
    const request = http.expectOne((req) => req.params.get('userid') === '43');
    expect(request.request.params.get('id')).toBe('new-token');
    request.flush({});
    await newRegistration;
    resolveOldToken('old-token');
    await oldRegistration;
    http.expectNone(() => true);
  });
});
