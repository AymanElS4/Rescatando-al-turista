import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.formBuilder.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    confirmPassword: [''],
  });

  mode: 'login' | 'register' = 'login';
  showPassword = false;
  showRegisterPopup = false;
  isSubmitting = false;
  isCheckingSession = false;
  errorMessage = '';

  ngOnInit(): void {
    if (!this.auth.hasSession) {
      return;
    }

    this.isCheckingSession = true;
    this.auth.restoreSession().subscribe({
      next: (user) => {
        this.isCheckingSession = false;
        if (user) {
          void this.router.navigate(['/aventura']);
        }
      },
      error: () => {
        this.isCheckingSession = false;
        this.errorMessage = 'No pudimos verificar tu sesión. Inténtalo de nuevo.';
      },
    });
  }

  setMode(mode: 'login' | 'register'): void {
    this.mode = mode;
    this.showRegisterPopup = false;
    this.errorMessage = '';
    this.showPassword = false;
    this.form.reset();
    this.form.controls.nombre.setValidators(
      mode === 'register' ? [Validators.required, Validators.maxLength(100)] : [],
    );
    this.form.controls.password.setValidators([
      Validators.required,
      ...(mode === 'register' ? [Validators.minLength(8)] : []),
    ]);
    this.form.controls.confirmPassword.setValidators(
      mode === 'register' ? Validators.required : [],
    );
    this.form.controls.nombre.updateValueAndValidity();
    this.form.controls.password.updateValueAndValidity();
    this.form.controls.confirmPassword.updateValueAndValidity();
  }

  submit(): void {
    this.errorMessage = '';
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const { nombre, email, password, confirmPassword } = this.form.getRawValue();
    if (this.mode === 'register' && password !== confirmPassword) {
      this.form.controls.confirmPassword.markAsTouched();
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.isSubmitting = true;
    const request = this.mode === 'register'
      ? this.auth.register(nombre.trim(), email.trim(), password).pipe(
          switchMap(() => this.auth.login(email.trim(), password)),
        )
      : this.auth.login(email.trim(), password);

    request.subscribe({
      next: () => {
        this.isSubmitting = false;
        void this.router.navigate(['/aventura']);
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        if (this.mode === 'login' && error instanceof HttpErrorResponse && error.status === 401) {
          this.showRegisterPopup = true;
          return;
        }
        this.errorMessage = this.getErrorMessage(error);
      },
    });
  }

  closeRegisterPopup(): void {
    this.showRegisterPopup = false;
  }

  registerFromPopup(): void {
    this.setMode('register');
  }

  private getErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Comprueba que la API esté en ejecución.';
    }
    if (error.status === 401) {
      return 'El correo o la contraseña no son correctos.';
    }

    const emailError = error.error?.email;
    if (Array.isArray(emailError) && emailError.length > 0) {
      return String(emailError[0]);
    }
    return error.error?.detail ?? 'No se pudo completar la solicitud. Inténtalo de nuevo.';
  }
}
