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
      totalTrabalhos: 1,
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
          titulo: 'Trabalho real',
          artista: 'Ana Exemplo',
          estilo: 'Fine Line',
          imagemUrl: '/uploads/portfolios/trabalho.png',
          descricao: 'Descrição real',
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
      `${environment.apiBaseUrl}/uploads/portfolios/trabalho.png`,
    );
  });
});
