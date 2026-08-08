import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AgendamentoService } from '../../core/services/agendamento-service';
import type { AgendamentoResumo, StatusAgendamento } from '../../models/catalogo';

@Component({
  selector: 'app-agendamentos-admin-componente',
  imports: [],
  templateUrl: './agendamentos-admin-componente.html',
  styleUrl: './agendamentos-admin-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendamentosAdminComponente {
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly agendamentosState = signal<readonly AgendamentoResumo[]>([]);
  private readonly idsAtualizandoState = signal<readonly number[]>([]);
  private readonly mensagemErroState = signal<string | null>(null);

  protected readonly agendamentos = this.agendamentosState.asReadonly();
  protected readonly idsAtualizando = this.idsAtualizandoState.asReadonly();
  protected readonly mensagemErro = this.mensagemErroState.asReadonly();
  protected readonly idReferenciaCarregando = signal<number | null>(null);
  protected readonly referenciaAberta = signal<{ readonly id: number; readonly url: string } | null>(
    null,
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.fecharReferencia());
    this.agendamentoService.listarResumos().subscribe({
      next: (agendamentos) => this.agendamentosState.set(agendamentos),
      error: () => this.agendamentosState.set([]),
    });
  }

  protected atualizarStatus(id: number, status: StatusAgendamento): void {
    if (this.idsAtualizandoState().includes(id)) {
      return;
    }

    if (!this.confirmarAlteracaoStatus(status)) {
      return;
    }

    this.mensagemErroState.set(null);
    this.idsAtualizandoState.update((ids) => [...ids, id]);

    this.agendamentoService.atualizarStatus(id, status).subscribe({
      next: (agendamentoAtualizado) => {
        this.agendamentosState.update((agendamentos) =>
          agendamentos.map((agendamento) =>
            agendamento.id === id
              ? agendamentoAtualizado
              : agendamento,
          ),
        );
        this.finalizarAtualizacao(id);
      },
      error: () => {
        this.mensagemErroState.set(
          'Não foi possível atualizar o status do agendamento. Tente novamente.',
        );
        this.finalizarAtualizacao(id);
      },
    });
  }

  protected verReferencia(id: number): void {
    if (this.idReferenciaCarregando() !== null) return;

    this.idReferenciaCarregando.set(id);
    this.mensagemErroState.set(null);
    this.agendamentoService
      .buscarImagemReferencia(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (imagem) => {
        this.fecharReferencia();
        this.referenciaAberta.set({ id, url: URL.createObjectURL(imagem) });
        this.idReferenciaCarregando.set(null);
      },
      error: () => {
        this.mensagemErroState.set('Não foi possível carregar a imagem de referência.');
        this.idReferenciaCarregando.set(null);
      },
      });
  }

  protected fecharReferencia(): void {
    const referencia = this.referenciaAberta();
    if (referencia) URL.revokeObjectURL(referencia.url);
    this.referenciaAberta.set(null);
  }

  protected salvarOrcamento(id: number, valorInformado: string): void {
    if (this.idsAtualizandoState().includes(id)) {
      return;
    }

    const orcamento = Number(valorInformado);
    if (!this.orcamentoValido(orcamento)) {
      this.mensagemErroState.set(
        'Informe um orçamento maior que zero, com no máximo 2 casas decimais.',
      );
      return;
    }

    this.mensagemErroState.set(null);
    this.idsAtualizandoState.update((ids) => [...ids, id]);
    this.agendamentoService.atualizarOrcamento(id, orcamento).subscribe({
      next: (agendamentoAtualizado) => {
        this.atualizarAgendamentoLocal(agendamentoAtualizado);
        this.finalizarAtualizacao(id);
      },
      error: () => {
        this.mensagemErroState.set(
          'Não foi possível salvar o orçamento. Verifique o valor e tente novamente.',
        );
        this.finalizarAtualizacao(id);
      },
    });
  }

  protected formatarOrcamento(orcamento: number | null | undefined): string {
    if (!this.orcamentoValido(orcamento)) {
      return 'não definido';
    }

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
      .format(orcamento)
      .replace(/\s/g, ' ');
  }

  protected estaAtualizando(id: number): boolean {
    return this.idsAtualizando().includes(id);
  }

  protected podeConfirmar(agendamento: AgendamentoResumo): boolean {
    return agendamento.status === 'Pendente' && this.orcamentoValido(agendamento.orcamento);
  }

  protected podeCancelar(agendamento: AgendamentoResumo): boolean {
    return (
      agendamento.status === 'Pendente' ||
      (agendamento.status === 'Confirmado' && agendamento.decididoPor === 'TATUADOR')
    );
  }

  private atualizarAgendamentoLocal(agendamentoAtualizado: AgendamentoResumo): void {
    this.agendamentosState.update((agendamentos) =>
      agendamentos.map((agendamento) =>
        agendamento.id === agendamentoAtualizado.id ? agendamentoAtualizado : agendamento,
      ),
    );
  }

  private orcamentoValido(orcamento: number | null | undefined): orcamento is number {
    return typeof orcamento === 'number' && Number.isFinite(orcamento) && orcamento > 0;
  }

  private confirmarAlteracaoStatus(status: StatusAgendamento): boolean {
    if (status === 'Confirmado') {
      return window.confirm('Deseja confirmar este agendamento?');
    }

    return window.confirm(
      'Deseja cancelar este agendamento?\nEsta ação é irreversível.',
    );
  }

  private finalizarAtualizacao(id: number): void {
    this.idsAtualizandoState.update((ids) =>
      ids.filter((itemId) => itemId !== id),
    );
  }
}
