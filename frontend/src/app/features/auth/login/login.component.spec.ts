import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginComponent } from './login.component';
import { vi } from 'vitest';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authService: { hasSession: boolean; login: ReturnType<typeof vi.fn>; register: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authService = {
      hasSession: false,
      login: vi.fn(),
      register: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows a registration popup when login credentials are rejected', () => {
    authService.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    component.form.controls.email.setValue('new@example.com');
    component.form.controls.password.setValue('password123');

    component.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('regístrate primero');

    fixture.nativeElement.querySelector('.register-popup-actions .submit-button').click();
    fixture.detectChanges();

    expect(component.mode).toBe('register');
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('keeps connection failures inline instead of suggesting registration', () => {
    authService.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );
    component.form.controls.email.setValue('user@example.com');
    component.form.controls.password.setValue('password123');

    component.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('servidor');
  });
});
