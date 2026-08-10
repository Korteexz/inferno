import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import type { UsuarioResumo } from '../../models/usuario';
import { UsuarioService } from './usuario-service';

const apiUrl = `${environment.apiBaseUrl}/api/usuarios`;

describe('UsuarioService', () => {
  let service: UsuarioService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(UsuarioService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('deve listar usuarios reais com seus perfis', () => {
    let usuarios: UsuarioResumo[] | undefined;
    service.listar().subscribe((resultado) => (usuarios = resultado));

    const request = httpTesting.expectOne(apiUrl);
    expect(request.request.method).toBe('GET');
    request.flush([
      { id: 1, nome: 'Cliente', email: 'cliente@exemplo.com', perfil: 'CLIENTE' },
      { id: 2, nome: 'Tatuador', email: 'tatuador@exemplo.com', perfil: 'TATUADOR' },
    ]);

    expect(usuarios?.map((usuario) => usuario.perfil)).toEqual(['CLIENTE', 'TATUADOR']);
  });

  it('deve promover um cliente pela API administrativa', () => {
    let usuarioAtualizado: UsuarioResumo | undefined;
    service.promoverParaTatuador(7).subscribe((resultado) => (usuarioAtualizado = resultado));

    const request = httpTesting.expectOne(`${apiUrl}/7/tatuador`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({});
    request.flush({
      id: 7,
      nome: 'Cliente',
      email: 'cliente@exemplo.com',
      perfil: 'TATUADOR',
    });

    expect(usuarioAtualizado?.perfil).toBe('TATUADOR');
  });
});
