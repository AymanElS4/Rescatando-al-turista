import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (component) => component.LoginComponent,
      ),
  },
  {
    path: 'aventura',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/game/game').then(
        (component) => component.PhaserGameComponent,
      ),
  },
  {
    path: 'configuracion',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/settings').then(
        (component) => component.SettingsComponent,
      ),
  },
  {
    path: 'nivel-2-preview',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/level-two-preview/level-two-preview.component').then(
        (component) => component.LevelTwoPreviewComponent,
      ),
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
