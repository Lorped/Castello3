import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { EMPTY } from 'rxjs';

import { OggettoComponent } from './oggetto.component';
import { Oggetto, Status, User } from '../global';
import { UserService } from '../user.service';

describe('OggettoComponent', () => {
  let component: OggettoComponent;
  let fixture: ComponentFixture<OggettoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OggettoComponent],
      providers: [
        provideIonicAngular(),
        Oggetto,
        Status,
        User,
        {
          provide: UserService,
          useValue: {
            scanoggetto: () => EMPTY,
            risposta: () => EMPTY,
            risposta2: () => EMPTY,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OggettoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
