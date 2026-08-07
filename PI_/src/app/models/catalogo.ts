export interface ArtistaCatalogo {
  id: number;
  nome: string;
  estilo: string | null;
  biografia: string | null;
  fotoUrl: string | null;
  totalTrabalhos: number;
  totalClientes: number;
  totalAgendamentos: number;
}

export interface TrabalhoPortfolio {
  id: number;
  tatuadorId: number;
  titulo: string;
  artista: string;
  estilo: string | null;
  imagemUrl: string;
  descricao: string;
  dataPublicacao: string;
}

export interface FlashTattoo {
  id: number;
  titulo: string;
  preco: number;
  tamanho: 'Pequeno' | 'Médio' | 'Grande';
  imagemUrl: string;
}

export type StatusAgendamento = 'Confirmado' | 'Pendente' | 'Finalizado' | 'Cancelado';
export type OrigemDecisaoAgendamento = 'ADMIN' | 'TATUADOR';

export interface AgendamentoResumo {
  id: number;
  cliente: string;
  artista: string;
  data: string;
  horario: string;
  status: StatusAgendamento;
  projeto?: string;
  decididoPor?: OrigemDecisaoAgendamento | null;
}

export interface NovoAgendamentoPayload {
  cliente: string;
  artista: string;
  data: string;
  horario: string;
  status: StatusAgendamento;
  projeto: string;
}

export interface UltimoAgendamentoResumo {
  artista: string;
  data: string;
  horario: string;
  projeto: string;
}
