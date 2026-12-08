import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';

import { AppComponent } from './app.component';
import { aParams } from './core/utils/http';
import { MonedaPipe } from './shared/pipes/moneda.pipe';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideIonicAngular()],
    }).compileComponents();
  });

  it('crea la aplicación con las seis opciones del menú', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
    expect(app.opciones.map((o) => o.titulo)).toEqual(['Inicio', 'Pedidos', 'Entregas', 'Productos', 'Clientes', 'Avisos']);
    expect(app.auth.autenticado()).toBe(false);
  });
});

describe('Utilidades', () => {
  it('aParams omite filtros vacíos', () => {
    const p = aParams({ page: 2, buscar: '', estado: null, disponibles: true });
    expect(p.toString()).toBe('page=2&disponibles=1');
  });

  it('MonedaPipe formatea en pesos mexicanos', () => {
    expect(new MonedaPipe().transform(1234.5)).toContain('1,234.50');
  });
});
