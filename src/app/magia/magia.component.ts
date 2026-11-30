import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../user.service';
import { Oggetto, Status, User } from '../global';
import {
  AlertController,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonCol,
  IonRow,
} from '@ionic/angular';
import { finalize } from 'rxjs';

export class DescMagia  {
  public nome = '';
  public descrizione = '';
  public minmiti = 0;
  public mitiPG = 0 ;
  public deltasan = 0 ;
  public deltamiti = 0;
  public deltapf = 0;
  
}

@Component({
    selector: 'app-magia',
    templateUrl: './magia.component.html',
    styleUrls: ['./magia.component.scss'],
    imports: [IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonCol, IonRow]
})
export class MagiaComponent  implements OnInit {

  disabled = false ;
  readonly magiaCaricata = signal(false);
  readonly lancioInCorso = signal(false);
  public readonly userservice = inject(UserService);
  public readonly oggetto = inject(Oggetto);
  public readonly user = inject(User);
  public readonly status = inject(Status);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly alertController = inject(AlertController);

  outputNome = '???????';
  outputDescrizione = '???????';
  outputSAN = '??';

  myMagia = new DescMagia();

  ngOnInit() {
    this.disabled = false;
    this.userservice.scanmagia(this.oggetto.id).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (data) => {
        
        //console.log(data);

        this.myMagia = data;
        this.myMagia.minmiti = Number (this.myMagia.minmiti);
        this.myMagia.mitiPG = Number (this.myMagia.mitiPG);
        this.myMagia.deltasan = Number (this.myMagia.deltasan);
        this.myMagia.deltamiti = Number (this.myMagia.deltamiti);
        this.myMagia.deltapf = Number (this.myMagia.deltapf);

        if (this.myMagia.minmiti <= this.myMagia.mitiPG) {
          this.outputNome = this.myMagia.nome;
          this.outputDescrizione = this.myMagia.descrizione;
          this.outputSAN = this.myMagia.deltasan.toString();
        }

        this.magiaCaricata.set(true);
        this.changeDetectorRef.markForCheck();
        
      },
      error: (error: unknown) => {
        console.error('Errore durante il caricamento della magia', error);
        void this.mostraErrore('Impossibile caricare la magia. Torna indietro e riprova.');
      },
    });
  }

  lancia() {
    if (!this.magiaCaricata() || this.disabled || this.lancioInCorso()) {
      return;
    }
    this.lancioInCorso.set(true);

    this.outputNome = this.myMagia.nome;
    this.outputDescrizione = this.myMagia.descrizione;
    this.outputSAN = this.myMagia.deltasan.toString();

    this.userservice.usamagia(this.oggetto.id).pipe(
      finalize(() => this.lancioInCorso.set(false)),
    ).subscribe({
      next: () => {
        this.outputNome = this.myMagia.nome;
        this.outputDescrizione = this.myMagia.descrizione;
        this.outputSAN = this.myMagia.deltasan.toString();

        const maxPf = Number(this.user.IDspecial) === 9 || Number(this.user.xspecpg) === 9 ? 5 : 3;
        this.user.Miti = Math.max(0, Math.min(10, Number(this.user.Miti) + this.myMagia.deltamiti));
        this.user.Sanita = Math.min(
          Math.max(0, Math.min(10, Number(this.user.Sanita) + this.myMagia.deltasan)),
          10 - this.user.Miti,
        );
        this.user.PF = Math.max(0, Math.min(maxPf, Number(this.user.PF) + this.myMagia.deltapf));

        alert ('Magia Lanciata!');
        this.disabled = true;
        this.user.punteggiAggiornati.next();
        this.changeDetectorRef.markForCheck();

      },
      error: (error: unknown) => {
        console.error('Errore durante il lancio della magia', error);
        void this.mostraErrore('Impossibile confermare il lancio della magia. Verifica la connessione.');
      },
    });
    
  }
  indietro(){
    if (this.lancioInCorso()) {
      return;
    }
    this.status.magie = false ;
    this.status.generico = false;
    this.disabled=false;
  }

  private async mostraErrore(message: string): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Errore',
      message,
      buttons: ['OK'],
    });
    await alert.present();
  }
}
