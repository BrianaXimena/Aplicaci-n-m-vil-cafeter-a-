// Configuración para Android (npm run build:android).
// 10.0.2.2 es la dirección de la PC vista desde el emulador de Android Studio.
// En un teléfono físico, reemplázala por la IP local de tu PC (p. ej. http://192.168.1.50:8000/api)
// e inicia Laravel con: php artisan serve --host=0.0.0.0 --port=8000
export const environment = {
  production: true,
  apiUrl: 'http://10.0.2.2:8000/api',
  nombreCafeteria: 'Coffee Manager',
};
