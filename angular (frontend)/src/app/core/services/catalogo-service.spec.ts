import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import type { ArtistaCatalogo, TrabalhoPortfolio } from '../../models/catalogo';
import { CatalogoService } from './catalogo-service';

const tatuadoresUrl = `${environment.apiBaseUrl}/api/tatuadores`;
const portfoliosUrl = `${environment.apiBaseUrl}/api/portfolios`;

describe('CatalogoService', () => {
  let service: CatalogoService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(CatalogoService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve listar somente os tatuadores entregues pela API real', () => {
    let artistas: ArtistaCatalogo[] | undefined;
    service.listarArtistas().subscribe((resultado) => (artistas = resultado));

    const request = httpTesting.expectOne(tatuadoresUrl);
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 8,
        nome: 'Artista Real',
        estilo: 'Blackwork',
        biografia: 'Perfil persistido.',
        fotoUrl: '/uploads/perfis/artista.png',
        totalTrabalhos: 2,
        totalClientes: 1,
        totalAgendamentos: 3,
      },
    ]);

    expect(artistas?.[0].nome).toBe('Artista Real');
    expect(artistas?.[0].totalTrabalhos).toBe(2);
  });

  it('deve buscar os portfólios reais de um tatuador pelo filtro da API', () => {
    let trabalhos: TrabalhoPortfolio[] | undefined;
    service.listarTrabalhosDoArtista(8).subscribe((resultado) => (trabalhos = resultado));

    const request = httpTesting.expectOne(
      (requisicao) =>
        requisicao.url === portfoliosUrl && requisicao.params.get('tatuadorId') === '8',
    );
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 21,
        tatuadorId: 8,
        titulo: 'Trabalho real',
        artista: 'Artista Real',
        estilo: 'Blackwork',
        imagemUrl: '/uploads/trabalho-real.jpg',
        descricao: 'Descrição persistida.',
        dataPublicacao: '2026-08-07',
      },
    ]);

    expect(trabalhos?.[0].tatuadorId).toBe(8);
    expect(trabalhos?.[0].imagemUrl).toBe('/uploads/trabalho-real.jpg');
  });

  it('deve buscar os detalhes públicos pelos endpoints existentes', () => {
    service.buscarArtistaPorId(8).subscribe();
    service.buscarTrabalhoPortfolioPorId(21).subscribe();

    const artistaRequest = httpTesting.expectOne(`${tatuadoresUrl}/8`);
    const portfolioRequest = httpTesting.expectOne(`${portfoliosUrl}/21`);

    expect(artistaRequest.request.method).toBe('GET');
    expect(portfolioRequest.request.method).toBe('GET');
    artistaRequest.flush({});
    portfolioRequest.flush({});
  });

  it('deve enviar foto e novo trabalho como multipart para o usuário autenticado', () => {
    const foto = new File(['foto'], 'perfil.png', { type: 'image/png' });
    const trabalho = new File(['trabalho'], 'trabalho.jpg', { type: 'image/jpeg' });

    service.atualizarMinhaFoto(foto).subscribe();
    service.criarMeuTrabalho(trabalho, 'Descrição real', '2026-08-07', 'OLD_SCHOOL').subscribe();

    const fotoRequest = httpTesting.expectOne(`${tatuadoresUrl}/me/foto`);
    const trabalhoRequest = httpTesting.expectOne(`${portfoliosUrl}/meus`);
    expect(fotoRequest.request.method).toBe('PUT');
    expect((fotoRequest.request.body as FormData).get('foto')).toBe(foto);
    expect(trabalhoRequest.request.method).toBe('POST');
    expect((trabalhoRequest.request.body as FormData).get('imagem')).toBe(trabalho);
    expect((trabalhoRequest.request.body as FormData).get('descricao')).toBe('Descrição real');
    expect((trabalhoRequest.request.body as FormData).get('data')).toBe('2026-08-07');
    expect((trabalhoRequest.request.body as FormData).get('estilo')).toBe('OLD_SCHOOL');
    fotoRequest.flush({});
    trabalhoRequest.flush({});
  });

  it('deve usar endpoints distintos para exclusão do tatuador e do Admin', () => {
    service.deletarMeuTrabalho(21).subscribe();
    service.deletarTrabalhoComoAdmin(21).subscribe();

    const proprio = httpTesting.expectOne(`${portfoliosUrl}/meus/21`);
    const admin = httpTesting.expectOne(`${portfoliosUrl}/21`);
    expect(proprio.request.method).toBe('DELETE');
    expect(admin.request.method).toBe('DELETE');
    proprio.flush(null);
    admin.flush(null);
  });
});
