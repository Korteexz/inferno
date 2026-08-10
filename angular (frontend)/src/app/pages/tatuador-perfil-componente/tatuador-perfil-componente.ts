import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, forkJoin, map, switchMap } from 'rxjs';

import { CatalogoService } from '../../core/services/catalogo-service';
import {
  rotuloEstiloPortfolio,
  type ArtistaCatalogo,
  type TrabalhoPortfolio,
} from '../../models/catalogo';
import { ImagemApiPipe } from '../../shared/imagem-api-pipe/imagem-api-pipe';

@Component({
  selector: 'app-tatuador-perfil-componente',
  imports: [RouterLink, ImagemApiPipe],
  templateUrl: './tatuador-perfil-componente.html',
  styleUrl: './tatuador-perfil-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TatuadorPerfilComponente {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogoService = inject(CatalogoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly artista = signal<ArtistaCatalogo | null>(null);
  protected readonly trabalhos = signal<readonly TrabalhoPortfolio[]>([]);
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly rotuloEstilo = rotuloEstiloPortfolio;

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        switchMap((id) => {
          this.artista.set(null);
          this.trabalhos.set([]);
          this.mensagemErro.set('');
          this.carregando.set(true);

          if (!Number.isSafeInteger(id) || id <= 0) {
            this.mensagemErro.set('Tatuador não encontrado.');
            this.carregando.set(false);
            return EMPTY;
          }

          return forkJoin({
            artista: this.catalogoService.buscarArtistaPorId(id),
            trabalhos: this.catalogoService.listarTrabalhosDoArtista(id),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ artista, trabalhos }) => {
          this.artista.set(artista);
          this.trabalhos.set(trabalhos);
          this.carregando.set(false);
        },
        error: () => {
          this.mensagemErro.set('Não foi possível carregar o perfil do tatuador.');
          this.carregando.set(false);
        },
      });
  }
}
