import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AuthService, type UsuarioAutenticado } from '../../core/services/auth-service';
import { environment } from '../../../environments/environment';
import { TatuadorDashboardComponente } from './tatuador-dashboard-componente';

const agendaUrl = `${environment.apiBaseUrl}/api/agendamentos/tatuador/meus`;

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

    const request = httpTesting.expectOne(agendaUrl);
    expect(request.request.method).toBe('GET');
    request.flush([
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

    httpTesting.expectOne(agendaUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum agendamento encontrado.');
  });

  it('deve direcionar Meus agendamentos para a rota exclusiva do tatuador', () => {
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    httpTesting.expectOne(agendaUrl).flush([]);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('.artist-nav a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/tatuador/agendamentos');
  });

  it('deve encerrar a sessão e voltar ao início', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(TatuadorDashboardComponente);
    fixture.detectChanges();
    httpTesting.expectOne(agendaUrl).flush([]);
    fixture.detectChanges();

    const botaoSair = fixture.nativeElement.querySelector(
      '.dashboard-header button',
    ) as HTMLButtonElement;
    botaoSair.click();

    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/']);
  });
});
