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
