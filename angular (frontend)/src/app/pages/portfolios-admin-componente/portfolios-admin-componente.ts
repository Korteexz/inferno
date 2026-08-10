import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CatalogoService } from '../../core/services/catalogo-service';
import type { TrabalhoPortfolio } from '../../models/catalogo';
import { ImagemApiPipe } from '../../shared/imagem-api-pipe/imagem-api-pipe';

@Component({
  selector: 'app-portfolios-admin-componente',
  imports: [RouterLink, ImagemApiPipe],
  templateUrl: './portfolios-admin-componente.html',
  styleUrl: './portfolios-admin-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfoliosAdminComponente {
  private readonly catalogoService = inject(CatalogoService);
  private readonly trabalhosState = signal<readonly TrabalhoPortfolio[]>([]);

  protected readonly trabalhos = this.trabalhosState.asReadonly();
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly idExcluindo = signal<number | null>(null);

  constructor() {
    this.catalogoService.listarTrabalhosPortfolio().subscribe({
      next: (trabalhos) => {
        this.trabalhosState.set(trabalhos);
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível carregar o portfólio. Tente novamente.');
        this.carregando.set(false);
      },
    });
  }

  protected excluir(trabalho: TrabalhoPortfolio): void {
    if (!window.confirm('Você deseja excluir este trabalho?')) return;

    this.idExcluindo.set(trabalho.id);
    this.mensagemErro.set('');
    this.catalogoService.deletarTrabalhoComoAdmin(trabalho.id).subscribe({
      next: () => {
        this.trabalhosState.update((trabalhos) =>
          trabalhos.filter((item) => item.id !== trabalho.id),
        );
        this.idExcluindo.set(null);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível excluir o trabalho. Tente novamente.');
        this.idExcluindo.set(null);
      },
    });
  }
}
