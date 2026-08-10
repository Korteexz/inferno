import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type { AgendamentoResumo } from '../../models/catalogo';
import { environment } from '../../../environments/environment';
import { AgendamentoService } from './agendamento-service';

const apiUrl = `${environment.apiBaseUrl}/api/agendamentos`;

describe('AgendamentoService', () => {
  let service: AgendamentoService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AgendamentoService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('deve criar o service', () => {
    expect(service).toBeTruthy();
  });

  it('deve listar agendamentos reais pela API', () => {
    let agendamentos: AgendamentoResumo[] | undefined;

    service.listarResumos().subscribe((resultado) => {
      agendamentos = resultado;
    });

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');

    request.flush([
      {
        id: 1,
        cliente: 'Cliente Teste',
        artista: 'Artista Teste',
        data: '25/08/2026',
        horario: '14:00',
        status: 'Confirmado',
        projeto: 'Projeto Teste',
      },
    ]);

    expect(agendamentos).toEqual([
      {
        id: 1,
        cliente: 'Cliente Teste',
        artista: 'Artista Teste',
        data: '25/08/2026',
        horario: '14:00',
        status: 'Confirmado',
        projeto: 'Projeto Teste',
      },
    ]);
  });

  it('deve listar somente os agendamentos do cliente autenticado pela rota meus', () => {
    let agendamentos: AgendamentoResumo[] | undefined;

    service.listarMeus().subscribe((resultado) => {
      agendamentos = resultado;
    });

    const request = httpTesting.expectOne(`${apiUrl}/meus`);
    expect(request.request.method).toBe('GET');

    request.flush([
      {
        id: 7,
        cliente: 'Cliente A',
        artista: 'Artista Teste',
        data: '30/08/2026',
        horario: '14:00',
        status: 'Pendente',
      },
    ]);

    expect(agendamentos).toHaveLength(1);
    expect(agendamentos?.[0].cliente).toBe('Cliente A');
  });

  it('deve listar a agenda do tatuador autenticado pela rota específica', () => {
    let agendamentos: AgendamentoResumo[] | undefined;

    service.listarMeusComoTatuador().subscribe((resultado) => {
      agendamentos = resultado;
    });

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/meus`);
    expect(request.request.method).toBe('GET');

    request.flush([
      {
        id: 8,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '31/08/2026',
        horario: '10:00',
        status: 'Confirmado',
      },
    ]);

    expect(agendamentos).toHaveLength(1);
    expect(agendamentos?.[0].artista).toBe('Artista A');
  });

  it('deve cadastrar um agendamento real pela API', () => {
    let agendamentoCriado: AgendamentoResumo | undefined;

    service
      .cadastrarAgendamento({
        cliente: 'Maria Souza',
        artista: 'Lucas Oliveira',
        data: '2026-08-30',
        horario: '16:00',
        status: 'Pendente',
        projeto: 'Tattoo floral',
      })
      .subscribe((resultado) => {
        agendamentoCriado = resultado;
      });

    const request = httpTesting.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      cliente: 'Maria Souza',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '16:00',
      status: 'Pendente',
      projeto: 'Tattoo floral',
    });

    request.flush({
      id: 5,
      cliente: 'Maria Souza',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '16:00',
      status: 'Pendente',
      projeto: 'Tattoo floral',
    });

    expect(agendamentoCriado).toEqual({
      id: 5,
      cliente: 'Maria Souza',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '16:00',
      status: 'Pendente',
      projeto: 'Tattoo floral',
    });
    expect(localStorage.getItem('codeInk.agendamentos')).toBeNull();
  });

  it('deve atualizar o status do agendamento pela API', () => {
    let agendamentoAtualizado: AgendamentoResumo | undefined;

    service.atualizarStatus(1, 'Confirmado').subscribe((resultado) => {
      agendamentoAtualizado = resultado;
    });

    const request = httpTesting.expectOne(`${apiUrl}/1/status`);

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Confirmado' });

    request.flush({
      id: 1,
      cliente: 'Maria Souza',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '16:00',
      status: 'Confirmado',
      projeto: 'Tattoo floral',
    });

    expect(agendamentoAtualizado).toEqual({
      id: 1,
      cliente: 'Maria Souza',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '16:00',
      status: 'Confirmado',
      projeto: 'Tattoo floral',
    });
  });

  it('deve enviar uma única imagem de referência em multipart após a criação', () => {
    const imagem = new File(['imagem'], 'referencia.webp', { type: 'image/webp' });

    service.enviarImagemReferencia(5, imagem).subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/5/referencia`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).getAll('imagem')).toEqual([imagem]);
    request.flush({
      id: 5,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '30/08/2026',
      horario: '14:00',
      status: 'Pendente',
      possuiImagemReferencia: true,
    });
  });

  it('deve carregar a imagem de referência como blob somente quando solicitado', () => {
    let resultado: Blob | undefined;
    service.buscarImagemReferencia(5).subscribe((imagem) => (resultado = imagem));

    const request = httpTesting.expectOne(`${apiUrl}/5/referencia`);
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    const imagem = new Blob(['imagem'], { type: 'image/png' });
    request.flush(imagem);

    expect(resultado?.type).toBe('image/png');
  });

  it('deve atualizar o status pela rota exclusiva do tatuador', () => {
    let agendamentoAtualizado: AgendamentoResumo | undefined;

    service.atualizarStatusComoTatuador(8, 'Confirmado').subscribe((resultado) => {
      agendamentoAtualizado = resultado;
    });

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/8/status`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'Confirmado' });

    request.flush({
      id: 8,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '31/08/2026',
      horario: '10:00',
      status: 'Confirmado',
      decididoPor: 'TATUADOR',
    });

    expect(agendamentoAtualizado?.decididoPor).toBe('TATUADOR');
  });

  it('deve atualizar o orçamento pela rota do Admin', () => {
    service.atualizarOrcamento(3, 500).subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/3/orcamento`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ orcamento: 500 });
    request.flush({
      id: 3,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '31/08/2026',
      horario: '10:00',
      status: 'Pendente',
      orcamento: 500,
    });
  });

  it('deve atualizar o orçamento pela rota exclusiva do tatuador', () => {
    service.atualizarOrcamentoComoTatuador(8, 750.5).subscribe();

    const request = httpTesting.expectOne(`${apiUrl}/tatuador/8/orcamento`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ orcamento: 750.5 });
    request.flush({
      id: 8,
      cliente: 'Cliente A',
      artista: 'Artista A',
      data: '31/08/2026',
      horario: '10:00',
      status: 'Pendente',
      orcamento: 750.5,
    });
  });

  it('deve retornar lista local vazia quando não existem dados salvos', () => {
    const agendamentos = service.listarResumosLocais();

    expect(agendamentos).toEqual([]);
  });

  it('deve cadastrar um resumo com os dados formatados', () => {
    const agendamento = service.cadastrarResumo('  Ana Lima  ', {
      artista: 'Mariana Costa',
      data: '2026-09-10',
      horario: '14:00',
      projeto: 'Referência própria',
    });

    expect(agendamento).toEqual({
      id: 1,
      cliente: 'Ana Lima',
      artista: 'Mariana Costa',
      data: '10/09/2026',
      horario: '14:00',
      status: 'Pendente',
      projeto: 'Referência própria',
    });
  });

  it('deve salvar o novo agendamento no localStorage', () => {
    const agendamento = service.cadastrarResumo('Ana Lima', {
      artista: 'Mariana Costa',
      data: '2026-09-10',
      horario: '14:00',
      projeto: 'Referência própria',
    });

    const valorSalvo = localStorage.getItem('codeInk.agendamentos');
    const agendamentosSalvos = JSON.parse(valorSalvo ?? '[]') as unknown;

    expect(agendamentosSalvos).toEqual([agendamento]);
  });

  it('deve atualizar o status de um agendamento personalizado', () => {
    const agendamento = service.cadastrarResumo('Ana Lima', {
      artista: 'Mariana Costa',
      data: '2026-09-10',
      horario: '14:00',
      projeto: 'Referência própria',
    });

    const atualizou = service.atualizarStatusResumo(agendamento.id, 'Confirmado');

    const agendamentoAtualizado = service
      .listarResumosLocais()
      .find((item) => item.id === agendamento.id);

    expect(atualizou).toBe(true);
    expect(agendamentoAtualizado?.status).toBe('Confirmado');
  });

  it('deve retornar false sem alterar a lista quando o ID não existe', () => {
    const listaAntes = service.listarResumosLocais();

    const atualizou = service.atualizarStatusResumo(999, 'Cancelado');

    const listaDepois = service.listarResumosLocais();

    expect(atualizou).toBe(false);
    expect(listaDepois).toEqual(listaAntes);
    expect(localStorage.getItem('codeInk.agendamentos')).toBeNull();
  });

  it('deve persistir o novo status de um agendamento local', () => {
    const agendamento = service.cadastrarResumo('Ana Lima', {
      artista: 'Mariana Costa',
      data: '2026-09-10',
      horario: '14:00',
      projeto: 'Referência própria',
    });

    service.atualizarStatusResumo(agendamento.id, 'Confirmado');

    const valorSalvo = localStorage.getItem('codeInk.agendamentos');
    const agendamentosSalvos = JSON.parse(valorSalvo ?? '[]') as AgendamentoResumo[];

    const agendamentoSalvo = agendamentosSalvos.find((item) => item.id === agendamento.id);

    expect(agendamentoSalvo?.status).toBe('Confirmado');
  });

  it('deve carregar o agendamento salvo na chave antiga', () => {
    TestBed.resetTestingModule();

    localStorage.setItem(
      'codeInk.ultimoAgendamento',
      JSON.stringify({
        artista: 'Lucas Oliveira',
        data: '2026-09-11',
        horario: '15:00',
        projeto: 'Inspiração do portfólio',
      }),
    );

    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });

    const serviceComDadoAntigo = TestBed.inject(AgendamentoService);
    const [agendamentoMigrado] = serviceComDadoAntigo.listarResumosLocais();

    expect(agendamentoMigrado).toEqual({
      id: 1,
      cliente: 'Cliente não identificado',
      artista: 'Lucas Oliveira',
      data: '11/09/2026',
      horario: '15:00',
      status: 'Pendente',
      projeto: 'Inspiração do portfólio',
    });
  });

  it('deve ignorar dados locais inválidos sem criar fallback falso', () => {
    TestBed.resetTestingModule();

    localStorage.setItem('codeInk.agendamentos', 'conteúdo que não é um JSON válido');

    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });

    const serviceComDadoInvalido = TestBed.inject(AgendamentoService);
    const agendamentos = serviceComDadoInvalido.listarResumosLocais();

    expect(agendamentos).toEqual([]);
  });
});
