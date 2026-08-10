import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { environment } from '../../../environments/environment';
import { TatuadorPerfilComponente } from './tatuador-perfil-componente';

describe('TatuadorPerfilComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TatuadorPerfilComponente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'tatuadores/:id', component: TatuadorPerfilComponente }]),
      ],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve exibir foto, dados e portfólio reais no perfil público', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/tatuadores/7', TatuadorPerfilComponente);

    httpTesting.expectOne(`${environment.apiBaseUrl}/api/tatuadores/7`).flush({
      id: 7,
      nome: 'Ana Exemplo',
      estilo: 'Fine Line',
      biografia: 'Biografia persistida',
      fotoUrl: '/uploads/perfis/ana.png',
      totalTrabalhos: 2,
      totalClientes: 2,
      totalAgendamentos: 3,
    });
    httpTesting
      .expectOne(
        (request) =>
          request.url === `${environment.apiBaseUrl}/api/portfolios` &&
          request.params.get('tatuadorId') === '7',
      )
      .flush([
        {
          id: 19,
          tatuadorId: 7,
          titulo: 'Trabalho Blackwork',
          artista: 'Ana Exemplo',
          estilo: 'BLACKWORK',
          imagemUrl: '/uploads/portfolios/blackwork.png',
          descricao: 'Descrição Blackwork',
          dataPublicacao: '2026-08-07',
        },
        {
          id: 20,
          tatuadorId: 7,
          titulo: 'Trabalho Japonesa',
          artista: 'Ana Exemplo',
          estilo: 'JAPONESA',
          imagemUrl: '/uploads/portfolios/japonesa.png',
          descricao: 'Descrição Japonesa',
          dataPublicacao: '2026-08-07',
        },
      ]);
    harness.detectChanges();

    const elemento = harness.routeNativeElement as HTMLElement;
    expect(elemento.textContent).toContain('Biografia persistida');
    expect((elemento.querySelector('.profile-photo') as HTMLImageElement).src).toBe(
      `${environment.apiBaseUrl}/uploads/perfis/ana.png`,
    );
    expect((elemento.querySelector('.works-grid img') as HTMLImageElement).src).toBe(
      `${environment.apiBaseUrl}/uploads/portfolios/blackwork.png`,
    );
    const estilos = Array.from(elemento.querySelectorAll('.work-style')).map((item) =>
      item.textContent?.trim(),
    );
    expect(estilos).toEqual(['Blackwork', 'Japonesa']);
  });

  it('deve exibir fallback para trabalho antigo sem estilo', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/tatuadores/7', TatuadorPerfilComponente);

    httpTesting.expectOne(`${environment.apiBaseUrl}/api/tatuadores/7`).flush({
      id: 7,
      nome: 'Ana Exemplo',
      estilo: null,
      biografia: null,
      fotoUrl: null,
      totalTrabalhos: 1,
      totalClientes: 0,
      totalAgendamentos: 0,
    });
    httpTesting
      .expectOne(
        (request) =>
          request.url === `${environment.apiBaseUrl}/api/portfolios` &&
          request.params.get('tatuadorId') === '7',
      )
      .flush([
        {
          id: 20,
          tatuadorId: 7,
          titulo: 'Trabalho antigo',
          artista: 'Ana Exemplo',
          estilo: null,
          imagemUrl: '/images/portfolio/antigo.png',
          descricao: 'Sem estilo persistido',
          dataPublicacao: '2025-01-01',
        },
      ]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('.work-style')?.textContent).toContain(
      'Estilo não informado',
    );
  });
});
