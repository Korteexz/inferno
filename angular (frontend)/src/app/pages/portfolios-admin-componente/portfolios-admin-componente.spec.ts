import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { PortfoliosAdminComponente } from './portfolios-admin-componente';

const portfoliosUrl = `${environment.apiBaseUrl}/api/portfolios`;
const trabalho = {
  id: 31,
  tatuadorId: 4,
  titulo: 'Trabalho real',
  artista: 'Artista Real',
  estilo: 'Blackwork',
  imagemUrl: '/uploads/portfolios/trabalho.png',
  descricao: 'Descrição persistida',
  dataPublicacao: '2026-08-07',
};

describe('PortfoliosAdminComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortfoliosAdminComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    httpTesting.verify();
  });

  it('deve listar trabalhos reais e cancelar a exclusão sem chamar a API', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const fixture = TestBed.createComponent(PortfoliosAdminComponente);
    fixture.detectChanges();
    httpTesting.expectOne(portfoliosUrl).flush([trabalho]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.portfolio-grid button') as HTMLButtonElement).click();

    expect(window.confirm).toHaveBeenCalledWith('Você deseja excluir este trabalho?');
    expect(httpTesting.match(`${portfoliosUrl}/31`)).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Descrição persistida');
  });

  it('deve excluir como Admin e retirar o item da tela após confirmação', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = TestBed.createComponent(PortfoliosAdminComponente);
    fixture.detectChanges();
    httpTesting.expectOne(portfoliosUrl).flush([trabalho]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.portfolio-grid button') as HTMLButtonElement).click();
    const request = httpTesting.expectOne(`${portfoliosUrl}/31`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Descrição persistida');
  });
});
