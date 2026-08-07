import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AgendamentoService } from '../../core/services/agendamento-service';
import { AuthService } from '../../core/services/auth-service';
import type { AgendamentoResumo } from '../../models/catalogo';

@Component({
  selector: 'app-tatuador-dashboard-componente',
  imports: [RouterLink],
  templateUrl: './tatuador-dashboard-componente.html',
  styleUrl: './tatuador-dashboard-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TatuadorDashboardComponente {
  private readonly router = inject(Router);
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly agendamentosState = signal<readonly AgendamentoResumo[]>([]);

  protected readonly authService = inject(AuthService);
  protected readonly agendamentos = this.agendamentosState.asReadonly();
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly iniciais = computed(() =>
    (this.authService.usuarioAtual()?.nome ?? 'Tatuador')
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte.charAt(0))
      .join('')
      .toUpperCase(),
  );

  constructor() {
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

  protected sair(): void {
    this.authService.logout();
    void this.router.navigate(['/']);
  }
}
