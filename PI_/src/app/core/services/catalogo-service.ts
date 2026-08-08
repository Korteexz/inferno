import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ArtistaCatalogo,
  EstiloPortfolio,
  FlashTattoo,
  TrabalhoPortfolio,
} from '../../models/catalogo';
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

  buscarMeuPerfilDeTatuador(): Observable<ArtistaCatalogo> {
    return this.http.get<ArtistaCatalogo>(`${this.tatuadoresUrl}/me`);
  }

  atualizarMinhaFoto(foto: File): Observable<ArtistaCatalogo> {
    const formData = new FormData();
    formData.set('foto', foto);
    return this.http.put<ArtistaCatalogo>(`${this.tatuadoresUrl}/me/foto`, formData);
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

  listarMeuPortfolio(): Observable<TrabalhoPortfolio[]> {
    return this.http.get<TrabalhoPortfolio[]>(`${this.portfoliosUrl}/meus`);
  }

  criarMeuTrabalho(
    imagem: File,
    descricao: string,
    data: string,
    estilo: EstiloPortfolio,
  ): Observable<TrabalhoPortfolio> {
    const formData = new FormData();
    formData.set('imagem', imagem);
    formData.set('descricao', descricao);
    formData.set('data', data);
    formData.set('estilo', estilo);
    return this.http.post<TrabalhoPortfolio>(`${this.portfoliosUrl}/meus`, formData);
  }

  deletarMeuTrabalho(id: number): Observable<void> {
    return this.http.delete<void>(`${this.portfoliosUrl}/meus/${id}`);
  }

  deletarTrabalhoComoAdmin(id: number): Observable<void> {
    return this.http.delete<void>(`${this.portfoliosUrl}/${id}`);
  }

  buscarTrabalhoPortfolioPorId(id: number): Observable<TrabalhoPortfolio> {
    return this.http.get<TrabalhoPortfolio>(`${this.portfoliosUrl}/${id}`);
  }
}
