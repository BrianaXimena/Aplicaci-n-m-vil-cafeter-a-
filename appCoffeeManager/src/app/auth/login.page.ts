import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner } from '@ionic/angular';

import { environment } from '../../environments/environment';
import type { ApiError } from '../core/models';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { UiService } from '../core/services/ui.service';
import { errorDe } from '../core/utils/formularios';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [ReactiveFormsModule, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon, IonSpinner],
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);
  readonly tema = inject(ThemeService);

  readonly nombre = environment.nombreCafeteria;
  readonly enviando = signal(false);
  readonly mensajeError = signal('');
  readonly errorDe = errorDe;

  readonly form = this.fb.nonNullable.group({
    email: ['admin@coffeemanager.com', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(4)]],
  });

  ingresar(): void {
    this.mensajeError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.ui.exito(`${r.message}, ${r.data.usuario.nombre}`);
        this.router.navigateByUrl('/inicio', { replaceUrl: true });
      },
      error: (e: ApiError) => {
        this.enviando.set(false);
        this.mensajeError.set(e.message);
      },
    });
  }
}
