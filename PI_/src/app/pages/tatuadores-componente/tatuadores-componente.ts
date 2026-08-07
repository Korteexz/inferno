import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { CatalogoService } from '../../core/services/catalogo-service';
import { ArtistCardComponent } from '../../shared/artist-card-component/artist-card-component';
import { HeaderComponent } from '../../shared/header-component/header-component';
import type { ArtistaCatalogo } from '../../models/catalogo';

@Component({
  selector: 'app-tatuadores-componente',
  imports: [HeaderComponent, ArtistCardComponent],
  templateUrl: './tatuadores-componente.html',
  styleUrl: './tatuadores-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TatuadoresComponente {
  private readonly catalogoService = inject(CatalogoService);

  protected readonly artistas = signal<readonly ArtistaCatalogo[]>([]);
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');

  constructor() {
    this.catalogoService.listarArtistas().subscribe({
      next: (artistas) => {
        this.artistas.set(artistas);
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível carregar os tatuadores.');
        this.carregando.set(false);
      },
    });
  }
}
