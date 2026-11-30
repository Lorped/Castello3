import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { UserService } from '../user.service';
import { Oggetto, Status, User , DescOggetto} from '../global';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonInput,
  IonRow,
} from '@ionic/angular';
import { finalize } from 'rxjs';




@Component({
    selector: 'app-oggetto',
    templateUrl: './oggetto.component.html',
    styleUrls: ['./oggetto.component.scss'],
    imports: [
      FormsModule,
      IonButton,
      IonCard,
      IonCardContent,
      IonCardHeader,
      IonCardSubtitle,
      IonCardTitle,
      IonCol,
      IonInput,
      IonRow,
    ]
})
export class OggettoComponent  implements OnInit {

  newoggetto = new DescOggetto();
  flagdomanda = 0;
  flagsi = 0;
  flagno = 0;

  rispok = 0;
  miarisposta = '';

  NumRisposte = 1;
  readonly domandaInCorso = signal(false);
  readonly enigmaInCorso = signal(false);
  public readonly userservice = inject(UserService);
  public readonly oggetto = inject(Oggetto);
  public readonly status = inject(Status);
  public readonly user = inject(User);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly alertController = inject(AlertController);

  ngOnInit() {

    this.userservice.scanoggetto(this.oggetto.id).subscribe(
      (data) => {
        //console.log(data);
        this.newoggetto = data;
        //console.log(this.newoggetto);

        this.user.Sanita =  this.newoggetto.newsan;
        this.user.Miti = this.newoggetto.newmiti;
        this.user.PF = this.newoggetto.newpf;

        if(this.newoggetto.domanda != '') {
          this.flagdomanda = 1;
        }
        this.user.punteggiAggiornati.next();
        this.changeDetectorRef.markForCheck();
      }
    );
  }

  dismiss(){
    if (this.domandaInCorso() || this.enigmaInCorso()) {
      return;
    }
    this.flagdomanda = 0;
    this.flagsi = 0;
    this.flagno = 0;
    this.status.generico = false;
  }

  RispSI(){
    if (this.domandaInCorso() || this.flagsi === 1 || this.flagno === 1) {
      return;
    }
    this.domandaInCorso.set(true);
    // mando call per segnare il tutto
    this.userservice.risposta(1, this.oggetto.id).pipe(
      finalize(() => this.domandaInCorso.set(false)),
    ).subscribe({
      next: (data) => {
        //console.log(data);

        this.user.Sanita = data.sanita;
        this.user.Miti = data.miti;
        this.user.PF = data.pf;

        this.flagsi = 1;
        this.user.punteggiAggiornati.next();
        this.changeDetectorRef.markForCheck();
      },
      error: (error: unknown) => this.segnalaErroreRisposta(error),
    });
    
  }

  RispNO(){
    if (this.domandaInCorso() || this.flagsi === 1 || this.flagno === 1) {
      return;
    }
    this.domandaInCorso.set(true);
    // mando call per segnare il tutto
    this.userservice.risposta(0, this.oggetto.id).pipe(
      finalize(() => this.domandaInCorso.set(false)),
    ).subscribe({
      next: () => {
        //console.log(data);
        this.flagno = 1;
        this.user.punteggiAggiornati.next();
        this.changeDetectorRef.markForCheck();
      },
      error: (error: unknown) => this.segnalaErroreRisposta(error),
    });
  }

  Risposta(){
    if (this.enigmaInCorso() || this.rispok !== 0) {
      return;
    }
    if (this.miarisposta.toUpperCase() == this.newoggetto.password.toUpperCase()) {
      this.enigmaInCorso.set(true);
      // mando call per segnare risposta corretta
      this.userservice.risposta2(0, this.oggetto.id).pipe(
        finalize(() => this.enigmaInCorso.set(false)),
      ).subscribe({
        next: () => {
        //console.log(data);
          this.rispok = 1;     
          this.changeDetectorRef.markForCheck();
        },
        error: (error: unknown) => this.segnalaErroreRisposta(error),
      });
    } else {
      this.rispok = 2;
      this.NumRisposte++;
      if (this.NumRisposte > 10) {
        this.enigmaInCorso.set(true);
        // mando call per segnare max risposte sbagliate
        this.userservice.risposta2(1, this.oggetto.id).pipe(
          finalize(() => this.enigmaInCorso.set(false)),
        ).subscribe({
          error: (error: unknown) => this.segnalaErroreRisposta(error),
        });
      }
    }
  }

  riprova(){
    this.rispok = 0;
    this.miarisposta = '';
  }

  private segnalaErroreRisposta(error: unknown): void {
    console.error('Errore durante l’invio della risposta', error);
    void this.mostraErroreRisposta();
  }

  private async mostraErroreRisposta(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Errore',
      message: 'Impossibile confermare la risposta. Verifica la connessione.',
      buttons: ['OK'],
    });
    await alert.present();
  }

}
