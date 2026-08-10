export interface Usuario {
  id?: number;
  nome: string;
  email: string;
  senha?: string;
  telefone?: string;
  tipoUsuario: 'CLIENTE' | 'TATUADOR' | 'ADMIN';
}

export interface UsuarioResumo {
  id: number;
  nome: string;
  email: string;
  perfil: 'CLIENTE' | 'TATUADOR' | 'ADMIN';
}
