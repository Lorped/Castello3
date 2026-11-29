import { DestroyRef, inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { AlertController } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { filter, timer } from 'rxjs';

const INITIAL_UPDATE_CHECK_DELAY = 10 * 1000;
const UPDATE_CHECK_INTERVAL = 30 * 60 * 1000;

@Service()
export class PwaUpdateService {
  private readonly updates = inject(SwUpdate);
  private readonly alertController = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private updateInProgress = false;

  start(): void {
    if (Capacitor.isNativePlatform() || !this.updates.isEnabled) {
      return;
    }

    this.updates.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        void this.offerUpdate(event);
      });

    timer(INITIAL_UPDATE_CHECK_DELAY, UPDATE_CHECK_INTERVAL)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.checkForUpdate();
      });
  }

  private async checkForUpdate(): Promise<void> {
    try {
      await this.updates.checkForUpdate();
    } catch (error: unknown) {
      console.error('Controllo aggiornamenti PWA non riuscito', error);
    }
  }

  private async offerUpdate(event: VersionEvent): Promise<void> {
    if (this.updateInProgress) {
      return;
    }

    this.updateInProgress = true;
    const alert = await this.alertController.create({
      header: 'Aggiornamento disponibile',
      message: 'È disponibile una nuova versione della web app.',
      buttons: [
        {
          text: 'Più tardi',
          role: 'cancel',
        },
        {
          text: 'Aggiorna',
          role: 'update',
        },
      ],
    });

    await alert.present();
    const result = await alert.onDidDismiss();

    if (result.role !== 'update') {
      this.updateInProgress = false;
      return;
    }

    try {
      await this.updates.activateUpdate();
      window.location.reload();
    } catch (error: unknown) {
      console.error(
        `Attivazione dell'aggiornamento PWA non riuscita (${event.type})`,
        error,
      );
      this.updateInProgress = false;
    }
  }
}
