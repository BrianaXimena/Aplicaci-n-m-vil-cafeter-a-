// Prueba de integración de la API de Coffee Manager.
// Uso: node tests/api-smoke.mjs [http://127.0.0.1:8000/api]
const BASE = process.argv[2] ?? 'http://127.0.0.1:8000/api';
let token = '';
let ok = 0;
let fail = 0;

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

function check(nombre, cond, extra = '') {
  if (cond) { ok++; console.log(`  ✔ ${nombre}`); }
  else { fail++; console.log(`  ✘ ${nombre} ${extra}`); }
}

const formato = (j) => j && 'message' in j && 'statusCode' in j && 'error' in j && 'data' in j;
const stock = async (id) => (await api('GET', `/productos/${id}`)).json.data.existencias;

console.log('\n== Estado y autenticación');
let r = await api('GET', '/estado');
check('API en línea (200)', r.status === 200 && formato(r.json));
r = await api('GET', '/clientes');
check('Ruta protegida sin token → 401', r.status === 401 && r.json.error === true, JSON.stringify(r.json));
r = await api('POST', '/auth/login', { email: 'admin@coffeemanager.com', password: 'incorrecta' });
check('Login con contraseña incorrecta → 401', r.status === 401);
r = await api('POST', '/auth/login', { email: 'admin@coffeemanager.com', password: 'password' });
check('Login correcto devuelve token', r.status === 200 && !!r.json.data.token);
token = r.json.data.token;

console.log('\n== Dashboard');
r = await api('GET', '/dashboard');
check('Dashboard con indicadores', r.status === 200 && r.json.data.indicadores.total_productos > 0, JSON.stringify(r.json).slice(0, 300));

console.log('\n== Listados paginados');
for (const ruta of ['/clientes', '/productos', '/pedidos', '/avisos']) {
  r = await api('GET', ruta);
  check(`${ruta} paginado (15 por página)`, r.status === 200 && formato(r.json) && r.json.data.pagination.per_page === 15 && r.json.data.items.length <= 15);
}
r = await api('GET', '/clientes?page=2');
check('Página 2 de clientes', r.json.data.pagination.current_page === 2 && r.json.data.items.length > 0);
r = await api('GET', '/categorias');
check('Categorías', r.status === 200 && r.json.data.length === 5);
const categoriaId = r.json.data[0].id;
r = await api('GET', '/productos?buscar=latte');
check('Buscar productos por nombre', r.json.data.items.length >= 2);
r = await api('GET', '/productos?nivel=agotado');
check('Productos agotados', r.json.data.items.every((p) => p.existencias === 0) && r.json.data.items.length > 0);
r = await api('GET', '/productos?nivel=bajo');
check('Productos con inventario bajo', r.json.data.items.every((p) => p.nivel_inventario === 'bajo') && r.json.data.items.length > 0);

console.log('\n== Clientes CRUD y validaciones');
const tel = '55' + String(Date.now()).slice(-8);
r = await api('POST', '/clientes', { nombre: '', telefono: '123' });
check('Validación cliente → 422 con errores', r.status === 422 && r.json.data.nombre && r.json.data.telefono, JSON.stringify(r.json));
r = await api('POST', '/clientes', { nombre: 'Cliente de Prueba', telefono: tel, email: `prueba${tel}@correo.com`, direccion: 'Calle 1' });
check('Registrar cliente → 201', r.status === 201, JSON.stringify(r.json));
const clienteId = r.json.data.id;
r = await api('POST', '/clientes', { nombre: 'Duplicado', telefono: tel });
check('Cliente duplicado → 422', r.status === 422 && /teléfono/.test(r.json.message), r.json.message);
r = await api('PUT', `/clientes/${clienteId}`, { nombre: 'Cliente Editado', telefono: tel, email: null });
check('Editar cliente', r.status === 200 && r.json.data.nombre === 'Cliente Editado');
r = await api('GET', '/clientes/999999');
check('Cliente inexistente → 404', r.status === 404 && r.json.error === true, r.json.message);

console.log('\n== Productos CRUD y validaciones');
r = await api('POST', '/productos', { nombre: 'X', categoria_id: categoriaId, precio: -5, existencias: -1 });
check('Validación producto (precio/cantidad) → 422', r.status === 422 && r.json.data.precio && r.json.data.existencias);
r = await api('POST', '/productos', { nombre: `Producto prueba ${tel}`, categoria_id: categoriaId, precio: 50.5, existencias: 10, stock_minimo: 2 });
check('Registrar producto → 201', r.status === 201, JSON.stringify(r.json));
const productoId = r.json.data.id;
r = await api('PATCH', `/productos/${productoId}`, { precio: 55 });
check('Editar producto (PATCH)', r.status === 200 && r.json.data.precio === 55);
r = await api('PATCH', `/productos/${productoId}/existencias`, { operacion: 'entrada', cantidad: 5 });
check('Entrada de inventario', r.status === 200 && r.json.data.existencias === 15);
r = await api('PATCH', `/productos/${productoId}/existencias`, { operacion: 'salida', cantidad: 100 });
check('Salida mayor al stock → 422', r.status === 422);
r = await api('PATCH', `/productos/${productoId}/existencias`, { operacion: 'entrada', cantidad: 0 });
check('Cantidad cero → 422', r.status === 422);

console.log('\n== Pedidos y reglas de inventario');
r = await api('POST', '/pedidos', { cliente_id: clienteId, productos: [] });
check('Pedido sin productos → 422', r.status === 422, JSON.stringify(r.json));
r = await api('POST', '/pedidos', { cliente_id: clienteId, productos: [{ producto_id: productoId, cantidad: 0 }] });
check('Cantidad 0 en pedido → 422', r.status === 422);
r = await api('POST', '/pedidos', { cliente_id: clienteId, productos: [{ producto_id: productoId, cantidad: 999 }] });
check('Existencias insuficientes → 422', r.status === 422 && r.json.data.productos, JSON.stringify(r.json));

r = await api('POST', '/pedidos', { cliente_id: clienteId, observaciones: 'Prueba', productos: [{ producto_id: productoId, cantidad: 3 }] });
check('Registrar pedido pendiente → 201', r.status === 201 && r.json.data.estado === 'pendiente' && r.json.data.total === 165, JSON.stringify(r.json));
const pedidoId = r.json.data.id;
check('Pedido pendiente NO descuenta inventario', (await stock(productoId)) === 15);

r = await api('PUT', `/pedidos/${pedidoId}`, { cliente_id: clienteId, productos: [{ producto_id: productoId, cantidad: 4 }] });
check('Editar pedido pendiente (total recalculado)', r.status === 200 && r.json.data.total === 220);
r = await api('POST', `/pedidos/${pedidoId}/entregar`);
check('Entregar pedido no confirmado → 409', r.status === 409);
r = await api('POST', `/pedidos/${pedidoId}/confirmar`);
check('Confirmar pedido → en_preparacion', r.status === 200 && r.json.data.estado === 'en_preparacion');
check('Inventario descontado (15 → 11)', (await stock(productoId)) === 11);
r = await api('POST', `/pedidos/${pedidoId}/confirmar`);
check('Confirmar dos veces → 409 (sin doble descuento)', r.status === 409);
check('Inventario sigue en 11', (await stock(productoId)) === 11);
r = await api('PUT', `/pedidos/${pedidoId}`, { cliente_id: clienteId, productos: [{ producto_id: productoId, cantidad: 1 }] });
check('Editar pedido confirmado → 409', r.status === 409);
r = await api('GET', `/pedidos/${pedidoId}/detalles`);
check('Detalle de productos del pedido', r.status === 200 && r.json.data.detalles.length === 1 && r.json.data.total === 220);

r = await api('POST', `/pedidos/${pedidoId}/cancelar`, { motivo: 'Prueba de cancelación' });
check('Cancelar pedido confirmado', r.status === 200 && r.json.data.estado === 'cancelado');
check('Inventario devuelto (11 → 15)', (await stock(productoId)) === 15);
r = await api('POST', `/pedidos/${pedidoId}/cancelar`);
check('Cancelar dos veces → 409 (sin doble devolución)', r.status === 409);
check('Inventario sigue en 15', (await stock(productoId)) === 15);
r = await api('POST', `/pedidos/${pedidoId}/entregar`);
check('Entregar pedido cancelado → 409', r.status === 409 && /cancelado/.test(r.json.message));

r = await api('POST', '/pedidos', { cliente_id: clienteId, confirmar: true, productos: [{ producto_id: productoId, cantidad: 2 }] });
check('Registrar y confirmar en un paso', r.status === 201 && r.json.data.estado === 'en_preparacion');
const pedido2 = r.json.data.id;
check('Inventario descontado (15 → 13)', (await stock(productoId)) === 13);
r = await api('PATCH', `/pedidos/${pedido2}/estado`, { estado: 'listo' });
check('Cambiar estado a listo', r.status === 200 && r.json.data.estado === 'listo');
r = await api('PATCH', `/pedidos/${pedido2}/estado`, { estado: 'pendiente' });
check('Regresar a pendiente → 422', r.status === 422);
r = await api('POST', `/pedidos/${pedido2}/entregar`, { recibido_por: 'Juan Pérez', observaciones_entrega: 'Sin novedades' });
check('Registrar entrega', r.status === 200 && r.json.data.estado === 'entregado' && r.json.data.recibido_por === 'Juan Pérez');
r = await api('POST', `/pedidos/${pedido2}/cancelar`);
check('Cancelar entregado → 409', r.status === 409);
r = await api('DELETE', `/pedidos/${pedido2}`);
check('Eliminar pedido entregado → 409', r.status === 409);

console.log('\n== Integridad referencial');
r = await api('DELETE', `/clientes/${clienteId}`);
check('Eliminar cliente con pedidos → 409', r.status === 409);
r = await api('DELETE', `/productos/${productoId}`);
check('Eliminar producto con historial → baja lógica', r.status === 200 && /historial/.test(r.json.message));
r = await api('GET', `/productos/${productoId}`);
check('Producto dado de baja → 404', r.status === 404);
r = await api('PATCH', `/productos/${productoId}`, { precio: 10 });
check('Modificar producto inexistente → 404', r.status === 404);
r = await api('POST', '/pedidos', { cliente_id: clienteId, productos: [{ producto_id: productoId, cantidad: 1 }] });
check('Pedido con producto eliminado → 422', r.status === 422);
r = await api('GET', `/pedidos/${pedido2}`);
check('El pedido histórico conserva el producto', r.json.data.detalles[0].producto_eliminado === true && r.json.data.detalles[0].nombre_producto.startsWith('Producto prueba'));

console.log('\n== Avisos CRUD');
r = await api('POST', '/avisos', { titulo: 'Aviso de prueba', descripcion: 'Descripción del aviso', tipo: 'aviso', fecha: '2026-12-01' });
check('Registrar aviso', r.status === 201);
const avisoId = r.json.data.id;
r = await api('POST', '/avisos', { titulo: 'Mal', descripcion: 'Descripción', tipo: 'otro', fecha: '2026-12-10', vigente_hasta: '2026-12-01' });
check('Validación aviso → 422', r.status === 422 && r.json.data.tipo && r.json.data.vigente_hasta);
r = await api('PUT', `/avisos/${avisoId}`, { titulo: 'Aviso editado', descripcion: 'Nueva descripción', tipo: 'promocion', fecha: '2026-12-02' });
check('Editar aviso', r.status === 200 && r.json.data.tipo === 'promocion');
r = await api('DELETE', `/avisos/${avisoId}`);
check('Eliminar aviso', r.status === 200);

console.log('\n== Limpieza y CORS');
const nuevo = await api('POST', '/clientes', { nombre: 'Cliente Temporal', telefono: '56' + String(Date.now()).slice(-8) });
r = await api('DELETE', `/clientes/${nuevo.json.data.id}`);
check('Eliminar cliente sin pedidos', r.status === 200);
const pre = await fetch(BASE + '/clientes', { method: 'OPTIONS', headers: { Origin: 'http://localhost:8100', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
check('Preflight CORS permitido', pre.status === 204 && !!pre.headers.get('access-control-allow-origin'));
r = await api('POST', '/auth/logout');
check('Cerrar sesión', r.status === 200);

console.log(`\nResultado: ${ok} correctas, ${fail} fallidas\n`);
process.exit(fail ? 1 : 0);
