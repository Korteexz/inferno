import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { AgendamentosAdminComponente } from './agendamentos-admin-componente';

const apiUrl = `${environment.apiBaseUrl}/api/agendamentos`;

describe('AgendamentosAdminComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:referencia-admin'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });

    await TestBed.configureTestingModule({
      imports: [AgendamentosAdminComponente],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('deve mostrar o novo status quando o administrador confirma um agendamento pendente', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 2,
        cliente: 'Maria Santos',
        artista: 'Mariana Costa',
        data: '26/08/2026',
        horario: '10:00',
        status: 'Pendente',
        orcamento: 500,
      },
    ]);
    fixture.detectChanges();

    const botoesConfirmar = Array.from(
      fixture.nativeElement.querySelectorAll('.action-button--confirm'),
    ) as HTMLButtonElement[];

    const botaoConfirmar = botoesConfirmar.find((botao) => !botao.disabled);

    if (!botaoConfirmar) {
      throw new Error('O teste precisa de um agendamento pendente.');
    }

    const linhaDoAgendamento = botaoConfirmar.closest('tr');
    const confirmarAcao = vi.spyOn(window, 'confirm').mockReturnValue(true);

    botaoConfirmar.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${apiUrl}/2/status`);

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Confirmado' });
    expect(confirmarAcao).toHaveBeenCalledWith('Deseja confirmar este agendamento?');
    expect(linhaDoAgendamento?.textContent).toContain('Pendente');
    expect(botaoConfirmar.disabled).toBe(true);

    request.flush({
      id: 2,
      cliente: 'Maria Santos',
      artista: 'Mariana Costa',
      data: '26/08/2026',
      horario: '10:00',
      status: 'Confirmado',
      orcamento: 500,
    });
    fixture.detectChanges();

    expect(linhaDoAgendamento?.textContent).toContain('Confirmado');
    expect(botaoConfirmar.disabled).toBe(true);
  });

  it('deve mostrar o novo status quando o administrador cancela um agendamento', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 2,
        cliente: 'Maria Santos',
        artista: 'Mariana Costa',
        data: '26/08/2026',
        horario: '10:00',
        status: 'Pendente',
      },
    ]);
    fixture.detectChanges();

    const botoesCancelar = Array.from(
      fixture.nativeElement.querySelectorAll('.action-button--cancel'),
    ) as HTMLButtonElement[];

    const botaoCancelar = botoesCancelar.find((botao) => !botao.disabled);

    if (!botaoCancelar) {
      throw new Error('O teste precisa de um agendamento que possa ser cancelado.');
    }

    const linhaDoAgendamento = botaoCancelar.closest('tr');
    const confirmarAcao = vi.spyOn(window, 'confirm').mockReturnValue(true);

    botaoCancelar.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${apiUrl}/2/status`);

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Cancelado' });
    expect(confirmarAcao).toHaveBeenCalledWith(
      'Deseja cancelar este agendamento?\nEsta ação é irreversível.',
    );
    expect(linhaDoAgendamento?.textContent).toContain('Pendente');
    expect(botaoCancelar.disabled).toBe(true);

    request.flush({
      id: 2,
      cliente: 'Maria Santos',
      artista: 'Mariana Costa',
      data: '26/08/2026',
      horario: '10:00',
      status: 'Cancelado',
    });
    fixture.detectChanges();

    expect(linhaDoAgendamento?.textContent).toContain('Cancelado');
    expect(botaoCancelar.disabled).toBe(true);
  });

  it('deve manter o status anterior quando o backend retornar erro', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 2,
        cliente: 'Maria Santos',
        artista: 'Mariana Costa',
        data: '26/08/2026',
        horario: '10:00',
        status: 'Pendente',
        orcamento: 500,
      },
    ]);
    fixture.detectChanges();

    const botaoConfirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    botaoConfirmar.click();

    const request = httpTesting.expectOne(`${apiUrl}/2/status`);

    request.flush(
      { message: 'Erro ao atualizar o status.' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Pendente');
    expect(fixture.nativeElement.textContent).toContain(
      'Não foi possível atualizar o status do agendamento. Tente novamente.',
    );
    expect(botaoConfirmar.disabled).toBe(false);
  });

  it('deve buscar a referência privada somente após o clique do Admin', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 9,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
        possuiImagemReferencia: true,
      },
      {
        id: 10,
        cliente: 'Cliente B',
        artista: 'Artista B',
        data: '31/08/2026',
        horario: '15:00',
        status: 'Pendente',
        possuiImagemReferencia: false,
      },
    ]);
    fixture.detectChanges();

    expect(httpTesting.match(`${apiUrl}/9/referencia`)).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Sem imagem');
    const botao = Array.from(
      fixture.nativeElement.querySelectorAll('.action-button'),
    ).find((item) => (item as HTMLButtonElement).textContent?.includes('Ver referência')) as
      | HTMLButtonElement
      | undefined;
    expect(botao).toBeTruthy();
    botao?.click();

    const request = httpTesting.expectOne(`${apiUrl}/9/referencia`);
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['imagem'], { type: 'image/jpeg' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.reference-viewer img')).not.toBeNull();
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
  });

  it('deve salvar e exibir o orçamento sem recarregar a página', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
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

    const linha = fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement;
    const input = linha.querySelector('.budget-input') as HTMLInputElement;
    const salvar = linha.querySelector('.action-button--budget') as HTMLButtonElement;
    const confirmar = linha.querySelector('.action-button--confirm') as HTMLButtonElement;

    expect(linha.textContent).toContain('Orçamento: não definido');
    expect(confirmar.disabled).toBe(true);

    input.value = '500';
    salvar.click();

    const request = httpTesting.expectOne(`${apiUrl}/6/orcamento`);
    expect(request.request.body).toEqual({ orcamento: 500 });
    request.flush({
      id: 6,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Pendente',
      orcamento: 500,
    });
    fixture.detectChanges();

    expect(linha.textContent).toContain('Orçamento: R$ 500,00');
    expect(confirmar.disabled).toBe(false);
  });

  it('não deve cancelar antes da confirmação visual do usuário', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 7,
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
    expect(httpTesting.match(`${apiUrl}/7/status`)).toHaveLength(0);
  });

  it('deve permitir ao Admin somente cancelar uma confirmação feita pelo tatuador', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 4,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Confirmado',
        decididoPor: 'TATUADOR',
      },
    ]);
    fixture.detectChanges();

    const confirmar = fixture.nativeElement.querySelector(
      '.action-button--confirm',
    ) as HTMLButtonElement;
    const cancelar = fixture.nativeElement.querySelector(
      '.action-button--cancel',
    ) as HTMLButtonElement;

    expect(confirmar.disabled).toBe(true);
    expect(cancelar.disabled).toBe(false);
  });

  it('não deve permitir nova ação após confirmação feita pelo Admin', () => {
    const fixture = TestBed.createComponent(AgendamentosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      {
        id: 5,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Confirmado',
        decididoPor: 'ADMIN',
      },
    ]);
    fixture.detectChanges();

    const botoes = Array.from(
      fixture.nativeElement.querySelectorAll('.booking-actions button'),
    ) as HTMLButtonElement[];
    expect(botoes.every((botao) => botao.disabled)).toBe(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    httpTesting.verify();
    localStorage.clear();
  });
});
