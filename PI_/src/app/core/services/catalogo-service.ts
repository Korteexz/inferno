import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ArtistaCatalogo, FlashTattoo, TrabalhoPortfolio } from '../../models/catalogo';
import { FLASH_TATTOOS } from '../data/flash-tattoos.mock';

@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly tatuadoresUrl = `${environment.apiBaseUrl}/api/tatuadores`;
  private readonly portfoliosUrl = `${environment.apiBaseUrl}/api/portfolios`;

  listarArtistas(): Observable<ArtistaCatalogo[]> {
    return this.http.get<ArtistaCatalogo[]>(this.tatuadoresUrl);
  }

  buscarArtistaPorId(id: number): Observable<ArtistaCatalogo> {
    return this.http.get<ArtistaCatalogo>(`${this.tatuadoresUrl}/${id}`);
  }

  listarFlashTattoos(): readonly FlashTattoo[] {
    return FLASH_TATTOOS;
  }

  listarTamanhos(): readonly string[] {
    return ['Todos', 'Pequeno', 'Médio', 'Grande'];
  }

  listarTrabalhosPortfolio(): Observable<TrabalhoPortfolio[]> {
    return this.http.get<TrabalhoPortfolio[]>(this.portfoliosUrl);
  }

  listarTrabalhosDoArtista(tatuadorId: number): Observable<TrabalhoPortfolio[]> {
    const params = new HttpParams().set('tatuadorId', tatuadorId);
    return this.http.get<TrabalhoPortfolio[]>(this.portfoliosUrl, { params });
  }

  buscarTrabalhoPortfolioPorId(id: number): Observable<TrabalhoPortfolio> {
    return this.http.get<TrabalhoPortfolio>(`${this.portfoliosUrl}/${id}`);
  }
}
