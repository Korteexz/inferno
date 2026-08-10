import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { rotuloEstiloPortfolio, TrabalhoPortfolio } from '../../models/catalogo';
import { ImagemApiPipe } from '../imagem-api-pipe/imagem-api-pipe';

@Component({
  selector: 'app-tattoo-card',
  imports: [RouterLink, ImagemApiPipe],
  templateUrl: './tattoo-card-component.html',
  styleUrl: './tattoo-card-component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TattooCardComponent {
  readonly trabalho = input.required<TrabalhoPortfolio>();
  readonly mostrarEstilo = input(true);
  protected readonly rotuloEstilo = rotuloEstiloPortfolio;
}
