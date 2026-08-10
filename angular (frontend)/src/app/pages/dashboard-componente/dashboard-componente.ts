import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AgendamentoService } from '../../core/services/agendamento-service';
import { AdminService, type AdminEstatisticas } from '../../core/services/admin-service';
import { AuthService } from '../../core/services/auth-service';

@Component({
  selector: 'app-dashboard-componente',
  imports: [RouterLink],
  templateUrl: './dashboard-componente.html',
  styleUrl: './dashboard-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponente {
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly adminService = inject(AdminService);

  protected readonly agendamentos = toSignal(
    this.agendamentoService.listarResumos(),
    { initialValue: [] },
  );

  private readonly estatisticasState = signal<AdminEstatisticas | null>(null);
  protected readonly carregandoEstatisticas = signal(true);
  protected readonly erroEstatisticas = signal('');
  protected readonly indicadores = computed(() => {
    const estatisticas = this.estatisticasState();
    if (!estatisticas) return [];

    return [
      {
        rotulo: 'Agendamentos',
        valor: String(estatisticas.totalAgendamentos),
        detalhe: `${estatisticas.totalConfirmados} confirmados, ${estatisticas.totalPendentes} pendentes`,
      },
      {
        rotulo: 'Clientes',
        valor: String(estatisticas.totalClientes),
        detalhe: 'clientes cadastrados',
      },
      {
        rotulo: 'Tatuadores',
        valor: String(estatisticas.totalTatuadores),
        detalhe: 'perfis ativos',
      },
      {
        rotulo: 'Confirmados',
        valor: String(estatisticas.totalConfirmados),
        detalhe: 'agendamentos confirmados',
      },
    ] as const;
  });
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  constructor() {
    this.adminService.obterEstatisticas().subscribe({
      next: (estatisticas) => {
        this.estatisticasState.set(estatisticas);
        this.carregandoEstatisticas.set(false);
      },
      error: () => {
        this.erroEstatisticas.set('Não foi possível carregar os indicadores.');
        this.carregandoEstatisticas.set(false);
      },
    });
  }

  protected sair(): void {
    this.authService.logout();
    void this.router.navigate(['/']);
  }
}
