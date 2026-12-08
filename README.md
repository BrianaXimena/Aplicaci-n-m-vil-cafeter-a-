# ☕ Coffee Manager

Aplicación móvil para administrar una cafetería: dashboard, avisos y promociones, clientes,
productos e inventario, pedidos, detalle de pedidos y entregas.

| Carpeta | Tecnología |
|---|---|
| `apiCoffeeManager/` | API REST — Laravel 13 · PHP 8.3+ · MySQL/MariaDB · Sanctum |
| `appCoffeeManager/` | App móvil — Ionic 9 · Angular 22 · TypeScript · SCSS · Capacitor 9 |

---

## 1. Requisitos

- PHP 8.3 o superior y Composer (XAMPP incluye PHP).
- Servidor MySQL. **Configuración actual:** MariaDB de XAMPP en el puerto **3307**, usuario `root` sin contraseña.
  - Si prefieres usar tu MySQL 8 (servicio `MySQL80`, puerto 3306), edita `apiCoffeeManager/.env`:
    `DB_PORT=3306` y `DB_PASSWORD=<tu contraseña>`, crea la base `coffee_manager` y ejecuta `php artisan migrate:fresh --seed`.
- Node.js 20+ y npm.

## 2. Puesta en marcha

### Backend (terminal 1)

```bash
cd apiCoffeeManager
composer install               # solo la primera vez
php artisan migrate:fresh --seed   # crea tablas y datos de prueba (borra los datos existentes)
php artisan storage:link       # solo la primera vez (imágenes de productos)
php artisan serve              # http://localhost:8000/api
```

### Frontend (terminal 2)

```bash
cd appCoffeeManager
npm install                    # solo la primera vez
npm start -- --port 8100       # http://localhost:8100   (o: ionic serve)
```

**Usuario de prueba:** `admin@coffeemanager.com` / `password`

## 3. Base de datos `coffee_manager`

| Tabla | Descripción |
|---|---|
| `categorias` | Cafés, Bebidas frías, Tés, Postres, Alimentos |
| `productos` | FK a categoría (RESTRICT), precio, existencias, stock mínimo, imagen, estado, *soft delete* |
| `clientes` | Teléfono y correo únicos (evita duplicados) |
| `avisos` | Avisos y promociones con fecha y vigencia |
| `pedidos` | FK a cliente (RESTRICT), estado, total, bandera `inventario_descontado`, datos de entrega y cancelación |
| `detalle_pedidos` | FK a pedido (CASCADE) y producto (RESTRICT), copia del nombre, cantidad, precio unitario, subtotal |
| `actividades` | Bitácora mostrada en el dashboard |
| `users`, `personal_access_tokens` | Autenticación con Laravel Sanctum |

## 4. API REST

Todas las respuestas usan el formato:

```json
{ "message": "Operación realizada correctamente", "statusCode": 200, "error": false, "data": {} }
```

Errores: `422` validación (en `data` van los campos con error), `404` registro inexistente,
`409` regla de negocio, `401` sin sesión, `500` error interno (se registra en `storage/logs`).
Los listados están paginados con 15 registros por página (`?page=`, `?per_page=` hasta 100) y devuelven
`data.items` y `data.pagination`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` · `/api/auth/logout` · GET `/api/auth/me` | Sesión con token Bearer |
| GET | `/api/dashboard` | Indicadores, bajo inventario, pedidos y actividad recientes |
| CRUD | `/api/avisos` | `?buscar=&tipo=&activo=&orden=asc\|desc` |
| CRUD | `/api/clientes` | `?buscar=&orden=nombre\|recientes` |
| CRUD | `/api/categorias` | |
| CRUD | `/api/productos` | `?buscar=&categoria_id=&nivel=disponible\|bajo\|agotado&estado=&disponibles=1` |
| PATCH | `/api/productos/{id}/existencias` | `{ operacion: entrada\|salida\|ajuste, cantidad, motivo }` |
| CRUD | `/api/pedidos` | `?estado=pendiente,listo&cliente_id=&buscar=`; POST acepta `confirmar: true` |
| GET | `/api/pedidos/{id}/detalles` | Productos, cantidades, precios y total del pedido |
| POST | `/api/pedidos/{id}/confirmar` | Descuenta inventario → *En preparación* |
| POST | `/api/pedidos/{id}/listo` | → *Listo para entregar* |
| POST | `/api/pedidos/{id}/entregar` | `{ recibido_por, observaciones_entrega }` → *Entregado* |
| POST | `/api/pedidos/{id}/cancelar` | `{ motivo }`; devuelve inventario si ya se había descontado |
| PATCH | `/api/pedidos/{id}/estado` | `{ estado }` cambio de estado genérico |

### Reglas de negocio implementadas (`app/Services/PedidoService.php`)

- No se registran pedidos sin productos ni con cantidades ≤ 0.
- No se agregan productos sin existencias suficientes, inactivos o eliminados.
- Al **confirmar** se descuenta el inventario; al **cancelar** un pedido confirmado se devuelve.
- La bandera `inventario_descontado` y el bloqueo de filas (`lockForUpdate`) impiden descontar o devolver dos veces.
- Un pedido cancelado no se puede entregar; uno entregado no se puede cancelar.
- Solo se editan pedidos *Pendientes* no confirmados.
- Un producto con pedidos históricos se da de baja lógicamente (soft delete) para conservar el historial.
- Un cliente con pedidos no se puede eliminar.
- Toda operación con varios registros se ejecuta dentro de una transacción.

## 5. Pruebas

```bash
# API (con php artisan serve activo): 63 comprobaciones de CRUD, validaciones, inventario y errores
node apiCoffeeManager/tests/api-smoke.mjs

# App (unitarias)
cd appCoffeeManager && npm run test:unit

# Integración completa interfaz + API + base de datos (usa Microsoft Edge)
cd appCoffeeManager && npx playwright test
```

> Las pruebas crean registros de prueba. Para volver a los datos iniciales: `php artisan migrate:fresh --seed`.

## 6. Android (Capacitor)

El proyecto Android ya está generado en `appCoffeeManager/android`.

```bash
cd appCoffeeManager
npm run build:android     # compila con environment.android.ts (API en http://10.0.2.2:8000) y sincroniza
npx cap open android      # abre el proyecto en Android Studio
```

- Necesitas **Android Studio** (incluye el SDK y el JDK 21). En esta PC solo se detectó Java 8, que no es suficiente para Gradle.
- Emulador: la API se alcanza en `10.0.2.2:8000` (ya configurado).
- Teléfono físico: cambia `apiUrl` en `src/environments/environment.android.ts` por la IP de tu PC e inicia
  Laravel con `php artisan serve --host=0.0.0.0 --port=8000` (permite el puerto en el firewall de Windows).
