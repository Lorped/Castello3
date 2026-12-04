import { ChangeDetectorRef, Component, OnInit, inject, DestroyRef  } from '@angular/core';
import { Oggetto, Status, User } from '../global';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../user.service';
import { PushNotificationService } from '../push-notification.service';
import { finalize, takeUntil, timer } from 'rxjs';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonRefresher,
  IonRefresherContent,
  IonRow,
  IonTitle,
  IonToolbar,
  NavController,
  Platform,
  RefresherCustomEvent,
} from '@ionic/angular';

@Component({
    selector: 'app-tab1',
    templateUrl: 'tab1.page.html',
    styleUrls: ['tab1.page.scss'],
    host: {
      '[class.ios-tab1]': 'isIos',
    },
    imports: [
      IonBadge,
      IonButton,
      IonButtons,
      IonCard,
      IonCardContent,
      IonCardHeader,
      IonCardSubtitle,
      IonCardTitle,
      IonCol,
      IonContent,
      IonGrid,
      IonHeader,
      IonIcon,
      IonItem,
      IonLabel,
      IonRefresher,
      IonRefresherContent,
      IonRow,
      IonTitle,
      IonToolbar,
    ]
})
export class Tab1Page implements OnInit {
  private destroyRef = inject(DestroyRef);
  protected readonly isIos = inject(Platform).is('ios');
  public readonly user = inject(User);
  private readonly oggetto = inject(Oggetto);
  private readonly status = inject(Status);
  private readonly navController = inject(NavController);
  private readonly pushNotifications = inject(PushNotificationService);
  public readonly userservice = inject(UserService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  img = '';

  constructor() {


    this.user.punteggiAggiornati
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.changeDetectorRef.markForCheck());
  
  }

  ngOnInit() {
    //console.log("user tab1", this.user);

    if (this.user.URLimg != "nopicture.gif") {
      this.img = "https://www.roma-by-night.it/Castello/assets/" + this.user.URLimg;
    } else {
      this.img="assets/imgs/nopicture.gif";  
    }

  
  }

  logout(){
    this.pushNotifications.clearSession();
    this.oggetto.id = '';
    this.status.magie = false;
    this.status.generico = false;
    this.user.reset();
    void this.navController.navigateRoot('/login', { replaceUrl: true });
  }


  handleRefresh(event: RefresherCustomEvent) {
    timer(2000).pipe(
      takeUntil(this.user.sessioneTerminata),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => event.target.complete()),
    ).subscribe(() => {
      this.loadusr();
    });
  }

  loadusr(){
    this.userservice.getuser().subscribe(
      data => {
        this.user.Sanita = Number(data.Sanita);
        this.user.Miti = Number(data.Miti);
        this.user.PF = Number(data.PF);
        this.user.punteggiAggiornati.next();
        this.changeDetectorRef.markForCheck();
      }
    );
  }

}
