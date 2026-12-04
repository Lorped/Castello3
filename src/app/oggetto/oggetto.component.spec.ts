import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertController, provideIonicAngular } from '@ionic/angular';
import { EMPTY, Subject } from 'rxjs';

import { OggettoComponent } from './oggetto.component';
import { DescOggetto, Oggetto, Status, User } from '../global';
import { UserService } from '../user.service';

describe('OggettoComponent', () => {
  let component: OggettoComponent;
  let fixture: ComponentFixture<OggettoComponent>;
  let risposta: ReturnType<typeof vi.fn>;
  let risposta2: ReturnType<typeof vi.fn>;
  let scan: Subject<DescOggetto>;

  beforeEach(async () => {
    risposta = vi.fn();
    risposta2 = vi.fn();
    scan = new Subject<DescOggetto>();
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
            scanoggetto: () => scan,
            risposta,
            risposta2,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OggettoComponent);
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

  it('shows the group completion response from the scan', () => {
    const response = new DescOggetto();
    response.descrizione5 = 'Gruppo completato: Primo\nRicompensa\n\nGruppo completato: Secondo\nIndizio';

    scan.next(response);
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('ion-card') as NodeListOf<HTMLElement>);
    const groupCard = cards.find((card) => card.querySelector('ion-card-title')?.textContent?.trim() === 'GRUPPO COMPLETATO');
    expect(groupCard?.querySelector('ion-card-content')?.textContent?.trim()).toBe(response.descrizione5);
  });

  it('does not show a group completion card when the scan has no completion', () => {
    scan.next(new DescOggetto());
    fixture.detectChanges();

    const titles = Array.from(fixture.nativeElement.querySelectorAll('ion-card-title') as NodeListOf<HTMLElement>);
    expect(titles.some((title) => title.textContent?.trim() === 'GRUPPO COMPLETATO')).toBe(false);
  });

  it.each(['SI', 'NO'] as const)('blocks both choices while %s is being sent', (choice) => {
    const result = new Subject<{ sanita: number; miti: number; pf: number }>();
    risposta.mockReturnValue(result);
    component.newoggetto.domanda = 'Domanda';
    fixture.detectChanges();

    if (choice === 'SI') {
      component.RispSI();
    } else {
      component.RispNO();
    }
    component.RispSI();
    component.RispNO();
    fixture.detectChanges();

    expect(risposta).toHaveBeenCalledTimes(1);
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLIonButtonElement>)
      .filter((button) => ['SI', 'NO'].includes(button.textContent?.trim() ?? ''));
    expect(buttons).toHaveLength(2);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    result.next({ sanita: 8, miti: 1, pf: 2 });
    result.complete();
    component.RispSI();
    component.RispNO();
    expect(risposta).toHaveBeenCalledTimes(1);
    expect(component.domandaInCorso()).toBe(false);
    expect(choice === 'SI' ? component.flagsi : component.flagno).toBe(1);
  });

  it('reports an error and re-enables the choices', async () => {
    const result = new Subject<{ sanita: number; miti: number; pf: number }>();
    risposta.mockReturnValueOnce(result).mockReturnValue(EMPTY);
    const alert = document.createElement('ion-alert');
    const present = vi.spyOn(alert, 'present').mockResolvedValue();
    vi.spyOn(TestBed.inject(AlertController), 'create').mockResolvedValue(alert);
    vi.spyOn(console, 'error').mockImplementation(vi.fn());

    component.RispSI();
    result.error(new Error('network error'));
    expect(component.domandaInCorso()).toBe(false);
    expect(component.flagsi).toBe(0);
    component.RispNO();
    expect(risposta).toHaveBeenCalledTimes(2);
    expect(TestBed.inject(AlertController).create).toHaveBeenCalledOnce();
    await Promise.resolve();
    expect(present).toHaveBeenCalledOnce();
  });

  it('prevents duplicate correct answers while the request is pending and after success', () => {
    const result = new Subject<string>();
    risposta2.mockReturnValue(result);
    component.newoggetto.password = 'risposta';
    component.miarisposta = 'RISPOSTA';
    component.newoggetto.richiesta = 'Enigma';
    fixture.detectChanges();

    component.Risposta();
    component.Risposta();
    fixture.detectChanges();
    const button = Array.from(fixture.nativeElement.querySelectorAll('ion-button') as NodeListOf<HTMLIonButtonElement>)
      .find((element) => element.textContent?.includes('Invia'));
    expect(button?.disabled).toBe(true);
    expect(risposta2).toHaveBeenCalledTimes(1);
    result.next('OK');
    result.complete();
    component.Risposta();
    expect(risposta2).toHaveBeenCalledTimes(1);
    expect(component.rispok).toBe(1);
    expect(component.enigmaInCorso()).toBe(false);
  });

  it('does not close the component while a response is pending', () => {
    risposta.mockReturnValue(new Subject());
    component.status.generico = true;
    component.RispNO();
    component.dismiss();
    expect(component.status.generico).toBe(true);
  });
});
