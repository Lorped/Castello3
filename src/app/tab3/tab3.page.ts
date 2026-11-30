import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Scan, User , Messaggio} from '../global';
import { UserService } from '../user.service';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

@Component({
    selector: 'app-tab3',
    templateUrl: 'tab3.page.html',
    styleUrls: ['tab3.page.scss'],
    imports: [
      IonButton,
      IonCard,
      IonCardContent,
      IonCardHeader,
      IonCardSubtitle,
      IonCardTitle,
      IonContent,
      IonHeader,
      IonTitle,
      IonToolbar,
    ]
})
export class Tab3Page {

  scanlist: Scan[] = [];
  messaggi: Messaggio[] = [];
  timeline: ({ tipo: 'scan', data: string, timestamp: number, scan: Scan } | { tipo: 'messaggio', data: string, timestamp: number, messaggio: Messaggio })[] = [];

  public readonly user = inject(User);
  public readonly userservice = inject(UserService);
  readonly isNative = Capacitor.isNativePlatform();
  private readonly changeDetectorRef = inject(ChangeDetectorRef);


  ionViewWillEnter () {
    this.scanlist = [];
    this.loadscan();
  }


  loadscan(){
    this.userservice.scanlist().subscribe( resp => {
      this.scanlist = resp.scan;
      this.messaggi = resp.messaggi;

      this.timeline = [
        ...this.scanlist.map(scan => ({ tipo: 'scan' as const, data: scan.datascan, timestamp: Number(scan.timestamp), scan })),
        ...this.messaggi.map(messaggio => ({ tipo: 'messaggio' as const, data: messaggio.data, timestamp: Number(messaggio.timestamp), messaggio })),
      ].sort((a, b) => b.timestamp - a.timestamp);
      this.changeDetectorRef.markForCheck();
      //console.log(this.scanlist);
    });
  }

  async openMessaggio(url: string) {
      await Browser.open({ 
        url: url,
        windowName: '_system'
      });
  }
}
