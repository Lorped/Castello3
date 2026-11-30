import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertController, provideIonicAngular } from '@ionic/angular';
import { EMPTY, of, Subject } from 'rxjs';

import { DescMagia, MagiaComponent } from './magia.component';
import { Oggetto, Status, User } from '../global';
import { UserService } from '../user.service';

describe('MagiaComponent', () => {
  let component: MagiaComponent;
  let fixture: ComponentFixture<MagiaComponent>;
  let usamagia: ReturnType<typeof vi.fn>;
  let scanmagia: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    usamagia = vi.fn();
    scanmagia = vi.fn().mockReturnValue(of(new DescMagia()));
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
            scanmagia,
            usamagia,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MagiaComponent);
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

  it('blocks launching until the magic has loaded', () => {
    const result = new Subject<DescMagia>();
    scanmagia.mockReturnValue(result);
    fixture.destroy();
    fixture = TestBed.createComponent(MagiaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement;
    expect(button.disabled).toBe(true);
    component.lancia();
    expect(usamagia).not.toHaveBeenCalled();

    result.next(new DescMagia());
    result.complete();
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    usamagia.mockReturnValue(EMPTY);
    component.lancia();
    expect(usamagia).toHaveBeenCalledOnce();
  });

  it('keeps launching blocked and reports a load error', async () => {
    const result = new Subject<DescMagia>();
    scanmagia.mockReturnValue(result);
    const alert = document.createElement('ion-alert');
    const present = vi.spyOn(alert, 'present').mockResolvedValue();
    const createAlert = vi.spyOn(TestBed.inject(AlertController), 'create').mockResolvedValue(alert);
    vi.spyOn(console, 'error').mockImplementation(vi.fn());
    fixture.destroy();
    fixture = TestBed.createComponent(MagiaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    result.error(new Error('network error'));
    fixture.detectChanges();
    component.lancia();
    expect(usamagia).not.toHaveBeenCalled();
    expect((fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement).disabled).toBe(true);
    expect(createAlert).toHaveBeenCalledWith(expect.objectContaining({
      message: 'Impossibile caricare la magia. Torna indietro e riprova.',
    }));
    await Promise.resolve();
    expect(present).toHaveBeenCalledOnce();
  });

  it('unsubscribes from the load request when the component is destroyed', () => {
    const result = new Subject<DescMagia>();
    scanmagia.mockReturnValue(result);
    fixture.destroy();
    fixture = TestBed.createComponent(MagiaComponent);
    fixture.detectChanges();
    expect(result.observed).toBe(true);
    fixture.destroy();
    expect(result.observed).toBe(false);
  });

  it('prevents repeated launches and leaving while a launch is pending', () => {
    const result = new Subject<string>();
    usamagia.mockReturnValue(result);
    vi.spyOn(window, 'alert').mockImplementation(vi.fn());
    component.status.magie = true;
    component.myMagia.deltasan = -1;

    component.lancia();
    component.lancia();
    component.indietro();
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLIonButtonElement>);
    expect(buttons).toHaveLength(2);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    expect(component.status.magie).toBe(true);
    expect(usamagia).toHaveBeenCalledOnce();

    result.next('OK');
    result.complete();
    component.lancia();

    expect(usamagia).toHaveBeenCalledOnce();
    expect(component.user.Sanita).toBe(9);
    expect(component.lancioInCorso()).toBe(false);
    fixture.detectChanges();
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(false);
    component.indietro();
    expect(component.status.magie).toBe(false);
  });

  it('reports an error and re-enables launching', async () => {
    const result = new Subject<string>();
    usamagia.mockReturnValueOnce(result).mockReturnValue(EMPTY);
    const alert = document.createElement('ion-alert');
    const present = vi.spyOn(alert, 'present').mockResolvedValue();
    vi.spyOn(TestBed.inject(AlertController), 'create').mockResolvedValue(alert);
    vi.spyOn(console, 'error').mockImplementation(vi.fn());

    component.lancia();
    result.error(new Error('network error'));
    expect(component.lancioInCorso()).toBe(false);
    expect(component.disabled).toBe(false);
    component.lancia();
    expect(usamagia).toHaveBeenCalledTimes(2);
    await Promise.resolve();
    expect(present).toHaveBeenCalledOnce();
  });

  it.each([
    {
      name: 'caps combined SAN and Miti and ordinary PF',
      user: { Sanita: 8, Miti: 1, PF: 3, IDspecial: 0, xspecpg: 0 },
      magic: { deltasan: 3, deltamiti: 0, deltapf: 2 },
      expected: { Sanita: 9, Miti: 1, PF: 3 },
    },
    {
      name: 'clamps negative scores',
      user: { Sanita: 2, Miti: 1, PF: 1, IDspecial: 0, xspecpg: 0 },
      magic: { deltasan: -5, deltamiti: -2, deltapf: -3 },
      expected: { Sanita: 0, Miti: 0, PF: 0 },
    },
    {
      name: 'caps Miti before SAN and permits five PF for a specialist',
      user: { Sanita: 5, Miti: 9, PF: 4, IDspecial: '9', xspecpg: 0 },
      magic: { deltasan: 0, deltamiti: 3, deltapf: 2 },
      expected: { Sanita: 0, Miti: 10, PF: 5 },
    },
    {
      name: 'permits five PF for a student with the ability and converts string scores',
      user: { Sanita: '4', Miti: '2', PF: '3', IDspecial: 0, xspecpg: '9' },
      magic: { deltasan: 1, deltamiti: 1, deltapf: 1 },
      expected: { Sanita: 5, Miti: 3, PF: 4 },
    },
  ])('applies backend limits: $name', ({ user, magic, expected }) => {
    Object.assign(component.user, user);
    Object.assign(component.myMagia, magic);
    usamagia.mockReturnValue(of('OK'));
    vi.spyOn(window, 'alert').mockImplementation(vi.fn());
    const updated = vi.spyOn(component.user.punteggiAggiornati, 'next');

    component.lancia();

    expect(component.user).toMatchObject(expected);
    expect(updated).toHaveBeenCalledOnce();
  });
});
