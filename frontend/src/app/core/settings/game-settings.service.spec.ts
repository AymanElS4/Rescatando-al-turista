import { TestBed } from '@angular/core/testing';
import { GameSettingsService } from './game-settings.service';

const STORAGE_KEY = 'rescatando_game_settings';

describe('GameSettingsService', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.configureTestingModule({});
  });

  it('persists audio and phone preview preferences', () => {
    const service = TestBed.inject(GameSettingsService);

    service.update({ soundEnabled: true, sfxVolume: 0.8, phoneFrameView: true });

    expect(service.preferences()).toEqual({
      soundEnabled: true,
      sfxVolume: 0.8,
      phoneFrameView: true,
    });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(
      service.preferences(),
    );
  });

  it('rejects audio volume outside the supported range', () => {
    const service = TestBed.inject(GameSettingsService);

    expect(() => service.update({ sfxVolume: 1.1 })).toThrow(RangeError);
    expect(service.preferences().sfxVolume).toBe(0.5);
  });
});
