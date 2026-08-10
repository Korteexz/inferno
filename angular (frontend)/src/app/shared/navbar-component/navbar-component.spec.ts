import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, type UsuarioAutenticado } from '../../core/services/auth-service';
import { NavbarComponent } from './navbar-component';

describe('NavbarComponent', () => {
  beforeEach(async () => {
    const usuario = signal<UsuarioAutenticado | null>({
      id: 3,
      nome: 'Artista A',
      email: 'artista.a@exemplo.com',
      telefone: '21999999999',
      perfil: 'TATUADOR',
    });

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarioAtual: usuario.asReadonly(),
            estaAutenticado: computed(() => usuario() !== null),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('deve direcionar Minha conta para o dashboard do tatuador', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();

    const linkMinhaConta = fixture.nativeElement.querySelector(
      '.navbar__actions a',
    ) as HTMLAnchorElement;

    expect(linkMinhaConta.getAttribute('href')).toBe('/tatuador/perfil');
  });
});
