import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly agendamentosState = signal<readonly AgendamentoResumo[]>([]);
  private readonly idsAtualizandoState = signal<readonly number[]>([]);

  protected readonly agendamentos = this.agendamentosState.asReadonly();
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly idReferenciaCarregando = signal<number | null>(null);
  protected readonly referenciaAberta = signal<{ readonly id: number; readonly url: string } | null>(
    null,
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.fecharReferencia());
    this.carregar();
  }

  protected verReferencia(id: number): void {
    if (this.idReferenciaCarregando() !== null) return;

    this.idReferenciaCarregando.set(id);
    this.mensagemErro.set('');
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
        this.mensagemErro.set('Não foi possível carregar a imagem de referência.');
        this.idReferenciaCarregando.set(null);
      },
      });
  }

  protected fecharReferencia(): void {
    const referencia = this.referenciaAberta();
    if (referencia) URL.revokeObjectURL(referencia.url);
    this.referenciaAberta.set(null);
  }

  protected atualizarStatus(id: number, status: StatusAgendamento): void {
    if (this.idsAtualizandoState().includes(id)) return;

    if (!this.confirmarAlteracaoStatus(status)) return;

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

  protected salvarOrcamento(id: number, valorInformado: string): void {
    if (this.idsAtualizandoState().includes(id)) return;

    const orcamento = Number(valorInformado);
    if (!this.orcamentoValido(orcamento)) {
      this.mensagemErro.set(
        'Informe um orçamento maior que zero, com no máximo 2 casas decimais.',
      );
      return;
    }

    this.mensagemErro.set('');
    this.idsAtualizandoState.update((ids) => [...ids, id]);
    this.agendamentoService.atualizarOrcamentoComoTatuador(id, orcamento).subscribe({
      next: (agendamentoAtualizado) => {
        this.atualizarAgendamentoLocal(agendamentoAtualizado);
        this.finalizarAtualizacao(id);
      },
      error: () => {
        this.mensagemErro.set(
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

  protected podeDecidir(agendamento: AgendamentoResumo): boolean {
    return agendamento.status === 'Pendente';
  }

  protected podeConfirmar(agendamento: AgendamentoResumo): boolean {
    return this.podeDecidir(agendamento) && this.orcamentoValido(agendamento.orcamento);
  }

  protected estaAtualizando(id: number): boolean {
    return this.idsAtualizandoState().includes(id);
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
