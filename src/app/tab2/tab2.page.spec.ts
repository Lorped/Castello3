import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';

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

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Tab2Page],
      providers: [provideIonicAngular(), Oggetto, Status, User],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
