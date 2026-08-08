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

export type EstiloPortfolio =
  | 'BLACKWORK'
  | 'JAPONESA'
  | 'FINELINE'
  | 'OLD_SCHOOL'
  | 'ALTERNATIVO'
  | 'TRIBAL';

export const ESTILOS_PORTFOLIO: readonly {
  readonly valor: EstiloPortfolio;
  readonly rotulo: string;
}[] = [
  { valor: 'BLACKWORK', rotulo: 'Blackwork' },
  { valor: 'JAPONESA', rotulo: 'Japonesa' },
  { valor: 'FINELINE', rotulo: 'Fineline' },
  { valor: 'OLD_SCHOOL', rotulo: 'Old School' },
  { valor: 'ALTERNATIVO', rotulo: 'Alternativo' },
  { valor: 'TRIBAL', rotulo: 'Tribal' },
];

export function rotuloEstiloPortfolio(estilo: EstiloPortfolio | null | undefined): string {
  return (
    ESTILOS_PORTFOLIO.find((opcao) => opcao.valor === estilo)?.rotulo ??
    'Estilo não informado'
  );
}

export interface TrabalhoPortfolio {
  id: number;
  tatuadorId: number;
  titulo: string;
  artista: string;
  estilo: EstiloPortfolio | null;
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
  orcamento?: number | null;
  decididoPor?: OrigemDecisaoAgendamento | null;
  possuiImagemReferencia?: boolean;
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
