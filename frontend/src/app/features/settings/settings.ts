import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { GameSettingsService } from '../../core/settings/game-settings.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsComponent {
  protected readonly auth = inject(AuthService);
  protected readonly gameSettings = inject(GameSettingsService);
  private readonly router = inject(Router);

  toggleSound(): void {
    const { soundEnabled } = this.gameSettings.preferences();
    this.gameSettings.update({ soundEnabled: !soundEnabled });
  }

  updateVolume(value: string): void {
    this.gameSettings.update({ sfxVolume: Number(value) / 100 });
  }

  togglePhoneFrame(): void {
    const { phoneFrameView } = this.gameSettings.preferences();
    this.gameSettings.update({ phoneFrameView: !phoneFrameView });
  }

  restoreDefaults(): void {
    this.gameSettings.update({
      soundEnabled: false,
      sfxVolume: 0.5,
      phoneFrameView: false,
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
