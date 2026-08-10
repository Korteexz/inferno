import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LoginComponente } from './login-componente';

describe('LoginComponente', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponente],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('deve alternar a visibilidade da senha e seus atributos acessíveis', () => {
    const fixture = TestBed.createComponent(LoginComponente);
    fixture.detectChanges();

    const campoSenha = fixture.nativeElement.querySelector(
      'input[formControlName="senha"]',
    ) as HTMLInputElement;
    const botaoSenha = fixture.nativeElement.querySelector(
      '.password-field button',
    ) as HTMLButtonElement;

    expect(campoSenha.type).toBe('password');
    expect(botaoSenha.getAttribute('aria-label')).toBe('Mostrar senha');
    expect(botaoSenha.getAttribute('aria-pressed')).toBe('false');

    botaoSenha.click();
    fixture.detectChanges();

    expect(campoSenha.type).toBe('text');
    expect(botaoSenha.getAttribute('aria-label')).toBe('Ocultar senha');
    expect(botaoSenha.getAttribute('aria-pressed')).toBe('true');
  });

  it('deve direcionar o tatuador autenticado para sua área', () => {
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponente);
    fixture.detectChanges();

    const email = fixture.nativeElement.querySelector(
      'input[formControlName="email"]',
    ) as HTMLInputElement;
    const senha = fixture.nativeElement.querySelector(
      'input[formControlName="senha"]',
    ) as HTMLInputElement;

    email.value = 'artista.a@exemplo.com';
    email.dispatchEvent(new Event('input'));
    senha.value = 'SenhaSegura123';
    senha.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    httpTesting.expectOne(`${environment.apiBaseUrl}/api/auth/login`).flush({
      token: 'jwt-tatuador',
      tipo: 'Bearer',
      usuarioId: 3,
      nome: 'Artista A',
      email: 'artista.a@exemplo.com',
      perfil: 'TATUADOR',
    });

    expect(navegar).toHaveBeenCalledWith('/tatuador/perfil');
  });
});
