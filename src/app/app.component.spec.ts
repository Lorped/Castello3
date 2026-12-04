import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app.component';
import { PwaUpdateService } from './pwa-update.service';
import { User } from './global';

describe('AppComponent', () => {

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        User,
        {
          provide: PwaUpdateService,
          useValue: { start: vi.fn() },
        },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('restores the saved user when the application starts', () => {
    sessionStorage.setItem('castello-sessione', JSON.stringify({ IDutente: 42, NomePG: 'Personaggio' }));
    try {
      TestBed.createComponent(AppComponent);
      expect(TestBed.inject(User).IDutente).toBe(42);
      expect(TestBed.inject(User).NomePG).toBe('Personaggio');
    } finally {
      sessionStorage.removeItem('castello-sessione');
    }
  });

});
