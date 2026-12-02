import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PhaserGameComponent } from './game';
import { vi } from 'vitest';

vi.mock('phaser', () => {
  const phaserMock = {
    AUTO: 'AUTO',
    Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
    Scene: class {},
    Game: class {
      events = { once: vi.fn() };
      sound = { mute: false, volume: 1 };
      destroy(): void {}
    },
  };
  return {
    ...phaserMock,
    default: phaserMock,
  };
});

describe('PhaserGameComponent', () => {
  let component: PhaserGameComponent;
  let fixture: ComponentFixture<PhaserGameComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhaserGameComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { currentUser: () => null, logout: () => undefined },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PhaserGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
