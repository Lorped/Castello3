import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { EMPTY } from 'rxjs';

import { MagiaComponent } from './magia.component';
import { Oggetto, Status, User } from '../global';
import { UserService } from '../user.service';

describe('MagiaComponent', () => {
  let component: MagiaComponent;
  let fixture: ComponentFixture<MagiaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MagiaComponent],
      providers: [
        provideIonicAngular(),
        Oggetto,
        Status,
        User,
        {
          provide: UserService,
          useValue: {
            scanmagia: () => EMPTY,
            usamagia: () => EMPTY,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MagiaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
