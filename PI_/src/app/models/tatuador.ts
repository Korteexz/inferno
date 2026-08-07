export interface Tatuador {
  id: number;
  nome: string;
  estilo: string | null;
  biografia: string | null;
  totalTrabalhos: number;
  totalClientes: number;
  totalAgendamentos: number;
}
