import { Injectable, signal } from '@angular/core';

export type ModoTema = 'claro' | 'oscuro' | 'sistema';
const KEY = 'cm_tema';

/** Modo claro / oscuro mediante la clase .ion-palette-dark de Ionic. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  readonly modo = signal<ModoTema>((localStorage.getItem(KEY) as ModoTema) ?? 'sistema');
  readonly oscuro = signal(false);

  iniciar(): void {
    this.media.addEventListener('change', () => this.aplicar());
    this.aplicar();
  }

  establecer(modo: ModoTema): void {
    this.modo.set(modo);
    localStorage.setItem(KEY, modo);
    this.aplicar();
  }

  alternar(): void {
    this.establecer(this.oscuro() ? 'claro' : 'oscuro');
  }

  private aplicar(): void {
    const oscuro = this.modo() === 'oscuro' || (this.modo() === 'sistema' && this.media.matches);
    this.oscuro.set(oscuro);
    document.documentElement.classList.toggle('ion-palette-dark', oscuro);
  }
}
