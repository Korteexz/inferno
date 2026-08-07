import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Usuario, UsuarioResumo } from '../../models/usuario';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {

  private readonly apiUrl = `${environment.apiBaseUrl}/api/usuarios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<UsuarioResumo[]> {
    return this.http.get<UsuarioResumo[]>(this.apiUrl);
  }

  promoverParaTatuador(id: number): Observable<UsuarioResumo> {
    return this.http.patch<UsuarioResumo>(`${this.apiUrl}/${id}/tatuador`, {});
  }

  buscarPorId(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  cadastrar(usuario: Usuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.apiUrl, usuario);
  }

  atualizar(id: number, usuario: Usuario): Observable<Usuario> {
    return this.http.put<Usuario>(
      `${this.apiUrl}/${id}`,
      usuario
    );
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
