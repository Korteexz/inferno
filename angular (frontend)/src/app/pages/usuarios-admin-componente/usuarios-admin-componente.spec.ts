import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { UsuariosAdminComponente } from './usuarios-admin-componente';

const apiUrl = `${environment.apiBaseUrl}/api/usuarios`;

describe('UsuariosAdminComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsuariosAdminComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve identificar clientes, tatuadores e administradores', () => {
    const fixture = TestBed.createComponent(UsuariosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      { id: 1, nome: 'Cliente', email: 'cliente@exemplo.com', perfil: 'CLIENTE' },
      { id: 2, nome: 'Tatuador', email: 'tatuador@exemplo.com', perfil: 'TATUADOR' },
      { id: 3, nome: 'Admin', email: 'admin@exemplo.com', perfil: 'ADMIN' },
    ]);
    fixture.detectChanges();

    const tabela = fixture.nativeElement.querySelector('table') as HTMLElement;
    expect(tabela.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(tabela.textContent).toContain('Cliente');
    expect(tabela.textContent).toContain('Já é tatuador');
    expect(tabela.textContent).toContain('Administrador');
    expect(tabela.querySelectorAll('.promote-button')).toHaveLength(1);
  });

  it('deve atualizar somente o cliente promovido com a resposta do backend', () => {
    const fixture = TestBed.createComponent(UsuariosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      { id: 1, nome: 'Cliente', email: 'cliente@exemplo.com', perfil: 'CLIENTE' },
      { id: 2, nome: 'Tatuador', email: 'tatuador@exemplo.com', perfil: 'TATUADOR' },
    ]);
    fixture.detectChanges();

    const botao = fixture.nativeElement.querySelector('.promote-button') as HTMLButtonElement;
    botao.click();
    fixture.detectChanges();

    const request = httpTesting.expectOne(`${apiUrl}/1/tatuador`);
    expect(request.request.method).toBe('PATCH');
    expect(botao.disabled).toBe(true);
    request.flush({
      id: 1,
      nome: 'Cliente',
      email: 'cliente@exemplo.com',
      perfil: 'TATUADOR',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.promote-button')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Já é tatuador');
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('deve manter o cliente e mostrar erro quando a promocao falhar', () => {
    const fixture = TestBed.createComponent(UsuariosAdminComponente);
    httpTesting.expectOne(apiUrl).flush([
      { id: 1, nome: 'Cliente', email: 'cliente@exemplo.com', perfil: 'CLIENTE' },
    ]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.promote-button') as HTMLButtonElement).click();
    httpTesting.expectOne(`${apiUrl}/1/tatuador`).flush(
      { message: 'Erro' },
      { status: 500, statusText: 'Internal Server Error' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.promote-button')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível promover o cliente.');
  });
});
