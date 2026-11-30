import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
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
    scan: vi.fn().mockResolvedValue({ barcodes: [] }),
  },
}));

vi.mock('jsqr', () => ({ default: vi.fn() }));

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;

  beforeEach(async () => {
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
});
