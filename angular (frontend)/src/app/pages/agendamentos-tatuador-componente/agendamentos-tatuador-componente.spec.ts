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
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:referencia-tatuador'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });
    await TestBed.configureTestingModule({
      imports: [AgendamentosTatuadorComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('deve buscar a referência somente quando o tatuador solicitar', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 15,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
        possuiImagemReferencia: true,
      },
    ]);
    fixture.detectChanges();

    expect(httpTesting.match(`${apiUrl}/15/referencia`)).toHaveLength(0);
    const botao = Array.from(
      fixture.nativeElement.querySelectorAll('.action-button'),
    ).find((item) => (item as HTMLButtonElement).textContent?.includes('Ver referência')) as
      | HTMLButtonElement
      | undefined;
    botao?.click();

    const request = httpTesting.expectOne(`${apiUrl}/15/referencia`);
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['imagem'], { type: 'image/png' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.reference-viewer img')).not.toBeNull();
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    httpTesting.verify();
  });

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
        orcamento: 500,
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
        orcamento: 500,
      },
    ]);
    fixture.detectChanges();

    const confirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    const confirmarAcao = vi.spyOn(window, 'confirm').mockReturnValue(true);
    confirmar.click();

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/2/status`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Confirmado' });
    expect(confirmarAcao).toHaveBeenCalledWith('Deseja confirmar este agendamento?');
    request.flush({
      id: 2,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Confirmado',
      orcamento: 500,
      decididoPor: 'TATUADOR',
    });
    fixture.detectChanges();

    const linha = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    const botoes = Array.from(
      linha.querySelectorAll('.booking-actions button'),
    ) as HTMLButtonElement[];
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
        orcamento: 500,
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
      Array.from(linha.querySelectorAll('.booking-actions button')) as HTMLButtonElement[];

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
    vi.spyOn(window, 'confirm').mockReturnValue(true);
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
        orcamento: 500,
      },
    ]);
    fixture.detectChanges();

    const confirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    vi.spyOn(window, 'confirm').mockReturnValue(true);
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

  it('deve salvar e exibir o orçamento sem recarregar a página', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 5,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
        orcamento: null,
      },
    ]);
    fixture.detectChanges();

    const linha = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    const input = linha.querySelector('.budget-input') as HTMLInputElement;
    const salvar = linha.querySelector('.action-button--budget') as HTMLButtonElement;
    const confirmar = linha.querySelector('.action-button--confirm') as HTMLButtonElement;

    expect(linha.textContent).toContain('Orçamento: não definido');
    expect(confirmar.disabled).toBe(true);

    input.value = '750.5';
    salvar.click();

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/5/orcamento`);
    expect(request.request.body).toEqual({ orcamento: 750.5 });
    request.flush({
      id: 5,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Pendente',
      orcamento: 750.5,
    });
    fixture.detectChanges();

    expect(linha.textContent).toContain('Orçamento: R$ 750,50');
    expect(confirmar.disabled).toBe(false);
  });

  it('não deve cancelar antes da confirmação visual do usuário', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([
      {
        id: 6,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
        orcamento: null,
      },
    ]);
    fixture.detectChanges();

    const confirmarAcao = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const cancelar = fixture.nativeElement.querySelector(
      '.action-button--cancel',
    ) as HTMLButtonElement;
    cancelar.click();

    expect(confirmarAcao).toHaveBeenCalledWith(
      'Deseja cancelar este agendamento?\nEsta ação é irreversível.',
    );
    expect(httpTesting.match(`${apiUrl}/tatuador/6/status`)).toHaveLength(0);
  });

  it('deve mostrar estado vazio quando não houver agendamentos', () => {
    const fixture = TestBed.createComponent(AgendamentosTatuadorComponente);
    httpTesting.expectOne(meusUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum agendamento encontrado.');
  });
});
