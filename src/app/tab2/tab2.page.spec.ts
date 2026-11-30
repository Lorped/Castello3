import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import {
  BarcodeScanner,
  GoogleBarcodeScannerModuleInstallState,
} from '@capacitor-mlkit/barcode-scanning';
import type { GoogleBarcodeScannerModuleInstallProgressEvent } from '@capacitor-mlkit/barcode-scanning';
import { provideIonicAngular } from '@ionic/angular';
import jsQR from 'jsqr';

import { Tab2Page } from './tab2.page';
import { Oggetto, Status, User } from '../global';

vi.mock('@capacitor-mlkit/barcode-scanning', () => ({
  BarcodeScanner: {
    requestPermissions: vi.fn().mockResolvedValue({ camera: 'granted' }),
    isGoogleBarcodeScannerModuleAvailable: vi
      .fn()
      .mockResolvedValue({ available: true }),
    installGoogleBarcodeScannerModule: vi.fn().mockResolvedValue(undefined),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) }),
    scan: vi.fn().mockResolvedValue({ barcodes: [] }),
  },
  GoogleBarcodeScannerModuleInstallState: {
    CANCELED: 3,
    COMPLETED: 4,
    FAILED: 5,
  },
}));

vi.mock('jsqr', () => ({ default: vi.fn() }));

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(jsQR).mockReset();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    await TestBed.configureTestingModule({
      imports: [Tab2Page],
      providers: [provideIonicAngular(), Oggetto, Status, User],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(BarcodeScanner.requestPermissions).not.toHaveBeenCalled();
  });

  it('scans a web QR code and releases the camera', async () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    vi.spyOn(video, 'play').mockResolvedValue();
    Object.defineProperties(video, {
      readyState: { configurable: true, value: 2 },
      videoWidth: { configurable: true, value: 2 },
      videoHeight: { configurable: true, value: 2 },
    });
    const image = { data: new Uint8ClampedArray(16), width: 2, height: 2 };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
      getImageData: vi.fn().mockReturnValue(image),
    } as unknown as CanvasRenderingContext2D);
    vi.mocked(jsQR).mockReturnValue({ data: 'M123' } as ReturnType<typeof jsQR>);
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(vi.fn());

    await component.openbarcode();
    expect(component.isWebScanning()).toBe(true);
    frame?.(0);

    expect(component.oggetto.id).toBe('M123');
    expect(component.status.magie).toBe(true);
    expect(component.status.generico).toBe(false);
    expect(component.isScanning()).toBe(false);
    expect(stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(BarcodeScanner.scan).not.toHaveBeenCalled();
  });

  it('limits web decoding frequency and image size without upscaling', async () => {
    const stream = { getTracks: () => [{ stop: vi.fn() }] } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    vi.spyOn(video, 'play').mockResolvedValue();
    let videoWidth = 1920;
    let videoHeight = 1080;
    Object.defineProperties(video, {
      readyState: { configurable: true, value: 2 },
      videoWidth: { configurable: true, get: () => videoWidth },
      videoHeight: { configurable: true, get: () => videoHeight },
    });
    const image = { data: new Uint8ClampedArray(16), width: 2, height: 2 };
    const drawImage = vi.fn();
    const getImageData = vi.fn().mockReturnValue(image);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      getImageData,
    } as unknown as CanvasRenderingContext2D);
    const setWidth = vi.spyOn(HTMLCanvasElement.prototype, 'width', 'set');
    const setHeight = vi.spyOn(HTMLCanvasElement.prototype, 'height', 'set');
    vi.mocked(jsQR).mockReturnValue(null);
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(vi.fn());
    const runFrame = (timestamp: number) => {
      const callback = frame;
      frame = undefined;
      expect(callback).toBeDefined();
      callback?.(timestamp);
    };

    await component.openbarcode();
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    runFrame(0);
    runFrame(50);
    runFrame(99);
    expect(jsQR).toHaveBeenCalledTimes(1);
    expect(drawImage).toHaveBeenLastCalledWith(video, 0, 0, 640, 360);
    expect(getImageData).toHaveBeenLastCalledWith(0, 0, 640, 360);
    expect(jsQR).toHaveBeenLastCalledWith(image.data, image.width, image.height);
    runFrame(100);
    expect(jsQR).toHaveBeenCalledTimes(2);
    expect(setWidth).toHaveBeenCalledTimes(1);
    expect(setHeight).toHaveBeenCalledTimes(1);

    videoWidth = 1080;
    videoHeight = 1920;
    runFrame(200);
    expect(drawImage).toHaveBeenLastCalledWith(video, 0, 0, 360, 640);
    videoWidth = 320;
    videoHeight = 240;
    runFrame(300);
    expect(drawImage).toHaveBeenLastCalledWith(video, 0, 0, 320, 240);
    expect(jsQR).toHaveBeenCalledTimes(4);
  });

  it.each([false, true])('decodes a real QR code with inverted colors: %s', async (inverted) => {
    const matrix = [
      '0000000000000000000000000',
      '0000000000000000000000000',
      '0011111110101110111111100',
      '0010000010001100100000100',
      '0010111010110100101110100',
      '0010111010110010101110100',
      '0010111010100100101110100',
      '0010000010011110100000100',
      '0011111110101010111111100',
      '0000000000000110000000000',
      '0011110010111111001110100',
      '0000101101111111100011100',
      '0010001111000100000101000',
      '0011001000010100111010000',
      '0001111011000010010101100',
      '0000000000100100100111000',
      '0011111110011110010011000',
      '0010000010011000011010100',
      '0010111010010011111100100',
      '0010111010100100111111000',
      '0010111010110010110000000',
      '0010000010100001010010000',
      '0011111110101001001001000',
      '0000000000000000000000000',
      '0000000000000000000000000',
    ];
    const size = 200;
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const black = (matrix[Math.floor(y / 8)][Math.floor(x / 8)] === '1') !== inverted;
        const offset = (y * size + x) * 4;
        pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = black ? 0 : 255;
        pixels[offset + 3] = 255;
      }
    }
    const actualJsQR = await vi.importActual<typeof import('jsqr')>('jsqr');
    vi.mocked(jsQR).mockImplementation(actualJsQR.default);
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    vi.spyOn(video, 'play').mockResolvedValue();
    Object.defineProperties(video, {
      readyState: { configurable: true, value: 2 },
      videoWidth: { configurable: true, value: size },
      videoHeight: { configurable: true, value: size },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
      getImageData: vi.fn().mockReturnValue({ data: pixels, width: size, height: size }),
    } as unknown as CanvasRenderingContext2D);
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(vi.fn());

    await component.openbarcode();
    frame?.(0);

    expect(component.oggetto.id).toBe('M123');
    expect(component.status.magie).toBe(true);
    expect(stop).toHaveBeenCalledOnce();
  });

  it('releases a camera acquired after the scan was cancelled', async () => {
    let resolveStream!: (stream: MediaStream) => void;
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: vi.fn().mockReturnValue(new Promise<MediaStream>((resolve) => {
        resolveStream = resolve;
      })) },
    });
    const scan = component.openbarcode();
    component.stopWebScan();
    resolveStream(stream);
    await scan;

    expect(stop).toHaveBeenCalledOnce();
    expect(component.isScanning()).toBe(false);
    expect(component.oggetto.id).toBe('');
  });

  it('stops scanning when leaving the tab', async () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    vi.spyOn(video, 'play').mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as CanvasRenderingContext2D,
    );
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(vi.fn());

    await component.openbarcode();
    component.ionViewWillLeave();

    expect(cancelFrame).toHaveBeenCalledWith(42);
    expect(stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(component.isWebScanning()).toBe(false);
  });

  it('reports camera failures and allows retrying', async () => {
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: vi.fn().mockRejectedValue(new Error('Permission denied')) },
    });
    const alert = vi.spyOn(component, 'presentAlert').mockResolvedValue();
    vi.spyOn(console, 'error').mockImplementation(vi.fn());

    await component.openbarcode();

    expect(component.isScanning()).toBe(false);
    expect(component.isWebScanning()).toBe(false);
    expect(alert).toHaveBeenCalledOnce();
  });

  it('keeps the native scanner and handles generic codes', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.mocked(BarcodeScanner.scan).mockResolvedValue({
      barcodes: [{ rawValue: '123' }] as Awaited<ReturnType<typeof BarcodeScanner.scan>>['barcodes'],
    });
    await component.openbarcode();

    expect(BarcodeScanner.scan).toHaveBeenCalledOnce();
    expect(component.oggetto.id).toBe('123');
    expect(component.status.generico).toBe(true);
    expect(component.status.magie).toBe(false);
  });

  it('waits for Android module installation to complete before scanning', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    let progress: ((event: GoogleBarcodeScannerModuleInstallProgressEvent) => void) | undefined;
    vi.mocked(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable).mockResolvedValueOnce({ available: false });
    vi.mocked(BarcodeScanner.addListener).mockImplementationOnce(async (_event, listener) => {
      progress = listener;
      return { remove };
    });
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();

    await vi.waitFor(() => expect(BarcodeScanner.installGoogleBarcodeScannerModule).toHaveBeenCalledOnce());
    fixture.detectChanges();
    expect(component.scannerState()).toBe('preparing');
    expect((fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement).disabled).toBe(true);
    await component.openbarcode();
    expect(BarcodeScanner.scan).not.toHaveBeenCalled();

    progress?.({ state: GoogleBarcodeScannerModuleInstallState.COMPLETED });
    fixture.detectChanges();
    expect(component.scannerState()).toBe('ready');
    expect(remove).toHaveBeenCalledOnce();
    expect((fixture.nativeElement.querySelector('ion-button') as HTMLIonButtonElement).disabled).toBe(false);
    await component.openbarcode();
    expect(BarcodeScanner.scan).toHaveBeenCalledOnce();
  });

  it.each([
    GoogleBarcodeScannerModuleInstallState.FAILED,
    GoogleBarcodeScannerModuleInstallState.CANCELED,
  ])('reports installation failure or cancellation and permits a retry', async (state) => {
    let progress: ((event: GoogleBarcodeScannerModuleInstallProgressEvent) => void) | undefined;
    const remove = vi.fn().mockResolvedValue(undefined);
    vi.mocked(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable).mockResolvedValueOnce({ available: false });
    vi.mocked(BarcodeScanner.addListener).mockImplementationOnce(async (_event, listener) => {
      progress = listener;
      return { remove };
    });
    vi.spyOn(console, 'error').mockImplementation(vi.fn());
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    const alert = vi.spyOn(component, 'presentAlert').mockResolvedValue();

    await vi.waitFor(() => expect(BarcodeScanner.installGoogleBarcodeScannerModule).toHaveBeenCalledOnce());
    progress?.({ state });
    fixture.detectChanges();
    expect(component.scannerState()).toBe('error');
    expect(remove).toHaveBeenCalledOnce();
    expect(alert).toHaveBeenCalledOnce();
    await component.openbarcode();
    expect(BarcodeScanner.scan).not.toHaveBeenCalled();

    await component.initialstuff();
    expect(component.scannerState()).toBe('ready');
    await component.openbarcode();
    expect(BarcodeScanner.scan).toHaveBeenCalledOnce();
  });

  it('accepts a module installed between the availability check and installation', async () => {
    vi.mocked(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable)
      .mockResolvedValueOnce({ available: false })
      .mockResolvedValueOnce({ available: true });
    vi.mocked(BarcodeScanner.installGoogleBarcodeScannerModule)
      .mockRejectedValueOnce(new Error('Already installed'));
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;

    await vi.waitFor(() => expect(component.scannerState()).toBe('ready'));
    await component.openbarcode();
    expect(BarcodeScanner.scan).toHaveBeenCalledOnce();
  });

  it('removes the installation listener and ignores progress when destroyed', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    let progress: ((event: GoogleBarcodeScannerModuleInstallProgressEvent) => void) | undefined;
    vi.mocked(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable).mockResolvedValueOnce({ available: false });
    vi.mocked(BarcodeScanner.addListener).mockImplementationOnce(async (_event, listener) => {
      progress = listener;
      return { remove };
    });
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    await vi.waitFor(() => expect(BarcodeScanner.installGoogleBarcodeScannerModule).toHaveBeenCalledOnce());

    fixture.destroy();
    progress?.({ state: GoogleBarcodeScannerModuleInstallState.COMPLETED });
    expect(remove).toHaveBeenCalledOnce();
    expect(component.scannerState()).toBe('preparing');
  });

  it('ignores a previous installation rejection after a retry has started', async () => {
    const listeners: ((event: GoogleBarcodeScannerModuleInstallProgressEvent) => void)[] = [];
    let rejectOldInstall: (error: Error) => void = () => {
      throw new Error('Installazione non avviata');
    };
    vi.mocked(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable)
      .mockResolvedValueOnce({ available: false })
      .mockResolvedValueOnce({ available: false });
    vi.mocked(BarcodeScanner.addListener).mockImplementation(async (_event, listener) => {
      listeners.push(listener);
      return { remove: vi.fn().mockResolvedValue(undefined) };
    });
    vi.mocked(BarcodeScanner.installGoogleBarcodeScannerModule)
      .mockImplementationOnce(() => new Promise<void>((_resolve, reject) => { rejectOldInstall = reject; }))
      .mockResolvedValueOnce(undefined);
    vi.spyOn(console, 'error').mockImplementation(vi.fn());
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    vi.spyOn(component, 'presentAlert').mockResolvedValue();

    await vi.waitFor(() => expect(listeners).toHaveLength(1));
    listeners[0]({ state: GoogleBarcodeScannerModuleInstallState.FAILED });
    await component.initialstuff();
    expect(listeners).toHaveLength(2);
    rejectOldInstall(new Error('Errore precedente'));
    await Promise.resolve();
    expect(component.scannerState()).toBe('preparing');
    listeners[1]({ state: GoogleBarcodeScannerModuleInstallState.COMPLETED });
    expect(component.scannerState()).toBe('ready');
  });

  it('keeps the iOS scanner available after permission is granted', async () => {
    fixture.destroy();
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;

    await vi.waitFor(() => expect(component.scannerState()).toBe('ready'));
    await component.openbarcode();
    expect(BarcodeScanner.scan).toHaveBeenCalledOnce();
    expect(BarcodeScanner.isGoogleBarcodeScannerModuleAvailable).not.toHaveBeenCalled();
  });
});
