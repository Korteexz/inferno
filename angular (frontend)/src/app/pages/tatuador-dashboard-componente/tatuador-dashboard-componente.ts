import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AgendamentoService } from '../../core/services/agendamento-service';
import { AuthService } from '../../core/services/auth-service';
import { CatalogoService } from '../../core/services/catalogo-service';
import {
  ESTILOS_PORTFOLIO,
  rotuloEstiloPortfolio,
  type AgendamentoResumo,
  type ArtistaCatalogo,
  type EstiloPortfolio,
  type TrabalhoPortfolio,
} from '../../models/catalogo';
import { ImagemApiPipe } from '../../shared/imagem-api-pipe/imagem-api-pipe';

@Component({
  selector: 'app-tatuador-dashboard-componente',
  imports: [RouterLink, ImagemApiPipe],
  templateUrl: './tatuador-dashboard-componente.html',
  styleUrl: './tatuador-dashboard-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TatuadorDashboardComponente {
  private readonly router = inject(Router);
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly catalogoService = inject(CatalogoService);
  private readonly agendamentosState = signal<readonly AgendamentoResumo[]>([]);
  private readonly perfilState = signal<ArtistaCatalogo | null>(null);
  private readonly trabalhosState = signal<readonly TrabalhoPortfolio[]>([]);

  protected readonly authService = inject(AuthService);
  protected readonly agendamentos = this.agendamentosState.asReadonly();
  protected readonly perfil = this.perfilState.asReadonly();
  protected readonly trabalhos = this.trabalhosState.asReadonly();
  protected readonly carregando = signal(true);
  protected readonly mensagemErro = signal('');
  protected readonly carregandoPerfil = signal(true);
  protected readonly mensagemFoto = signal('');
  protected readonly enviandoFoto = signal(false);
  protected readonly carregandoPortfolio = signal(true);
  protected readonly mensagemPortfolio = signal('');
  protected readonly formularioPortfolioAberto = signal(false);
  protected readonly salvandoTrabalho = signal(false);
  protected readonly idExcluindo = signal<number | null>(null);
  protected readonly arquivoTrabalho = signal<File | null>(null);
  protected readonly descricaoTrabalho = signal('');
  protected readonly dataTrabalho = signal('');
  protected readonly estiloTrabalho = signal<EstiloPortfolio | ''>('');
  protected readonly estilosPortfolio = ESTILOS_PORTFOLIO;
  protected readonly rotuloEstilo = rotuloEstiloPortfolio;
  protected readonly dataMaxima = new Date().toISOString().slice(0, 10);
  protected readonly iniciais = computed(() =>
    (this.authService.usuarioAtual()?.nome ?? 'Tatuador')
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte.charAt(0))
      .join('')
      .toUpperCase(),
  );

  constructor() {
    this.agendamentoService.listarMeusComoTatuador().subscribe({
      next: (agendamentos) => {
        this.agendamentosState.set(agendamentos);
        this.carregando.set(false);
      },
      error: () => {
        this.mensagemErro.set('Não foi possível carregar seus agendamentos. Tente novamente.');
        this.carregando.set(false);
      },
    });

    this.catalogoService.buscarMeuPerfilDeTatuador().subscribe({
      next: (perfil) => {
        this.perfilState.set(perfil);
        this.carregandoPerfil.set(false);
      },
      error: () => {
        this.mensagemFoto.set('Não foi possível carregar a foto do perfil.');
        this.carregandoPerfil.set(false);
      },
    });

    this.catalogoService.listarMeuPortfolio().subscribe({
      next: (trabalhos) => {
        this.trabalhosState.set(trabalhos);
        this.carregandoPortfolio.set(false);
      },
      error: () => {
        this.mensagemPortfolio.set('Não foi possível carregar seu portfólio.');
        this.carregandoPortfolio.set(false);
      },
    });
  }

  protected selecionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const foto = input.files?.[0];
    if (!foto) return;

    const erro = this.validarImagem(foto);
    if (erro) {
      this.mensagemFoto.set(erro);
      input.value = '';
      return;
    }

    this.enviandoFoto.set(true);
    this.mensagemFoto.set('');
    this.catalogoService.atualizarMinhaFoto(foto).subscribe({
      next: (perfil) => {
        this.perfilState.set(perfil);
        this.mensagemFoto.set('Foto atualizada com sucesso.');
        this.enviandoFoto.set(false);
        input.value = '';
      },
      error: () => {
        this.mensagemFoto.set('Não foi possível atualizar a foto. Tente novamente.');
        this.enviandoFoto.set(false);
        input.value = '';
      },
    });
  }

  protected selecionarImagemTrabalho(event: Event): void {
    const input = event.target as HTMLInputElement;
    const imagem = input.files?.[0] ?? null;
    this.arquivoTrabalho.set(imagem);
    if (imagem) this.mensagemPortfolio.set(this.validarImagem(imagem));
  }

  protected atualizarDescricao(event: Event): void {
    this.descricaoTrabalho.set((event.target as HTMLTextAreaElement).value);
  }

  protected atualizarData(event: Event): void {
    this.dataTrabalho.set((event.target as HTMLInputElement).value);
  }

  protected atualizarEstilo(event: Event): void {
    const estilo = (event.target as HTMLSelectElement).value as EstiloPortfolio;
    this.estiloTrabalho.set(
      ESTILOS_PORTFOLIO.some((opcao) => opcao.valor === estilo) ? estilo : '',
    );
  }

  protected salvarTrabalho(): void {
    const imagem = this.arquivoTrabalho();
    const descricao = this.descricaoTrabalho().trim();
    const data = this.dataTrabalho();
    const estilo = this.estiloTrabalho();

    if (!imagem || !descricao || !data || !estilo) {
      this.mensagemPortfolio.set('Preencha imagem, estilo, descrição e data.');
      return;
    }

    const erroImagem = this.validarImagem(imagem);
    if (erroImagem) {
      this.mensagemPortfolio.set(erroImagem);
      return;
    }

    this.salvandoTrabalho.set(true);
    this.mensagemPortfolio.set('');
    this.catalogoService.criarMeuTrabalho(imagem, descricao, data, estilo).subscribe({
      next: (trabalho) => {
        this.trabalhosState.update((trabalhos) => [
          trabalho,
          ...trabalhos.filter((item) => item.id !== trabalho.id),
        ]);
        this.arquivoTrabalho.set(null);
        this.descricaoTrabalho.set('');
        this.dataTrabalho.set('');
        this.estiloTrabalho.set('');
        this.formularioPortfolioAberto.set(false);
        this.mensagemPortfolio.set('Trabalho publicado com sucesso.');
        this.salvandoTrabalho.set(false);
      },
      error: () => {
        this.mensagemPortfolio.set('Não foi possível publicar o trabalho. Tente novamente.');
        this.salvandoTrabalho.set(false);
      },
    });
  }

  protected excluirTrabalho(trabalho: TrabalhoPortfolio): void {
    if (!window.confirm('Você deseja excluir este trabalho?')) return;

    this.idExcluindo.set(trabalho.id);
    this.mensagemPortfolio.set('');
    this.catalogoService.deletarMeuTrabalho(trabalho.id).subscribe({
      next: () => {
        this.trabalhosState.update((trabalhos) =>
          trabalhos.filter((item) => item.id !== trabalho.id),
        );
        this.idExcluindo.set(null);
      },
      error: () => {
        this.mensagemPortfolio.set('Não foi possível excluir o trabalho. Tente novamente.');
        this.idExcluindo.set(null);
      },
    });
  }

  protected sair(): void {
    this.authService.logout();
    void this.router.navigate(['/']);
  }

  private validarImagem(arquivo: File): string {
    if (!['image/jpeg', 'image/png'].includes(arquivo.type)) {
      return 'Use uma imagem JPEG ou PNG.';
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      return 'A imagem deve ter no máximo 5 MB.';
    }
    return '';
  }
}
