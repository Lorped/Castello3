import { DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { Barcode, BarcodeScanner, GoogleBarcodeScannerModuleInstallState } from '@capacitor-mlkit/barcode-scanning';
import {
  AlertController,
  IonButton,
  IonCard,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonHeader,
  IonRow,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import jsQR from 'jsqr';
import { Oggetto, Status, User } from '../global';
import { OggettoComponent } from '../oggetto/oggetto.component';
import { MagiaComponent } from '../magia/magia.component';

const WEB_SCAN_INTERVAL_MS = 100;
const WEB_SCAN_MAX_DIMENSION = 640;

@Component({
  selector: 'app-tab2',
  templateUrl: './tab2.page.html',
  styleUrls: ['./tab2.page.scss'],
  imports: [
    IonButton,
    IonCard,
    IonCardSubtitle,
    IonCardTitle,
    IonCol,
    IonContent,
    IonHeader,
    IonRow,
    IonTitle,
    IonToolbar,
    OggettoComponent,
    MagiaComponent,
  ],
})
export class Tab2Page implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('webVideo');
  private stream?: MediaStream;
  private frame?: number;
  private scanSession = 0;
  private scannerInitialization = 0;
  private moduleListener?: PluginListenerHandle;
  private destroyed = false;

  readonly isScanning = signal(false);
  readonly isWebScanning = signal(false);
  readonly scannerState = signal<'preparing' | 'ready' | 'error'>('ready');
  public barcodes: Barcode[] = [];
  public readonly alertController = inject(AlertController);
  public readonly oggetto = inject(Oggetto);
  public readonly status = inject(Status);
  public readonly user = inject(User);

  constructor() {
    if (Capacitor.isNativePlatform()) {
      void this.initialstuff();
    }
  }

  async initialstuff(): Promise<void> {
    if (this.destroyed || this.scannerState() === 'preparing') {
      return;
    }
    const initialization = ++this.scannerInitialization;
    this.scannerState.set('preparing');
    try {
      const granted = await this.requestPermissions();
      if (this.destroyed || initialization !== this.scannerInitialization) {
        return;
      }
      if (!granted) {
        this.scannerState.set('error');
        await this.presentAlert();
        return;
      }

      if (Capacitor.getPlatform() === 'android') {
        const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
        if (this.destroyed || initialization !== this.scannerInitialization) {
          return;
        }
        if (!available) {
          const listener = await BarcodeScanner.addListener('googleBarcodeScannerModuleInstallProgress', ({ state }) => {
            if (this.destroyed || initialization !== this.scannerInitialization || this.scannerState() !== 'preparing') {
              return;
            }
            if (state === GoogleBarcodeScannerModuleInstallState.COMPLETED) {
              this.scannerState.set('ready');
              this.removeModuleListener();
            } else if (state === GoogleBarcodeScannerModuleInstallState.FAILED ||
                       state === GoogleBarcodeScannerModuleInstallState.CANCELED) {
              this.scannerState.set('error');
              this.removeModuleListener();
              console.error('Installazione del modulo scanner non riuscita', state);
              void this.presentAlert('Impossibile installare lo scanner. Verifica la connessione e riprova.');
            }
          });
          if (this.destroyed || initialization !== this.scannerInitialization || this.scannerState() !== 'preparing') {
            await listener.remove();
            return;
          }
          this.moduleListener = listener;
          try {
            await BarcodeScanner.installGoogleBarcodeScannerModule();
          } catch (error: unknown) {
            if (this.destroyed || initialization !== this.scannerInitialization || this.scannerState() !== 'preparing') {
              return;
            }
            const result = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
            if (this.destroyed || initialization !== this.scannerInitialization || this.scannerState() !== 'preparing') {
              return;
            }
            if (!result.available) {
              throw error;
            }
            this.scannerState.set('ready');
            this.removeModuleListener();
          }
          return;
        }
      }
      if (!this.destroyed && initialization === this.scannerInitialization) {
        this.scannerState.set('ready');
      }
    } catch (error) {
      if (this.destroyed || initialization !== this.scannerInitialization) {
        return;
      }
      this.removeModuleListener();
      this.scannerState.set('error');
      console.error('Errore durante l’inizializzazione dello scanner', error);
      await this.presentAlert('Impossibile inizializzare lo scanner.');
    }
  }

  private removeModuleListener(): void {
    const listener = this.moduleListener;
    this.moduleListener = undefined;
    if (listener) {
      void listener.remove().catch((error: unknown) => {
        console.error('Impossibile rimuovere il listener dello scanner', error);
      });
    }
  }

  async requestPermissions(): Promise<boolean> {
    const { camera } = await BarcodeScanner.requestPermissions();
    return camera === 'granted' || camera === 'limited';
  }

  async presentAlert(message = 'Consenti l’accesso alla fotocamera per usare lo scanner.'): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Scanner',
      message,
      buttons: ['OK'],
    });
    await alert.present();
  }

  async openbarcode(): Promise<void> {
    if (this.isScanning() || this.scannerState() !== 'ready') {
      return;
    }

    this.isScanning.set(true);
    this.barcodes = [];
    if (!Capacitor.isNativePlatform()) {
      await this.startWebScan();
      return;
    }

    try {
      const { barcodes } = await BarcodeScanner.scan();
      this.barcodes.push(...barcodes);
      const scannedId = this.barcodes[0]?.rawValue;
      if (scannedId) {
        this.applyScannedId(scannedId);
      }
    } catch (error) {
      console.error('Errore durante la scansione', error);
      await this.presentAlert('Impossibile completare la scansione.');
    } finally {
      this.isScanning.set(false);
      this.changeDetectorRef.markForCheck();
    }
  }

  private async startWebScan(): Promise<void> {
    const session = ++this.scanSession;
    this.isWebScanning.set(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('La fotocamera richiede un browser compatibile e una connessione HTTPS.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (session !== this.scanSession) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      const video = this.video()?.nativeElement;
      if (!video) {
        throw new Error('Anteprima della fotocamera non disponibile.');
      }
      video.srcObject = stream;
      await video.play();
      if (session !== this.scanSession) {
        return;
      }
      const canvas = this.document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        throw new Error('Impossibile leggere le immagini della fotocamera.');
      }

      let lastScanTime: number | undefined;
      const scanFrame = (timestamp: number) => {
        if (session !== this.scanSession) {
          return;
        }
        try {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight &&
              (lastScanTime === undefined || timestamp - lastScanTime >= WEB_SCAN_INTERVAL_MS)) {
            lastScanTime = timestamp;
            const scale = Math.min(1, WEB_SCAN_MAX_DIMENSION / Math.max(video.videoWidth, video.videoHeight));
            const width = Math.max(1, Math.round(video.videoWidth * scale));
            const height = Math.max(1, Math.round(video.videoHeight * scale));
            if (canvas.width !== width || canvas.height !== height) {
              canvas.width = width;
              canvas.height = height;
            }
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const image = context.getImageData(0, 0, canvas.width, canvas.height);
            const result = jsQR(image.data, image.width, image.height);
            if (result?.data) {
              this.stopWebScan();
              this.applyScannedId(result.data);
              return;
            }
          }
          this.frame = requestAnimationFrame(scanFrame);
        } catch (error) {
          console.error('Errore durante la scansione web', error);
          this.stopWebScan();
          void this.presentAlert('Impossibile leggere le immagini della fotocamera.');
        }
      };
      this.frame = requestAnimationFrame(scanFrame);
    } catch (error) {
      if (session !== this.scanSession) {
        return;
      }
      console.error('Errore durante l’avvio della fotocamera', error);
      this.stopWebScan();
      await this.presentAlert(
        'Impossibile accedere alla fotocamera. Verifica i permessi e usa una connessione HTTPS.',
      );
    }
  }

  stopWebScan(): void {
    ++this.scanSession;
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    const video = this.video()?.nativeElement;
    if (video) {
      video.srcObject = null;
    }
    this.isWebScanning.set(false);
    this.isScanning.set(false);
  }

  ionViewWillLeave(): void {
    if (this.isWebScanning()) {
      this.stopWebScan();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.removeModuleListener();
    this.stopWebScan();
  }

  private applyScannedId(scannedId: string): void {
    this.oggetto.id = scannedId;
    this.status.magie = scannedId.startsWith('M');
    this.status.generico = !this.status.magie;
    this.changeDetectorRef.markForCheck();
  }
}
