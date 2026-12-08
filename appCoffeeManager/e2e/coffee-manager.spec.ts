import type { Locator, Page} from '@playwright/test';
import { expect, test } from '@playwright/test';

/**
 * Prueba de integración completa: interfaz Ionic + API Laravel + MySQL.
 * Recorre los módulos registrando, editando y eliminando datos reales.
 */
test.describe.configure({ mode: 'serial' });

const ID = Date.now().toString().slice(-7);
const CLIENTE = `Cliente E2E ${ID}`;
const TELEFONO = `55${ID}9`.slice(0, 10);
const PRODUCTO = `Café Prueba E2E ${ID}`;
const AVISO = `Aviso E2E ${ID}`;
const CAPTURAS = process.env['CAPTURAS'] ?? 'test-results/capturas';

let page: Page;

/** Página de Ionic activa (las anteriores quedan ocultas en el DOM). */
async function activa(): Promise<Locator> {
  const loc = page.locator('ion-router-outlet > .ion-page:not(.ion-page-hidden)');
  await expect(loc).toHaveCount(1);
  return loc;
}

async function llenar(contenedor: Locator, control: string, valor: string): Promise<void> {
  const input = contenedor.locator(`[formcontrolname="${control}"] input, [formcontrolname="${control}"] textarea`).first();
  await input.fill(valor);
}

async function toast(texto: string | RegExp): Promise<void> {
  await expect(page.locator('ion-toast .toast-message').filter({ hasText: texto }).first()).toBeVisible();
}

async function botonAlerta(texto: string): Promise<void> {
  await page.locator('ion-alert button', { hasText: texto }).click();
}

async function ir(ruta: string): Promise<Locator> {
  const href = '/' + ruta.toLowerCase();
  await page.locator(`ion-menu ion-item[href="${href}"]`).click();
  return activa();
}

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ viewport: { width: 1366, height: 900 }, locale: 'es-MX' });
});

test.afterAll(async () => {
  await page.close();
});

test('1. Inicio de sesión y validación de credenciales', async () => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  const p = await activa();
  await llenar(p, 'password', 'incorrecta');
  await p.locator('ion-button[type="submit"]').click();
  await expect(p.locator('.error-login')).toContainText('credenciales');

  await llenar(p, 'password', 'password');
  await p.locator('ion-button[type="submit"]').click();
  await expect(page).toHaveURL(/\/inicio$/);
  await toast(/Bienvenido/);
});

test('2. Dashboard con datos reales de la API', async () => {
  const p = await activa();
  await expect(p.locator('.hero h1')).toContainText('Encargado Coffee');
  await expect(p.locator('.indicador').first()).toBeVisible();
  await expect(p.locator('.indicador', { hasText: 'Productos registrados' }).locator('.ind-valor')).toHaveText(/\d+/);
  await expect(p.locator('.indicador', { hasText: 'Pedidos completados' })).toBeVisible();
  await expect(p.locator('.linea-tiempo li').first()).toBeVisible();
  await page.screenshot({ path: `${CAPTURAS}/01-dashboard.png`, fullPage: true });
});

test('3. Clientes: validaciones, registro y duplicados', async () => {
  let p = await ir('Clientes');
  await expect(p.locator('ion-item.item-tarjeta').first()).toBeVisible();
  await expect(p.locator('.resumen-paginacion')).toContainText('Mostrando 15 de');
  await page.screenshot({ path: `${CAPTURAS}/02-clientes.png` });

  await p.locator('ion-fab-button').click();
  p = await activa();
  await expect(page).toHaveURL(/\/clientes\/nuevo$/);
  // Validación del lado del cliente
  await p.locator('ion-button[type="submit"]').click();
  await expect(p.locator('ion-input[formcontrolname="nombre"]')).toHaveClass(/ion-invalid/);
  await expect(p.locator('ion-input[formcontrolname="nombre"] .error-text')).toContainText('obligatorio');

  await llenar(p, 'nombre', CLIENTE);
  await llenar(p, 'telefono', TELEFONO);
  await llenar(p, 'email', `e2e${ID}@correo.com`);
  await llenar(p, 'direccion', 'Calle de Pruebas 123');
  await p.locator('ion-button[type="submit"]').click();
  await toast('Cliente registrado correctamente');
  p = await activa();
  await expect(p.locator('.perfil h1')).toHaveText(CLIENTE);

  // Duplicado (validación del servidor 422)
  p = await ir('Clientes');
  await p.locator('ion-fab-button').click();
  p = await activa();
  await llenar(p, 'nombre', 'Duplicado E2E');
  await llenar(p, 'telefono', TELEFONO);
  await p.locator('ion-button[type="submit"]').click();
  await toast(/Ya existe un cliente registrado con este teléfono/);
  await expect(p.locator('ion-input[formcontrolname="telefono"] .error-text')).toContainText('Ya existe');
});

test('4. Productos: registro, búsqueda e inventario', async () => {
  let p = await ir('Productos');
  await expect(p.locator('a.producto').first()).toBeVisible();
  await page.screenshot({ path: `${CAPTURAS}/03-productos.png` });

  await p.locator('ion-fab-button').click();
  p = await activa();
  await llenar(p, 'nombre', PRODUCTO);
  await p.locator('ion-select[formcontrolname="categoria_id"]').click();
  await page.locator('ion-popover ion-item', { hasText: 'Cafés' }).click();
  await llenar(p, 'descripcion', 'Producto creado por la prueba de integración');
  await llenar(p, 'precio', '0');
  await llenar(p, 'existencias', '5');
  await llenar(p, 'stock_minimo', '2');
  await p.locator('ion-button[type="submit"]').click();
  await expect(p.locator('ion-input[formcontrolname="precio"] .error-text')).toContainText('mayor a cero');
  await llenar(p, 'precio', '50');
  await p.locator('ion-button[type="submit"]').click();
  await toast('Producto registrado correctamente');

  p = await activa();
  await expect(p.locator('h1')).toHaveText(PRODUCTO);
  await expect(p.locator('.stock strong').first()).toHaveText('5');

  // Entrada de inventario (+5)
  await p.locator('ion-button', { hasText: 'Entrada' }).click();
  await page.locator('ion-alert input[placeholder="Cantidad"]').fill('5');
  await page.locator('ion-alert input[placeholder="Motivo (opcional)"]').fill('Compra a proveedor');
  await botonAlerta('Registrar entrada');
  await toast('Existencias actualizadas correctamente');
  await expect(p.locator('.stock strong').first()).toHaveText('10');

  // Búsqueda
  p = await ir('Productos');
  await p.locator('ion-searchbar input').fill(`E2E ${ID}`);
  await expect(p.locator('a.producto')).toHaveCount(1);
  await expect(p.locator('a.producto h3')).toHaveText(PRODUCTO);
});

async function crearPedido(cantidad: number, confirmar: boolean): Promise<string> {
  let p = await ir('Pedidos');
  await p.locator('ion-fab-button').click();
  p = await activa();
  await expect(page).toHaveURL(/\/pedidos\/nuevo$/);

  // Cliente
  await p.locator('button.selector-vacio', { hasText: 'Seleccionar cliente' }).click();
  const modalC = page.locator('ion-modal');
  await modalC.locator('ion-searchbar input').fill(CLIENTE);
  await modalC.locator('ion-item', { hasText: CLIENTE }).click();
  await expect(p.locator('.cliente-elegido strong')).toHaveText(CLIENTE);

  // Productos
  await p.locator('ion-button', { hasText: 'Agregar' }).click();
  const modalP = page.locator('ion-modal');
  await modalP.locator('ion-searchbar input').fill(PRODUCTO);
  const item = modalP.locator('ion-item', { hasText: PRODUCTO });
  for (let i = 0; i < cantidad; i++) await item.click();
  await expect(item.locator('.contador')).toHaveText(String(cantidad));
  await modalP.locator('ion-button', { hasText: 'Listo' }).click();
  await expect(page.locator('ion-modal')).toHaveCount(0);

  await expect(p.locator('.linea')).toHaveCount(1);
  await expect(p.locator('.resumen-total strong')).toContainText(`${50 * cantidad}.00`);
  await llenar(p, 'observaciones', 'Pedido de prueba E2E');

  if (confirmar) {
    await p.locator('aside ion-button', { hasText: 'Registrar y confirmar' }).click();
    await botonAlerta('Confirmar');
    await toast('Pedido registrado y confirmado; inventario actualizado');
  } else {
    await p.locator('aside ion-button', { hasText: 'Guardar como pendiente' }).click();
    await toast('Pedido registrado correctamente');
  }
  await expect(page).toHaveURL(/\/pedidos\/\d+$/);
  return page.url().split('/').pop()!;
}

async function existenciasDe(nombre: string): Promise<string> {
  let p = await ir('Productos');
  await p.locator('ion-searchbar input').fill(nombre);
  await p.locator('a.producto', { hasText: nombre }).click();
  p = await activa();
  return (await p.locator('.stock strong').first().textContent())!.trim();
}

test('5. Pedidos: registrar, confirmar (descuenta inventario), listo y entrega', async () => {
  await crearPedido(3, true);
  let p = await activa();
  await expect(p.locator('.encabezado app-estado-badge')).toContainText('En preparación');
  await expect(p.locator('.tabla tbody tr')).toHaveCount(1);
  await expect(p.locator('.tabla tfoot .total')).toContainText('150.00');
  await page.screenshot({ path: `${CAPTURAS}/04-pedido-detalle.png`, fullPage: true });

  // Marcar listo
  await p.locator('ion-button', { hasText: 'Marcar como listo' }).click();
  await botonAlerta('Marcar listo');
  await toast('Pedido listo para entregar');
  await expect(p.locator('.encabezado app-estado-badge')).toContainText('Listo para entregar');

  // Registrar entrega (módulo 6)
  await p.locator('ion-button', { hasText: 'Registrar entrega' }).click();
  p = await activa();
  await expect(page).toHaveURL(/\/entrega$/);
  await p.locator('div.verificar ion-checkbox').first().click();
  await expect(p.locator('.contador')).toHaveText('1/1');
  await llenar(p, 'recibido_por', 'Recepción E2E');
  await llenar(p, 'observaciones_entrega', 'Entregado en mostrador');
  await page.screenshot({ path: `${CAPTURAS}/05-entrega.png` });
  await p.locator('ion-button[type="submit"]').click();
  await toast('Entrega registrada correctamente');
  p = await activa();
  await expect(p.locator('.encabezado app-estado-badge')).toContainText('Entregado');
  await expect(p.locator('.info-entrega')).toContainText('Recepción E2E');
  await expect(p.locator('ion-button', { hasText: 'Cancelar pedido' })).toHaveCount(0);

  // Inventario: 10 - 3 = 7
  expect(await existenciasDe(PRODUCTO)).toBe('7');
});

test('6. Pedidos: pendiente no descuenta, edición y cancelación devuelve inventario', async () => {
  await crearPedido(2, false);
  let p = await activa();
  await expect(p.locator('.encabezado app-estado-badge')).toContainText('Pendiente');
  const urlPedido = page.url();

  // Editar pedido pendiente: cantidad 2 -> 4
  await p.locator('.acciones ion-button', { hasText: 'Editar pedido' }).click();
  p = await activa();
  await expect(p.locator('.linea')).toHaveCount(1);
  await p.locator('.linea-cantidad button[aria-label="Aumentar"]').click();
  await p.locator('.linea-cantidad button[aria-label="Aumentar"]').click();
  await expect(p.locator('.resumen-total strong')).toContainText('200.00');
  await p.locator('aside ion-button', { hasText: 'Guardar cambios' }).click();
  await toast('Pedido actualizado correctamente');
  p = await activa();
  await expect(p.locator('.tabla tfoot .total')).toContainText('200.00');

  // Confirmar desde el detalle (descuenta 4) y luego cancelar (devuelve 4)
  await p.locator('ion-button', { hasText: 'Confirmar y preparar' }).click();
  await botonAlerta('Confirmar');
  await toast('Pedido confirmado; inventario descontado');
  expect(await existenciasDe(PRODUCTO)).toBe('3');

  await page.goto(urlPedido);
  p = await activa();
  await p.locator('ion-button', { hasText: 'Cancelar pedido' }).click();
  await page.locator('ion-alert textarea').fill('Cliente se retiró');
  await botonAlerta('Cancelar pedido');
  await toast('Pedido cancelado; existencias devueltas al inventario');
  await expect(p.locator('.encabezado app-estado-badge')).toContainText('Cancelado');
  await expect(p.locator('.info-cancelado')).toContainText('Cliente se retiró');
  await expect(p.locator('ion-button', { hasText: 'Registrar entrega' })).toHaveCount(0);
  expect(await existenciasDe(PRODUCTO)).toBe('7');
});

test('7. Regla: no se pueden agregar más productos que las existencias', async () => {
  let p = await ir('Pedidos');
  await p.locator('ion-fab-button').click();
  p = await activa();
  await p.locator('ion-button', { hasText: 'Agregar' }).click();
  const modalP = page.locator('ion-modal');
  await modalP.locator('ion-searchbar input').fill(PRODUCTO);
  const item = modalP.locator('ion-item', { hasText: PRODUCTO });
  for (let i = 0; i < 8; i++) await item.click();
  await toast(/No hay más existencias/);
  await expect(item.locator('.contador')).toHaveText('7');
  await modalP.locator('ion-button', { hasText: 'Listo' }).click();
  // Sin cliente: validación
  await p.locator('aside ion-button', { hasText: 'Guardar como pendiente' }).click();
  await toast('Selecciona el cliente del pedido.');
  await p.locator('.linea .quitar').click();
  await expect(p.locator('.linea')).toHaveCount(0);
});

test('8. Integridad: no eliminar clientes con pedidos; baja lógica de productos', async () => {
  let p = await ir('Clientes');
  await p.locator('ion-searchbar input').fill(CLIENTE);
  await p.locator('ion-item', { hasText: CLIENTE }).click();
  p = await activa();
  await p.locator('ion-toolbar ion-button[title="Eliminar"]').click();
  await botonAlerta('Eliminar');
  await toast(/tiene pedidos registrados/);

  await existenciasDe(PRODUCTO);
  p = await activa();
  await p.locator('ion-toolbar ion-button[title="Eliminar"]').click();
  await botonAlerta('Eliminar');
  await toast(/conservando el historial/);
  await expect(page).toHaveURL(/\/productos$/);
});

test('9. Avisos: registrar, editar, ordenar y eliminar', async () => {
  let p = await ir('Avisos');
  await expect(p.locator('article.aviso').first()).toBeVisible();
  await p.locator('ion-fab-button').click();
  p = await activa();
  await p.locator('ion-segment-button[value="promocion"]').click();
  await llenar(p, 'titulo', AVISO);
  await llenar(p, 'descripcion', 'Promoción registrada desde la prueba E2E.');
  await p.locator('ion-button[type="submit"]').click();
  await toast('Aviso registrado correctamente');

  p = await activa();
  const tarjeta = p.locator('article.aviso', { hasText: AVISO });
  await expect(tarjeta).toContainText('Promoción');
  await page.screenshot({ path: `${CAPTURAS}/06-avisos.png` });
  await tarjeta.locator('ion-button', { hasText: 'Editar' }).click();
  p = await activa();
  await llenar(p, 'titulo', `${AVISO} editado`);
  await p.locator('ion-button[type="submit"]').click();
  await toast('Aviso actualizado correctamente');

  p = await activa();
  const editada = p.locator('article.aviso', { hasText: `${AVISO} editado` });
  await editada.locator('ion-button', { hasText: 'Eliminar' }).click();
  await botonAlerta('Eliminar');
  await toast('Aviso eliminado correctamente');
  await expect(p.locator('article.aviso', { hasText: AVISO })).toHaveCount(0);
});

test('10. Entregas, modo oscuro y cierre de sesión', async () => {
  const p = await ir('Entregas');
  await expect(p.locator('article.entrega').first()).toBeVisible();
  await page.screenshot({ path: `${CAPTURAS}/07-entregas.png` });

  await page.locator('ion-menu ion-toggle').click();
  await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  await ir('Inicio');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${CAPTURAS}/08-dashboard-oscuro.png`, fullPage: true });
  await page.locator('ion-menu ion-toggle').click();
  await expect(page.locator('html')).not.toHaveClass(/ion-palette-dark/);

  await page.locator('ion-menu button.salir').click();
  await botonAlerta('Salir');
  await expect(page).toHaveURL(/\/login$/);
});

test('11. Vista móvil', async ({ browser }) => {
  const movil = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX' });
  await movil.goto('/login');
  await movil.locator('[formcontrolname="password"] input').fill('password');
  await movil.locator('ion-button[type="submit"]').click();
  await expect(movil).toHaveURL(/\/inicio$/);
  await expect(movil.locator('.indicador').first()).toBeVisible();
  await movil.waitForTimeout(500);
  await movil.screenshot({ path: `${CAPTURAS}/09-movil-dashboard.png` });
  await movil.locator('ion-menu-button').first().click();
  await expect(movil.locator('ion-menu .menu-marca')).toBeVisible();
  await movil.waitForTimeout(400);
  await movil.screenshot({ path: `${CAPTURAS}/10-movil-menu.png` });
  await movil.locator('ion-menu ion-item[href="/pedidos"]').click();
  await expect(movil).toHaveURL(/\/pedidos$/);
  await movil.locator('ion-fab-button').click();
  await expect(movil).toHaveURL(/\/pedidos\/nuevo$/);
  await movil.waitForTimeout(500);
  await movil.screenshot({ path: `${CAPTURAS}/11-movil-nuevo-pedido.png` });
  await movil.close();
});
