import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { AdminEstatisticas, AdminService } from './admin-service';

const estatisticasUrl = `${environment.apiBaseUrl}/api/admins/estatisticas`;

describe('AdminService', () => {
  let service: AdminService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AdminService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve obter as métricas do Admin pelo backend', () => {
    let estatisticas: AdminEstatisticas | undefined;
    service.obterEstatisticas().subscribe((resultado) => (estatisticas = resultado));

    const request = httpTesting.expectOne(estatisticasUrl);
    expect(request.request.method).toBe('GET');
    request.flush({
      totalClientes: 7,
      totalTatuadores: 3,
      totalAgendamentos: 12,
      totalPendentes: 4,
      totalConfirmados: 6,
    });

    expect(estatisticas?.totalClientes).toBe(7);
    expect(estatisticas?.totalTatuadores).toBe(3);
    expect(estatisticas?.totalAgendamentos).toBe(12);
  });
});
