import { inject } from '@angular/core';
import { Service } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';

const TOKEN_URL =
  'https://www.roma-by-night.it/Castello/wsPHPapp/updateid.php';

@Service()
export class PushNotificationService {
  private readonly http = inject(HttpClient);
  private userId = 0;
  private nativeListenersRegistered = false;
  private webListenerRegistered = false;

  async register(userId: number): Promise<void> {
    this.userId = userId;

    if (Capacitor.isNativePlatform()) {
      await this.registerNative();
      return;
    }

    await this.registerWeb();
  }

  private async registerNative(): Promise<void> {
    await this.createAndroidChannel();

    if (!this.nativeListenersRegistered) {
      await PushNotifications.addListener('registration', ({ value }) => {
        void this.saveToken(value).catch((error: unknown) => {
          console.error('Impossibile salvare il token push Android', error);
        });
      });

      await PushNotifications.addListener('registrationError', (error) => {
        console.error('Registrazione push Android non riuscita', error);
      });

      this.nativeListenersRegistered = true;
    }

    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      console.warn('Permesso per le notifiche push negato dall\'utente');
      return;
    }

    await PushNotifications.register();
  }

  private async createAndroidChannel(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') {
      return;
    }

    await PushNotifications.createChannel({
      name: 'Castello Channel',
      id: 'PushPluginChannel',
      description: 'Castello Channel',
      importance: 5,
      sound: 'notturna_sound',
    });
  }

  private async registerWeb(): Promise<void> {
    if (!(await isSupported())) {
      console.warn('Le notifiche push non sono supportate da questo browser');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('Permesso per le notifiche push negato dall\'utente');
      return;
    }

    const app = getApps().length ? getApp() : initializeApp(environment.firebase);
    const messaging = getMessaging(app);
    const serviceWorkerRegistration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js',
      {
        scope: '/firebase-messaging-scope/',
      },
    );

    if (!this.webListenerRegistered) {
      onMessage(messaging, (payload) => {
        console.info('Notifica push ricevuta in foreground', payload);
      });
      this.webListenerRegistered = true;
    }

    const token = await getToken(messaging, {
      vapidKey: environment.firebase.vapidKey,
      serviceWorkerRegistration,
    });

    await this.saveToken(token);
  }

  private saveToken(token: string): Promise<unknown> {
    const params = new HttpParams()
      .set('userid', String(this.userId))
      .set('id', token);

    return firstValueFrom(this.http.get(TOKEN_URL, { params }));
  }
}
