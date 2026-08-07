import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export interface AdminEstatisticas {
  totalClientes: number;
  totalTatuadores: number;
  totalAgendamentos: number;
  totalPendentes: number;
  totalConfirmados: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/admins`;

  obterEstatisticas(): Observable<AdminEstatisticas> {
    return this.http.get<AdminEstatisticas>(`${this.apiUrl}/estatisticas`);
  }
}
