import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import type { AgendamentoResumo } from '../../models/catalogo';
import { ClientePerfilComponente } from './cliente-perfil-componente';

const meusAgendamentosUrl = `${environment.apiBaseUrl}/api/agendamentos/meus`;

describe('ClientePerfilComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [ClientePerfilComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('deve mostrar o estado vazio quando o cliente nao possui agendamentos', () => {
    const fixture = TestBed.createComponent(ClientePerfilComponente);
    const request = httpTesting.expectOne(meusAgendamentosUrl);

    expect(request.request.method).toBe('GET');
    request.flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum agendamento encontrado.');
    expect(fixture.nativeElement.querySelectorAll('.appointment-list article')).toHaveLength(0);
  });

  it('deve mostrar um agendamento retornado pelo backend', () => {
    const fixture = TestBed.createComponent(ClientePerfilComponente);
    httpTesting.expectOne(meusAgendamentosUrl).flush([
      criarAgendamento(1, 'Pendente'),
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.querySelector('.appointment-list')?.textContent;
    expect(texto).toContain('Artista 1');
    expect(texto).toContain('30/08/2026');
    expect(texto).toContain('Pendente');
    expect(texto).not.toContain('Nenhum agendamento encontrado.');
  });

  it('deve mostrar varios agendamentos pendentes, confirmados e cancelados', () => {
    const fixture = TestBed.createComponent(ClientePerfilComponente);
    httpTesting.expectOne(meusAgendamentosUrl).flush([
      criarAgendamento(1, 'Pendente'),
      criarAgendamento(2, 'Confirmado'),
      criarAgendamento(3, 'Cancelado'),
    ]);
    fixture.detectChanges();

    const lista = fixture.nativeElement.querySelector('.appointment-list') as HTMLElement;
    expect(lista.querySelectorAll('article')).toHaveLength(3);
    expect(lista.textContent).toContain('Pendente');
    expect(lista.textContent).toContain('Confirmado');
    expect(lista.textContent).toContain('Cancelado');
  });

  it('deve buscar novamente e mostrar um novo agendamento ao recarregar o perfil', () => {
    const primeiraVisita = TestBed.createComponent(ClientePerfilComponente);
    httpTesting.expectOne(meusAgendamentosUrl).flush([criarAgendamento(1, 'Pendente')]);
    primeiraVisita.detectChanges();
    expect(primeiraVisita.nativeElement.querySelectorAll('.appointment-list article')).toHaveLength(1);
    primeiraVisita.destroy();

    const recarregamento = TestBed.createComponent(ClientePerfilComponente);
    httpTesting.expectOne(meusAgendamentosUrl).flush([
      criarAgendamento(1, 'Pendente'),
      criarAgendamento(2, 'Confirmado'),
    ]);
    recarregamento.detectChanges();

    expect(recarregamento.nativeElement.querySelectorAll('.appointment-list article')).toHaveLength(
      2,
    );
  });
});

function criarAgendamento(id: number, status: AgendamentoResumo['status']): AgendamentoResumo {
  return {
    id,
    cliente: 'Cliente A',
    artista: `Artista ${id}`,
    data: '30/08/2026',
    horario: '14:00',
    status,
    projeto: 'Projeto Teste',
  };
}
