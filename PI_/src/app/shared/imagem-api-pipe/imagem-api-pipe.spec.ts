import { environment } from '../../../environments/environment';
import { ImagemApiPipe } from './imagem-api-pipe';

describe('ImagemApiPipe', () => {
  const pipe = new ImagemApiPipe();

  it('deve apontar uploads relativos para o backend', () => {
    expect(pipe.transform('/uploads/perfis/foto.png')).toBe(
      `${environment.apiBaseUrl}/uploads/perfis/foto.png`,
    );
  });

  it('deve preservar URLs absolutas e imagens locais incorporadas', () => {
    expect(pipe.transform('https://cdn.exemplo.com/foto.png')).toBe(
      'https://cdn.exemplo.com/foto.png',
    );
    expect(pipe.transform('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(pipe.transform('/images/portfolio/existente.png')).toBe(
      '/images/portfolio/existente.png',
    );
  });
});
