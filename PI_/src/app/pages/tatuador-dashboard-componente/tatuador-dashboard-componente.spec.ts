import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AuthService, type UsuarioAutenticado } from '../../core/services/auth-service';
import { environment } from '../../../environments/environment';
import { TatuadorDashboardComponente } from './tatuador-dashboard-componente';

const agendaUrl = `${environment.apiBaseUrl}/api/agendamentos/tatuador/meus`;
const perfilUrl = `${environment.apiBaseUrl}/api/tatuadores/me`;
const portfolioUrl = `${environment.apiBaseUrl}/api/portfolios/meus`;

describe('TatuadorDashboardComponente', () => {
  let httpTesting: HttpTestingController;
  let logout: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const usuario = signal<UsuarioAutenticado | null>({
      id: 3,
      nome: 'Artista A',
      email: 'artista.a@exemplo.com',
      telefone: '21999999999',
      perfil: 'TATUADOR',
    });
    logout = vi.fn();

    await TestBed.configureTestingModule({
      imports: [TatuadorDashboardComponente],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: usuario.asReadonly(),
            logout,
          },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve mostrar os dados e agendamentos retornados para o tatuador', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();

    responderDadosBase(httpTesting, [
      {
        id: 1,
        cliente: 'Cliente A',
        artista: 'Artista A',
        data: '31/08/2026',
        horario: '10:00',
        status: 'Confirmado',
        projeto: 'Projeto floral',
      },
    ]);
    fixture.detectChanges();

    const conteudo = fixture.nativeElement.textContent as string;
    expect(conteudo).toContain('Artista A');
    expect(conteudo).toContain('artista.a@exemplo.com');
    expect(conteudo).toContain('Cliente A');
    expect(conteudo).toContain('31/08/2026');
    expect(conteudo).toContain('10:00');
    expect(conteudo).toContain('Confirmado');
  });

  it('deve informar quando o tatuador não possui agendamentos', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();

    responderDadosBase(httpTesting);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum agendamento encontrado.');
  });

  it('deve direcionar Meus agendamentos para a rota exclusiva do tatuador', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('.artist-nav a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/tatuador/agendamentos');
  });

  it('deve encerrar a sessão e voltar ao início', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting);
    fixture.detectChanges();

    const botaoSair = fixture.nativeElement.querySelector(
      '.dashboard-header button',
    ) as HTMLButtonElement;
    botaoSair.click();

    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('deve manter as iniciais sem foto e atualizar o avatar depois do upload', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.avatar')?.textContent).toContain('AA');

    const input = fixture.nativeElement.querySelector('#foto-perfil') as HTMLInputElement;
    const foto = new File(['imagem'], 'perfil.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { configurable: true, value: [foto] });
    input.dispatchEvent(new Event('change', { bubbles: true }));

    const request = httpTesting.expectOne(`${perfilUrl}/foto`);
    expect(request.request.method).toBe('PUT');
    expect((request.request.body as FormData).get('foto')).toBe(foto);
    request.flush({ ...perfilSemFoto, fotoUrl: '/uploads/perfis/nova.png' });
    fixture.detectChanges();

    const avatar = fixture.nativeElement.querySelector('.avatar') as HTMLImageElement;
    expect(avatar.src).toBe(`${environment.apiBaseUrl}/uploads/perfis/nova.png`);
  });

  it('deve publicar um trabalho e atualizar a galeria sem recarregar', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.portfolio-panel header button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('.portfolio-form') as HTMLFormElement;
    const imagemInput = form.querySelector('input[type="file"]') as HTMLInputElement;
    const imagem = new File(['imagem'], 'trabalho.jpg', { type: 'image/jpeg' });
    Object.defineProperty(imagemInput, 'files', { configurable: true, value: [imagem] });
    imagemInput.dispatchEvent(new Event('change', { bubbles: true }));

    const descricao = form.querySelector('textarea') as HTMLTextAreaElement;
    descricao.value = 'Trabalho floral';
    descricao.dispatchEvent(new Event('input', { bubbles: true }));
    const data = form.querySelector('input[type="date"]') as HTMLInputElement;
    data.value = '2026-08-07';
    data.dispatchEvent(new Event('input', { bubbles: true }));
    const estilo = form.querySelector('select') as HTMLSelectElement;
    estilo.value = 'FINELINE';
    estilo.dispatchEvent(new Event('change', { bubbles: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const request = httpTesting.expectOne(portfolioUrl);
    expect(request.request.method).toBe('POST');
    expect((request.request.body as FormData).get('imagem')).toBe(imagem);
    expect((request.request.body as FormData).get('descricao')).toBe('Trabalho floral');
    expect((request.request.body as FormData).get('estilo')).toBe('FINELINE');
    request.flush(criarTrabalho(11));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.portfolio-grid')?.textContent).toContain(
      'Trabalho floral',
    );
  });

  it('não deve publicar um trabalho novo sem selecionar o estilo', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.portfolio-panel header button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('.portfolio-form') as HTMLFormElement;
    const imagemInput = form.querySelector('input[type="file"]') as HTMLInputElement;
    const imagem = new File(['imagem'], 'trabalho.jpg', { type: 'image/jpeg' });
    Object.defineProperty(imagemInput, 'files', { configurable: true, value: [imagem] });
    imagemInput.dispatchEvent(new Event('change', { bubbles: true }));
    const descricao = form.querySelector('textarea') as HTMLTextAreaElement;
    descricao.value = 'Trabalho sem estilo';
    descricao.dispatchEvent(new Event('input', { bubbles: true }));
    const data = form.querySelector('input[type="date"]') as HTMLInputElement;
    data.value = '2026-08-07';
    data.dispatchEvent(new Event('input', { bubbles: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(httpTesting.match(portfolioUrl)).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain(
      'Preencha imagem, estilo, descrição e data.',
    );
  });

  it('deve cancelar ou confirmar a exclusão antes de alterar a galeria', () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    responderDadosBase(httpTesting, [], [criarTrabalho(11)]);
    fixture.detectChanges();

    const botaoExcluir = () =>
      fixture.nativeElement.querySelector('.portfolio-grid button') as HTMLButtonElement;
    botaoExcluir().click();
    expect(httpTesting.match(`${portfolioUrl}/11`)).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Trabalho floral');

    botaoExcluir().click();
    expect(confirmar).toHaveBeenLastCalledWith('Você deseja excluir este trabalho?');
    const request = httpTesting.expectOne(`${portfolioUrl}/11`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Trabalho floral');
  });
});

const perfilSemFoto = {
  id: 3,
  nome: 'Artista A',
  estilo: 'Fine Line',
  biografia: 'Perfil persistido',
  fotoUrl: null,
  totalTrabalhos: 0,
  totalClientes: 0,
  totalAgendamentos: 0,
};

function criarTrabalho(id: number) {
  return {
    id,
    tatuadorId: 3,
    titulo: 'Trabalho floral',
    artista: 'Artista A',
    estilo: 'FINELINE' as const,
    imagemUrl: '/uploads/portfolios/trabalho.jpg',
    descricao: 'Trabalho floral',
    dataPublicacao: '2026-08-07',
  };
}

function responderDadosBase(
  httpTesting: HttpTestingController,
  agendamentos: readonly object[] = [],
  trabalhos: readonly object[] = [],
): void {
  const agendaRequest = httpTesting.expectOne(agendaUrl);
  expect(agendaRequest.request.method).toBe('GET');
  agendaRequest.flush(agendamentos);
  httpTesting.expectOne(perfilUrl).flush(perfilSemFoto);
  httpTesting.expectOne(portfolioUrl).flush(trabalhos);
}
