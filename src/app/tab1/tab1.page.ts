import { ChangeDetectorRef, Component, OnInit, inject, DestroyRef  } from '@angular/core';
import { User } from '../global';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { UserService } from '../user.service';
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
  public readonly router = inject(Router);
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
    this.router.navigate(['login']);
  }


  handleRefresh(event: RefresherCustomEvent) {
    setTimeout(() => {
      this.loadusr();
      event.target.complete();
    }, 2000);
  }

  loadusr(){
    this.userservice.getuser().subscribe(
      data => {
        this.user.Sanita = Number(data.Sanita);
        this.user.Miti = Number(data.Miti);
        this.user.PF = Number(data.PF);
        this.changeDetectorRef.markForCheck();
      }
    );
  }

}
