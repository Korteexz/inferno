import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { AgendamentosTatuadorComponente } from './agendamentos-tatuador-componente';

const apiUrl = `${environment.apiBaseUrl}/api/agendamentos`;
const meusUrl = `${apiUrl}/tatuador/meus`;

describe('AgendamentosTatuadorComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgendamentosTatuadorComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve listar os agendamentos entregues pela rota autenticada do tatuador', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    const request = httpTesting.expectOne(meusUrl);
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 1,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
      },
    ]);
    fixture.detectChanges();

    const linha = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    expect(linha.textContent).toContain('Cliente A');
    expect(linha.textContent).toContain('30/08/2026');
    expect(linha.textContent).toContain('14:00');
    expect(linha.textContent).toContain('Pendente');
  });

  it('deve confirmar e atualizar status e botões após sucesso', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 2,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
      },
    ]);
    fixture.detectChanges();

    const confirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    confirmar.click();

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/2/status`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Confirmado' });
    request.flush({
      id: 2,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Confirmado',
      decididoPor: 'TATUADOR',
    });
    fixture.detectChanges();

    const linha = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    const botoes = Array.from(linha.querySelectorAll('button')) as HTMLButtonElement[];
    expect(linha.textContent).toContain('Confirmado');
    expect(botoes.every((botao) => botao.disabled)).toBe(true);
  });

  it('deve habilitar ações somente para agendamentos pendentes', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 10,
        cliente: 'Cliente Pendente',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '10:00',
        status: 'Pendente',
      },
      {
        id: 11,
        cliente: 'Cliente Confirmado pelo Admin',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '11:00',
        status: 'Confirmado',
        decididoPor: 'ADMIN',
      },
      {
        id: 12,
        cliente: 'Cliente Confirmado pelo Tatuador',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '12:00',
        status: 'Confirmado',
        decididoPor: 'TATUADOR',
      },
      {
        id: 13,
        cliente: 'Cliente Cancelado',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '13:00',
        status: 'Cancelado',
        decididoPor: 'ADMIN',
      },
    ]);
    fixture.detectChanges();

    const linhas = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];
    const botoesDaLinha = (linha: HTMLElement): HTMLButtonElement[] =>
      Array.from(linha.querySelectorAll('button')) as HTMLButtonElement[];

    expect(botoesDaLinha(linhas[0]).every((botao) => !botao.disabled)).toBe(true);
    expect(linhas.slice(1).every((linha) => botoesDaLinha(linha).every((botao) => botao.disabled)))
      .toBe(true);
  });

  it('deve cancelar um agendamento pendente', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 3,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
      },
    ]);
    fixture.detectChanges();

    const cancelar = fixture.nativeElement.querySelector(
      '.action-button--cancel',
    ) as HTMLButtonElement;
    cancelar.click();

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/3/status`);
    expect(request.request.body).toEqual({ status: 'Cancelado' });
    request.flush({
      id: 3,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Cancelado',
      decididoPor: 'TATUADOR',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Cancelado');
  });

  it('deve preservar o status quando o backend rejeitar a ação', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 4,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
      },
    ]);
    fixture.detectChanges();

    const confirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    confirmar.click();
    httpTesting.expectOne(`${apiUrl}/tatuador/4/status`).flush(
      { message: 'Transição não permitida.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Pendente');
    expect(confirmar.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Não foi possível atualizar');
  });

  it('deve mostrar estado vazio quando não houver agendamentos', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum agendamento encontrado.');
  });
});
