import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AgendamentoService } from '../../core/services/agendamento-service';
import type { AgendamentoResumo, StatusAgendamento } from '../../models/catalogo';

@Component({
  selector: 'app-agendamentos-tatuador-componente',
  imports: [RouterLink],
  templateUrl: './agendamentos-tatuador-componente.html',
  styleUrl: '../agendamentos-admin-componente/agendamentos-admin-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendamentosTatuadorComponente {
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly agendamentosState = signal<readonly AgendamentoResumo[]>([]);
  private readonly idsAtualizandoState = signal<readonly number[]>([]);

  protected readonly agendamentos = this.agendamentosState.asReadonly();
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');

  constructor() {
    this.carregar();
  }

  protected atualizarStatus(id: number, status: StatusAgendamento): void {
    if (this.idsAtualizandoState().includes(id)) return;

    this.mensagemErro.set('');
    this.idsAtualizandoState.update((ids) => [...ids, id]);

    this.agendamentoService.atualizarStatusComoTatuador(id, status).subscribe({
      next: (agendamentoAtualizado) => {
        this.agendamentosState.update((agendamentos) =>
          agendamentos.map((agendamento) =>
            agendamento.id === id ? agendamentoAtualizado : agendamento,
          ),
        );
        this.finalizarAtualizacao(id);
      },
      error: () => {
        this.mensagemErro.set(
          'Não foi possível atualizar o agendamento. Verifique o status e tente novamente.',
        );
        this.finalizarAtualizacao(id);
      },
    });
  }

  protected podeDecidir(agendamento: AgendamentoResumo): boolean {
    return agendamento.status === 'Pendente';
  }

  protected estaAtualizando(id: number): boolean {
    return this.idsAtualizandoState().includes(id);
  }

  private carregar(): void {
    this.agendamentoService.listarMeusComoTatuador().subscribe({
      next: (agendamentos) => {
        this.agendamentosState.set(agendamentos);
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível carregar seus agendamentos. Tente novamente.');
        this.carregando.set(false);
      },
    });
  }

  private finalizarAtualizacao(id: number): void {
    this.idsAtualizandoState.update((ids) => ids.filter((itemId) => itemId !== id));
  }
}
