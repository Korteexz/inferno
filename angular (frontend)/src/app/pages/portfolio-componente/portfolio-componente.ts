import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../core/services/catalogo-service';
import { HeaderComponent } from '../../shared/header-component/header-component';
import { TattooCardComponent } from '../../shared/tattoo-card-component/tattoo-card-component';
import {
  rotuloEstiloPortfolio,
  type EstiloPortfolio,
  type TrabalhoPortfolio,
} from '../../models/catalogo';

@Component({
  selector: 'app-portfolio-componente',
  imports: [HeaderComponent, TattooCardComponent],
  templateUrl: './portfolio-componente.html',
  styleUrl: './portfolio-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioComponente {
  private readonly catalogoService = inject(CatalogoService);

  protected readonly trabalhos = signal<readonly TrabalhoPortfolio[]>([]);
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly estilos = computed(() => [
    { valor: 'Todos' as const, rotulo: 'Todos' },
    ...[
      ...new Set(
        this.trabalhos()
          .map((trabalho) => trabalho.estilo)
          .filter((estilo): estilo is EstiloPortfolio => estilo !== null),
      ),
    ].map((estilo) => ({ valor: estilo, rotulo: rotuloEstiloPortfolio(estilo) })),
  ]);
  protected readonly estiloAtivo = signal<EstiloPortfolio | 'Todos'>('Todos');
  protected readonly busca = signal('');

  protected readonly trabalhosFiltrados = computed(() => {
    const termo = this.busca().trim().toLocaleLowerCase('pt-BR');
    return this.trabalhos().filter((trabalho) => {
      const correspondeEstilo =
        this.estiloAtivo() === 'Todos' || trabalho.estilo === this.estiloAtivo();
      const correspondeBusca =
        !termo ||
        `${trabalho.titulo} ${trabalho.artista}`.toLocaleLowerCase('pt-BR').includes(termo);
      return correspondeEstilo && correspondeBusca;
    });
  });

  protected atualizarBusca(event: Event): void {
    this.busca.set((event.target as HTMLInputElement).value);
  }

  constructor() {
    this.catalogoService.listarTrabalhosPortfolio().subscribe({
      next: (trabalhos) => {
        this.trabalhos.set(trabalhos);
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível carregar o portfólio.');
        this.carregando.set(false);
      },
    });
  }
}
