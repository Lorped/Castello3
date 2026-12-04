import { Component, ElementRef, inject, OnDestroy, OnInit, viewChild } from '@angular/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { UserService } from '../user.service';
import { FormControl, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Status, User } from '../global';
import { Router } from '@angular/router';
import { PushNotificationService } from '../push-notification.service';
import { SessionService } from '../session.service';
import {
  IonButton,
  IonCheckbox,
  IonCol,
  IonContent,
  IonHeader,
  IonInput,
  IonInputPasswordToggle,
  IonItem,
  IonRow,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';


@Component({
    selector: 'app-login',
    templateUrl: './login.page.html',
    styleUrls: ['./login.page.scss'],
    imports: [
      FormsModule,
      ReactiveFormsModule,
      IonButton,
      IonCheckbox,
      IonCol,
      IonContent,
      IonHeader,
      IonInput,
      IonInputPasswordToggle,
      IonItem,
      IonRow,
      IonTitle,
      IonToolbar,
    ]
})
export class LoginPage implements OnInit, OnDestroy {
  private readonly userservice = inject(UserService);
  private readonly user = inject(User);
  private readonly router = inject(Router);
  private readonly status = inject(Status);
  private readonly pushNotificationService = inject(PushNotificationService);
  private readonly session = inject(SessionService);
  private readonly content = viewChild.required(IonContent, { read: ElementRef });
  private keyboardListeners: Promise<PluginListenerHandle>[] = [];

  login = new FormGroup({  
    email: new FormControl('',[ Validators.required ]),
    password: new FormControl('',[ Validators.required ]),
    checked: new FormControl(false),
  });
  ngOnInit() {
    const ee = window.localStorage.getItem( "castellouserid" ) ! ;
    const pp = window.localStorage.getItem( "castellopassword" ) ! ;
    this.login.controls.email.setValue(ee);
    this.login.controls.password.setValue(pp);
    //console.log(ee);
    
    if (ee != null )  { 
      this.login.controls.checked.setValue(true); 
    }

    this.keyboardListeners = [
      Keyboard.addListener('keyboardWillShow', (info) =>
        this.setKeyboardOffset(info.keyboardHeight),
      ),
      Keyboard.addListener('keyboardWillHide', () => this.setKeyboardOffset(0)),
    ];
  }

  ngOnDestroy() {
    this.keyboardListeners.forEach((listener) =>
      listener.then((handle) => handle.remove()),
    );
  }

  private setKeyboardOffset(height: number) {
    const content = this.content().nativeElement as HTMLElement;
    content.style.setProperty('--keyboard-offset', `${height}px`);

    if (height > 0) {
      setTimeout(() => {
        const activeElement = document.activeElement as HTMLElement | null;
        activeElement?.scrollIntoView({
          block: 'center',
          behavior: 'smooth',
        });
      }, 100);
    }
  }

  doLogin(){

    //console.log (this.login);
    //console.log (this.login.controls.checked.value);

    this.userservice.login(this.login.controls.email.value !, this.login.controls.password.value !).subscribe(
      (resp) => {
        if ( this.login.controls.checked.value == true ) {
          window.localStorage.setItem( "castellouserid" , this.login.controls.email.value ! );
          window.localStorage.setItem( "castellopassword" , this.login.controls.password.value ! );
        } else {
          window.localStorage.removeItem( "castellouserid" );
          window.localStorage.removeItem( "castellopassword" );
        }


        this.user.CognomePG = resp.user.CognomePG;
        this.user.IDbp = resp.user.IDbp;
        this.user.IDprofessione = resp.user.IDprofessione;
        this.user.IDspecial = resp.user.IDspecial;
        this.user.IDutente = resp.user.IDutente;
        this.user.Miti = Number ( resp.user.Miti);
        this.user.NomePG = resp.user.NomePG;
        this.user.PF = Number (resp.user.PF);
        this.user.Sanita = Number (resp.user.Sanita);
        this.user.URLimg = resp.user.URLimg;
        this.user.aaaa = resp.user.aaaa;
        this.user.bonus = resp.user.bonus;
        this.user.desc = resp.user.desc;
        this.user.descbp = resp.user.descbp;
        this.user.gg = resp.user.gg;
        this.user.mm = resp.user.mm;
        this.user.nomeprofessione = resp.user.nomeprofessione;
        this.user.nomespecial = resp.user.nomespecial;
        this.user.registrationID = resp.user.registrationID;
        this.user.xbonus = resp.user.xbonus;
        this.user.xspecpg = resp.user.xspecpg;
        this.session.save();
        

        //console.log("user: ", this.user);
        this.status.generico = false;
        this.status.magie = false;






        void this.pushNotificationService
          .register(this.user.IDutente)
          .catch((error: unknown) => {
            console.error('Registrazione notifiche push non riuscita', error);
          });

        this.router.navigate(['tabs']);

      }, 
      error => {
        switch ( error.status ) {
          case 401:
            alert("Non autorizzato");
          break;
          case 404:
            alert("Scheda non trovata");
          break;
          default:
            alert("Server error");
        }
      }
    );
  }

}
