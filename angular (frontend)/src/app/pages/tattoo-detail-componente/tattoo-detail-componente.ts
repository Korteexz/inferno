import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, forkJoin, map, of, switchMap } from 'rxjs';

import { CatalogoService } from '../../core/services/catalogo-service';
import {
  rotuloEstiloPortfolio,
  type ArtistaCatalogo,
  type TrabalhoPortfolio,
} from '../../models/catalogo';
import { ImagemApiPipe } from '../../shared/imagem-api-pipe/imagem-api-pipe';

@Component({
  selector: 'app-tattoo-detail-componente',
  imports: [RouterLink, ImagemApiPipe],
  templateUrl: './tattoo-detail-componente.html',
  styleUrl: './tattoo-detail-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TattooDetailComponente {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogoService = inject(CatalogoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly favorito = signal(false);
  protected readonly trabalho = signal<TrabalhoPortfolio | null>(null);
  protected readonly artista = signal<ArtistaCatalogo | null>(null);
  protected readonly trabalhosDoArtista = signal<readonly TrabalhoPortfolio[]>([]);
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly rotuloEstilo = rotuloEstiloPortfolio;

  protected readonly indiceAtual = computed(() =>
    this.trabalhosDoArtista().findIndex((item) => item.id === this.trabalho()?.id),
  );
  protected readonly anterior = computed(() =>
    this.trabalhosDoArtista()[this.indiceAtual() - 1],
  );
  protected readonly proximo = computed(() =>
    this.trabalhosDoArtista()[this.indiceAtual() + 1],
  );
  protected readonly semelhantes = computed(() =>
    this.trabalhosDoArtista()
      .filter((item) => item.id !== this.trabalho()?.id)
      .slice(0, 4),
  );

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        switchMap((id) => {
          this.carregando.set(true);
          this.mensagemErro.set('');

          if (!Number.isSafeInteger(id) || id <= 0) {
            this.mensagemErro.set('Trabalho não encontrado.');
            this.carregando.set(false);
            return EMPTY;
          }

          return this.catalogoService.buscarTrabalhoPortfolioPorId(id).pipe(
            switchMap((trabalho) =>
              forkJoin({
                trabalho: of(trabalho),
                artista: this.catalogoService.buscarArtistaPorId(trabalho.tatuadorId),
                trabalhos: this.catalogoService.listarTrabalhosDoArtista(trabalho.tatuadorId),
              }),
            ),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ trabalho, artista, trabalhos }) => {
          this.trabalho.set(trabalho);
          this.artista.set(artista);
          this.trabalhosDoArtista.set(trabalhos);
          this.carregando.set(false);
        },
        error: () => {
          this.mensagemErro.set('Não foi possível carregar este trabalho.');
          this.carregando.set(false);
        },
      });
  }
}
