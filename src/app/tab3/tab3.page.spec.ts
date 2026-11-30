import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { provideIonicAngular } from '@ionic/angular';
import { EMPTY } from 'rxjs';

import { Tab3Page } from './tab3.page';
import { Messaggio, User } from '../global';
import { UserService } from '../user.service';

vi.mock('@capacitor/browser', () => ({
  Browser: { open: vi.fn().mockResolvedValue(undefined) },
}));

describe('Tab3Page', () => {
  let component: Tab3Page;
  let fixture: ComponentFixture<Tab3Page>;

  beforeEach(async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    await TestBed.configureTestingModule({
      imports: [Tab3Page],
      providers: [
        provideIonicAngular(),
        User,
        {
          provide: UserService,
          useValue: {
            scanlist: () => EMPTY,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders a secure external link in the web app', () => {
    fixture.destroy();
    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    const messaggio = Object.assign(new Messaggio(), { url: 'https://example.com/message' });
    component.timeline = [{ tipo: 'messaggio', data: '', timestamp: 0, messaggio }];
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement;
    expect(button.href).toBe(messaggio.url);
    expect(button.target).toBe('_blank');
    expect(button.rel).toBe('noopener noreferrer');
  });

  it('uses the native browser plugin on native platforms', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    fixture.destroy();
    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    const messaggio = Object.assign(new Messaggio(), { url: 'https://example.com/message' });
    component.timeline = [{ tipo: 'messaggio', data: '', timestamp: 0, messaggio }];
    const open = vi.mocked(Browser.open);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement;
    button.click();
    await fixture.whenStable();
    expect(open).toHaveBeenCalledWith({ url: messaggio.url, windowName: '_system' });
  });
});
