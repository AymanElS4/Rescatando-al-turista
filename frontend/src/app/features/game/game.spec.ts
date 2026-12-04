import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuestService } from '../../services/quest.service';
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
  let questService: QuestService;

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

    questService = TestBed.inject(QuestService);
    fixture = TestBed.createComponent(PhaserGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders mobile controls deck only during active airport gameplay without open modals', () => {
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).toBeNull();

    questService.inAirportGameplay.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).not.toBeNull();

    questService.nearbyInteractTarget.set('bag');
    fixture.detectChanges();
    const interactBtn = fixture.nativeElement.querySelector('.mobile-interact-btn') as HTMLButtonElement;
    expect(interactBtn.textContent).toContain('Elegir');
    expect(interactBtn.disabled).toBe(false);

    questService.activeActivityModal.set('sentence_matching');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).toBeNull();
  });

  it('sets and releases virtual directions cleanly', () => {
    component.setDirection('left', true);
    expect((component as unknown as { airportScene: { virtualInput: Record<string, boolean> } }).airportScene.virtualInput['left']).toBe(true);

    component.releaseAllDirections();
    expect((component as unknown as { airportScene: { virtualInput: Record<string, boolean> } }).airportScene.virtualInput['left']).toBe(false);
  });
});
