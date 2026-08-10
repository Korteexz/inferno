import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import type { ArtistaCatalogo } from '../../models/catalogo';
import { ArtistCardComponent } from './artist-card-component';

const artista: ArtistaCatalogo = {
  id: 7,
  nome: 'Ana Exemplo',
  estilo: 'Fine Line',
  biografia: 'Perfil público',
  fotoUrl: null,
  totalTrabalhos: 2,
  totalClientes: 1,
  totalAgendamentos: 3,
};

describe('ArtistCardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArtistCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve mostrar iniciais quando não houver foto', () => {
    const fixture = TestBed.createComponent(ArtistCardComponent);
    fixture.componentRef.setInput('artista', artista);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.artist-card__photo span')?.textContent).toContain(
      'AN',
    );
    expect(fixture.nativeElement.querySelector('.artist-card__photo img')).toBeNull();
  });

  it('deve mostrar a foto real retornada pelo backend', () => {
    const fixture = TestBed.createComponent(ArtistCardComponent);
    fixture.componentRef.setInput('artista', {
      ...artista,
      fotoUrl: '/uploads/perfis/ana.png',
    });
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('.artist-card__photo img') as HTMLImageElement).src).toBe(
      `${environment.apiBaseUrl}/uploads/perfis/ana.png`,
    );
  });
});
