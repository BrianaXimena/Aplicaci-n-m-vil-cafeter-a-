export interface Usuario {
  id: number;
  nombre: string;
  email: string;
}

export interface Sesion {
  token: string;
  tipo: string;
  usuario: Usuario;
}
