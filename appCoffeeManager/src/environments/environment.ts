// Configuración de desarrollo.
// apiUrl: dirección de la API Laravel (php artisan serve).
//  - Navegador en la misma PC:      http://localhost:8000/api
//  - Emulador de Android:           http://10.0.2.2:8000/api
//  - Dispositivo físico en la red:  http://<IP-de-tu-PC>:8000/api  (inicia Laravel con --host=0.0.0.0)
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
  nombreCafeteria: 'Coffee Manager',
};
