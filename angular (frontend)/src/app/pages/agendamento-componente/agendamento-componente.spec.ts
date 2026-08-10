import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AgendamentoComponente } from './agendamento-componente';

describe('AgendamentoComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:preview-referencia'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });

    await TestBed.configureTestingModule({
      imports: [AgendamentoComponente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'agendamento', component: AgendamentoComponente }]),
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('deve mostrar preview, permitir trocar/remover e validar a imagem no frontend', () => {
    const fixture = TestBed.createComponent(AgendamentoComponente);
    fixture.detectChanges();
    responderCatalogo(httpTesting);
    fixture.detectChanges();

    const opcoes = fixture.nativeElement.querySelectorAll(
      '.option-grid button',
    ) as NodeListOf<HTMLButtonElement>;
    opcoes[1].click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#imagem-referencia') as HTMLInputElement;
    selecionarArquivo(input, new File(['primeira'], 'primeira.png', { type: 'image/png' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.reference-preview')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('primeira.png');

    selecionarArquivo(input, new File(['segunda'], 'segunda.webp', { type: 'image/webp' }));
    fixture.detectChanges();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-referencia');
    expect(fixture.nativeElement.textContent).toContain('segunda.webp');

    (fixture.nativeElement.querySelector('.reference-preview button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.reference-preview')).toBeNull();

    const grande = new File(['x'], 'grande.jpg', { type: 'image/jpeg' });
    Object.defineProperty(grande, 'size', { value: 50 * 1024 * 1024 + 1 });
    selecionarArquivo(input, grande);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('no máximo 50 MB');

    selecionarArquivo(input, new File(['<svg/>'], 'vetor.svg', { type: 'image/svg+xml' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('JPG, JPEG, PNG ou WEBP');
  });

  it('deve criar pelo fluxo padrão e enviar a imagem em uma chamada separada', () => {
    const fixture = TestBed.createComponent(AgendamentoComponente);
    fixture.detectChanges();
    responderCatalogo(httpTesting);
    fixture.detectChanges();

    const opcoes = fixture.nativeElement.querySelectorAll(
      '.option-grid button',
    ) as NodeListOf<HTMLButtonElement>;
    opcoes[1].click();
    fixture.detectChanges();
    const descricao = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    descricao.value = 'Flores no antebraço';
    descricao.dispatchEvent(new Event('input', { bubbles: true }));
    const imagem = new File(['imagem'], 'flores.jpg', { type: 'image/jpeg' });
    selecionarArquivo(
      fixture.nativeElement.querySelector('#imagem-referencia') as HTMLInputElement,
      imagem,
    );
    fixture.detectChanges();
    avancar(fixture.nativeElement);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.artist-options button') as HTMLButtonElement).click();
    fixture.detectChanges();
    avancar(fixture.nativeElement);
    fixture.detectChanges();
    preencherDataHorario(fixture.nativeElement, '2026-09-04');
    fixture.detectChanges();
    confirmar(fixture.nativeElement);

    const criacao = httpTesting.expectOne('http://localhost:8080/api/agendamentos');
    expect(criacao.request.body).not.toHaveProperty('imagem');
    criacao.flush({ id: 20, ...criacao.request.body, possuiImagemReferencia: false });

    const upload = httpTesting.expectOne(
      'http://localhost:8080/api/agendamentos/20/referencia',
    );
    expect(upload.request.method).toBe('POST');
    expect((upload.request.body as FormData).getAll('imagem')).toEqual([imagem]);
    upload.flush({ id: 20, ...criacao.request.body, possuiImagemReferencia: true });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.confirmation')).not.toBeNull();
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('deve enviar o agendamento e mostrar a confirmacao apos o sucesso', () => {
    const fixture = TestBed.createComponent(AgendamentoComponente);
    fixture.detectChanges();
    responderCatalogo(httpTesting);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.option-grid button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '.booking-navigation button:not(.button--ghost)',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.artist-options button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '.booking-navigation button:not(.button--ghost)',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const campoData = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    campoData.value = '2026-08-30';
    campoData.dispatchEvent(new Event('input', { bubbles: true }));

    (fixture.nativeElement.querySelector('.time-grid button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const botoesNavegacao = fixture.nativeElement.querySelectorAll(
      '.booking-navigation button',
    ) as NodeListOf<HTMLButtonElement>;
    botoesNavegacao[1].click();

    const request = httpTesting.expectOne('http://localhost:8080/api/agendamentos');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({
      cliente: 'Cliente',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '09:00',
      status: 'Pendente',
    });
    expect(request.request.body.projeto).toEqual(expect.any(String));
    expect(fixture.nativeElement.querySelector('.confirmation')).toBeNull();

    request.flush({
      id: 5,
      cliente: 'Cliente',
      artista: 'Lucas Oliveira',
      data: '30/08/2026',
      horario: '09:00',
      status: 'Pendente',
      projeto: 'Tattoo floral',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.confirmation')).not.toBeNull();
  });

  it('deve iniciar na data com portfolio e artista preenchidos', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/agendamento?origem=portfolio&portfolioId=1&tatuadorId=1',
      AgendamentoComponente,
    );
    responderCatalogo(httpTesting);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;

    expect(elemento.querySelector('.booking-panel h2')?.textContent).toContain('Data e horário');
    expect(elemento.querySelectorAll('.steps li')).toHaveLength(2);
    expect(elemento.querySelector('.booking-context')?.textContent).toContain('Leão Realista');
    expect(elemento.querySelector('#imagem-referencia')).toBeNull();
    expect(
      (elemento.querySelector('.booking-navigation .button--ghost') as HTMLButtonElement).disabled,
    ).toBe(true);

    preencherDataHorario(elemento, '2026-09-01');
    harness.detectChanges();
    confirmar(elemento);

    const request = httpTesting.expectOne('http://localhost:8080/api/agendamentos');
    expect(request.request.body).toMatchObject({
      artista: 'Lucas Oliveira',
      projeto: 'Portfólio: Leão Realista — Lucas Oliveira',
    });
    request.flush({ id: 6, ...request.request.body });
  });

  it('deve pular o tatuador quando vier do perfil do artista', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/agendamento?origem=tatuador&tatuadorId=2', AgendamentoComponente);
    responderCatalogo(httpTesting);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;
    const descricao = elemento.querySelector('textarea') as HTMLTextAreaElement;

    expect(elemento.querySelectorAll('.steps li')).toHaveLength(3);
    expect(descricao).not.toBeNull();

    descricao.value = 'Ramo de flores em fine line';
    descricao.dispatchEvent(new Event('input', { bubbles: true }));
    const imagem = new File(['imagem'], 'flores.png', { type: 'image/png' });
    selecionarArquivo(elemento.querySelector('#imagem-referencia') as HTMLInputElement, imagem);
    harness.detectChanges();
    avancar(elemento);
    harness.detectChanges();

    expect(elemento.querySelector('.booking-panel h2')?.textContent).toContain('Data e horário');

    voltar(elemento);
    harness.detectChanges();
    expect(elemento.querySelector('textarea')).not.toBeNull();
    expect(elemento.querySelector('.artist-options')).toBeNull();

    avancar(elemento);
    harness.detectChanges();
    preencherDataHorario(elemento, '2026-09-02');
    harness.detectChanges();
    confirmar(elemento);

    const request = httpTesting.expectOne('http://localhost:8080/api/agendamentos');
    expect(request.request.body).toMatchObject({
      artista: 'Mariana Costa',
      projeto: 'Referência própria: Ramo de flores em fine line',
    });
    request.flush({ id: 7, ...request.request.body });
    const upload = httpTesting.expectOne(
      'http://localhost:8080/api/agendamentos/7/referencia',
    );
    expect((upload.request.body as FormData).getAll('imagem')).toEqual([imagem]);
    upload.flush({ id: 7, ...request.request.body, possuiImagemReferencia: true });
  });

  it('deve pular a referencia quando vier de uma flash tattoo', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/agendamento?origem=flash&flashId=1', AgendamentoComponente);
    responderCatalogo(httpTesting);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;

    expect(elemento.querySelector('.artist-options')).not.toBeNull();
    expect(elemento.querySelector('.booking-context')?.textContent).toContain('Serpente');
    (elemento.querySelector('.artist-options button') as HTMLButtonElement).click();
    harness.detectChanges();
    avancar(elemento);
    harness.detectChanges();

    voltar(elemento);
    harness.detectChanges();
    expect(elemento.querySelector('.artist-options')).not.toBeNull();
    expect(elemento.querySelector('textarea')).toBeNull();
    expect(elemento.querySelector('#imagem-referencia')).toBeNull();

    avancar(elemento);
    harness.detectChanges();
    preencherDataHorario(elemento, '2026-09-03');
    harness.detectChanges();
    confirmar(elemento);

    const request = httpTesting.expectOne('http://localhost:8080/api/agendamentos');
    expect(request.request.body).toMatchObject({
      projeto: 'Flash tattoo: Serpente',
    });
    request.flush({ id: 8, ...request.request.body });
  });

  it('deve usar o fluxo generico quando os ids forem invalidos', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/agendamento?origem=portfolio&portfolioId=invalido&tatuadorId=999',
      AgendamentoComponente,
    );
    responderCatalogo(httpTesting);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;

    expect(elemento.querySelector('.option-grid')).not.toBeNull();
    expect(elemento.querySelectorAll('.steps li')).toHaveLength(4);
  });

  it('deve limpar o contexto ao acessar o agendamento generico no mesmo componente', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/agendamento?origem=flash&flashId=1', AgendamentoComponente);
    responderCatalogo(httpTesting);
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('.booking-context')).not.toBeNull();

    await harness.navigateByUrl('/agendamento', AgendamentoComponente);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;

    expect(elemento.querySelector('.booking-context')).toBeNull();
    expect(elemento.querySelector('.option-grid')).not.toBeNull();
    expect(elemento.querySelectorAll('.steps li')).toHaveLength(4);
    expect(elemento.querySelector('.artist-options')).toBeNull();
  });
});

function avancar(elemento: HTMLElement): void {
  (
    elemento.querySelector('.booking-navigation button:not(.button--ghost)') as HTMLButtonElement
  ).click();
}

function voltar(elemento: HTMLElement): void {
  (elemento.querySelector('.booking-navigation .button--ghost') as HTMLButtonElement).click();
}

function preencherDataHorario(elemento: HTMLElement, data: string): void {
  const campoData = elemento.querySelector('input[type="date"]') as HTMLInputElement;
  campoData.value = data;
  campoData.dispatchEvent(new Event('input', { bubbles: true }));
  (elemento.querySelector('.time-grid button') as HTMLButtonElement).click();
}

function confirmar(elemento: HTMLElement): void {
  avancar(elemento);
}

function selecionarArquivo(input: HTMLInputElement, arquivo: File): void {
  Object.defineProperty(input, 'files', { configurable: true, value: [arquivo] });
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function responderCatalogo(httpTesting: HttpTestingController): void {
  httpTesting.expectOne('http://localhost:8080/api/tatuadores').flush([
    {
      id: 1,
      nome: 'Lucas Oliveira',
      estilo: 'Realismo',
      biografia: null,
      totalTrabalhos: 1,
      totalClientes: 1,
      totalAgendamentos: 1,
    },
    {
      id: 2,
      nome: 'Mariana Costa',
      estilo: 'Fine Line',
      biografia: null,
      totalTrabalhos: 0,
      totalClientes: 0,
      totalAgendamentos: 0,
    },
  ]);
  httpTesting.expectOne('http://localhost:8080/api/portfolios').flush([
    {
      id: 1,
      tatuadorId: 1,
      titulo: 'Leão Realista',
      artista: 'Lucas Oliveira',
      estilo: 'Realismo',
      imagemUrl: '/images/portfolio/portfolio-realismo.png',
      descricao: 'Trabalho realista',
      dataPublicacao: '2026-08-01',
    },
  ]);
}
