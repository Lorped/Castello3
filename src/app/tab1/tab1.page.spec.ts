import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular, Platform } from '@ionic/angular';
import { EMPTY } from 'rxjs';

import { Tab1Page } from './tab1.page';
import { User } from '../global';
import { UserService } from '../user.service';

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
});
