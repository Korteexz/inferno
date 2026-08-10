import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AgendamentoService } from '../../core/services/agendamento-service';
import { AuthService } from '../../core/services/auth-service';
import type { TrabalhoPortfolio } from '../../models/catalogo';

@Component({
  selector: 'app-cliente-perfil-componente',
  imports: [RouterLink],
  templateUrl: './cliente-perfil-componente.html',
  styleUrl: './cliente-perfil-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientePerfilComponente {
  private readonly router = inject(Router);
  private readonly agendamentoService = inject(AgendamentoService);

  protected readonly authService = inject(AuthService);
  protected readonly agendamentos = toSignal(
    this.agendamentoService.listarMeus(),
    { initialValue: [] },
  );
  protected readonly favoritos: readonly TrabalhoPortfolio[] = [];
  protected readonly totalAgendamentos = computed(() => this.agendamentos().length);

  protected sair(): void {
    this.authService.logout();
    void this.router.navigate(['/']);
  }
}
