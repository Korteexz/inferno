import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, forkJoin, of, switchMap } from 'rxjs';
import { HeaderComponent } from '../../shared/header-component/header-component';
import { ImagemApiPipe } from '../../shared/imagem-api-pipe/imagem-api-pipe';
import { AgendamentoService } from '../../core/services/agendamento-service';
import { AuthService } from '../../core/services/auth-service';
import { CatalogoService } from '../../core/services/catalogo-service';
import type {
  ArtistaCatalogo,
  FlashTattoo,
  NovoAgendamentoPayload,
  TrabalhoPortfolio,
  UltimoAgendamentoResumo,
} from '../../models/catalogo';

type OpcaoAgendamento = 'portfolio' | 'referencia';
type OrigemAgendamento = 'generico' | 'portfolio' | 'tatuador' | 'flash';
type EtapaAgendamento = 0 | 1 | 2 | 3;

interface EtapaVisivel {
  readonly id: EtapaAgendamento;
  readonly nome: string;
}

@Component({
  selector: 'app-agendamento-componente',
  imports: [RouterLink, HeaderComponent, ImagemApiPipe],
  templateUrl: './agendamento-componente.html',
  styleUrl: './agendamento-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendamentoComponente implements OnInit {
  private readonly tamanhoMaximoImagem = 50 * 1024 * 1024;
  private readonly nomesEtapas: Record<EtapaAgendamento, string> = {
    0: 'Projeto',
    1: 'Tatuador',
    2: 'Data e horário',
    3: 'Confirmação',
  };
  protected readonly horarios = [
    '09:00',
    '10:00',
    '11:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ] as const;

  private readonly catalogoService = inject(CatalogoService);
  private readonly agendamentoService = inject(AgendamentoService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private agendamentoSalvo = false;
  private salvandoAgendamento = false;

  protected readonly artistas = signal<readonly ArtistaCatalogo[]>([]);
  protected readonly trabalhosPortfolio = signal<readonly TrabalhoPortfolio[]>([]);
  protected readonly flashTattoos = this.catalogoService.listarFlashTattoos();
  protected readonly carregandoCatalogo = signal(true);
  protected readonly erroCatalogo = signal('');

  protected readonly origem = signal<OrigemAgendamento>('generico');
  protected readonly etapasDisponiveis = signal<readonly EtapaAgendamento[]>([0, 1, 2, 3]);
  protected readonly etapa = signal<EtapaAgendamento>(0);
  protected readonly opcao = signal<OpcaoAgendamento | null>(null);
  protected readonly portfolioSelecionado = signal<TrabalhoPortfolio | null>(null);
  protected readonly flashSelecionada = signal<FlashTattoo | null>(null);
  protected readonly descricaoReferencia = signal('');
  protected readonly imagemReferencia = signal<File | null>(null);
  protected readonly previewImagemReferencia = signal('');
  protected readonly erroImagemReferencia = signal('');
  protected readonly avisoImagemReferencia = signal('');
  protected readonly artistaId = signal<number | null>(null);
  protected readonly data = signal('');
  protected readonly horario = signal('');
  protected readonly erroAgendamento = signal('');
  protected readonly dataMinima = new Date().toISOString().slice(0, 10);
  protected readonly artistaSelecionado = computed(() =>
    this.artistas().find((artista) => artista.id === this.artistaId()),
  );
  protected readonly etapasVisiveis = computed<readonly EtapaVisivel[]>(() =>
    this.etapasDisponiveis().map((id) => ({ id, nome: this.nomesEtapas[id] })),
  );
  protected readonly indiceEtapaAtual = computed(() =>
    this.etapasDisponiveis().indexOf(this.etapa()),
  );
  protected readonly resumoAgendamento = computed<UltimoAgendamentoResumo>(() => {
    const artista = this.artistaSelecionado();

    return {
      artista: artista?.nome ?? '',
      data: this.formatarData(this.data()),
      horario: this.horario(),
      projeto: this.descricaoProjeto(),
    };
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.revogarPreviewImagem());
  }

  ngOnInit(): void {
    combineLatest([
      this.route.queryParamMap,
      forkJoin({
        artistas: this.catalogoService.listarArtistas(),
        trabalhos: this.catalogoService.listarTrabalhosPortfolio(),
      }),
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([queryParams, catalogo]) => {
          this.artistas.set(catalogo.artistas);
          this.trabalhosPortfolio.set(catalogo.trabalhos);
          this.carregandoCatalogo.set(false);
          this.reiniciarEstado();
          this.aplicarContexto(queryParams);
        },
        error: () => {
          this.erroCatalogo.set('Não foi possível carregar tatuadores e portfólios.');
          this.carregandoCatalogo.set(false);
        },
      });
  }

  protected podeAvancar(): boolean {
    if (this.etapa() === 0) {
      if (this.opcao() === null) return false;
      if (this.opcao() === 'referencia') return Boolean(this.descricaoReferencia().trim());
      return true;
    }
    if (this.etapa() === 1) return this.artistaId() !== null;
    if (this.etapa() === 2) return Boolean(this.data() && this.horario());
    return true;
  }

  protected avancar(): void {
    if (!this.podeAvancar()) return;

    const proximaEtapa = this.etapaAdjacente(1);

    if (this.etapa() === 2 && proximaEtapa === 3 && !this.agendamentoSalvo) {
      this.salvarAgendamento();
      return;
    }

    if (proximaEtapa !== null) this.etapa.set(proximaEtapa);
  }

  protected voltar(): void {
    const etapaAnterior = this.etapaAdjacente(-1);

    if (etapaAnterior !== null) this.etapa.set(etapaAnterior);
  }

  protected podeVoltar(): boolean {
    return this.indiceEtapaAtual() > 0;
  }

  private salvarAgendamento(): void {
    if (this.salvandoAgendamento) return;

    const resumo = this.resumoAgendamento();
    const payload: NovoAgendamentoPayload = {
      cliente: this.authService.usuarioAtual()?.nome ?? 'Cliente',
      artista: resumo.artista,
      data: resumo.data,
      horario: resumo.horario,
      status: 'Pendente',
      projeto: resumo.projeto,
    };

    this.salvandoAgendamento = true;
    this.erroAgendamento.set('');

    this.agendamentoService
      .cadastrarAgendamento(payload)
      .pipe(
        switchMap((agendamentoCriado) => {
          this.agendamentoSalvo = true;
          const imagem = this.imagemReferencia();
          if (!imagem) return of(agendamentoCriado);

          return this.agendamentoService
            .enviarImagemReferencia(agendamentoCriado.id, imagem)
            .pipe(
              catchError(() => {
                this.avisoImagemReferencia.set(
                  'O agendamento foi criado, mas não foi possível enviar a imagem de referência.',
                );
                return of(agendamentoCriado);
              }),
            );
        }),
      )
      .subscribe({
      next: () => {
        this.salvandoAgendamento = false;
        this.etapa.set(3);
      },
      error: () => {
        this.salvandoAgendamento = false;
        this.erroAgendamento.set('Não foi possível enviar o agendamento. Tente novamente.');
      },
      });
  }

  protected novoAgendamento(): void {
    this.reiniciarEstado();

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true,
    });
  }

  private reiniciarEstado(): void {
    this.origem.set('generico');
    this.etapasDisponiveis.set([0, 1, 2, 3]);
    this.etapa.set(0);
    this.opcao.set(null);
    this.portfolioSelecionado.set(null);
    this.flashSelecionada.set(null);
    this.descricaoReferencia.set('');
    this.removerImagemReferencia();
    this.avisoImagemReferencia.set('');
    this.artistaId.set(null);
    this.data.set('');
    this.horario.set('');
    this.agendamentoSalvo = false;
    this.salvandoAgendamento = false;
    this.erroAgendamento.set('');
  }

  protected atualizarData(event: Event): void {
    this.data.set((event.target as HTMLInputElement).value);
  }

  protected atualizarDescricao(event: Event): void {
    this.descricaoReferencia.set((event.target as HTMLTextAreaElement).value);
  }

  protected selecionarOpcao(opcao: OpcaoAgendamento): void {
    this.opcao.set(opcao);
    if (opcao === 'portfolio') this.removerImagemReferencia();
  }

  protected atualizarImagemReferencia(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivos = input.files;

    if (!arquivos || arquivos.length === 0) {
      this.removerImagemReferencia(input);
      return;
    }
    if (arquivos.length !== 1) {
      this.erroImagemReferencia.set('Selecione somente uma imagem de referência.');
      input.value = '';
      return;
    }

    const imagem = arquivos[0];
    const erro = this.validarImagemReferencia(imagem);
    if (erro) {
      this.erroImagemReferencia.set(erro);
      input.value = '';
      return;
    }

    this.revogarPreviewImagem();
    this.imagemReferencia.set(imagem);
    this.previewImagemReferencia.set(URL.createObjectURL(imagem));
    this.erroImagemReferencia.set('');
  }

  protected removerImagemReferencia(input?: HTMLInputElement): void {
    this.revogarPreviewImagem();
    this.imagemReferencia.set(null);
    this.erroImagemReferencia.set('');
    if (input) input.value = '';
  }

  private aplicarContexto(queryParams: ParamMap): void {
    const origem = queryParams.get('origem');

    if (origem === 'portfolio') {
      this.aplicarContextoPortfolio(queryParams);
      return;
    }

    if (origem === 'tatuador') {
      this.aplicarContextoTatuador(queryParams);
      return;
    }

    if (origem === 'flash') {
      this.aplicarContextoFlash(queryParams);
    }
  }

  private aplicarContextoPortfolio(queryParams: ParamMap): void {
    const portfolioId = this.lerId(queryParams.get('portfolioId'));
    const tatuadorId = this.lerId(queryParams.get('tatuadorId'));
    const portfolio = this.trabalhosPortfolio().find((item) => item.id === portfolioId);

    if (!portfolio) return;

    this.origem.set('portfolio');
    this.opcao.set('portfolio');
    this.portfolioSelecionado.set(portfolio);

    const artistaInformado = this.artistas().find(
      (artista) => artista.id === tatuadorId && artista.nome === portfolio.artista,
    );
    const artistaDoPortfolio =
      artistaInformado ?? this.artistas().find((artista) => artista.nome === portfolio.artista);

    if (artistaDoPortfolio) {
      this.artistaId.set(artistaDoPortfolio.id);
      this.etapasDisponiveis.set([2, 3]);
      this.etapa.set(2);
      return;
    }

    this.etapasDisponiveis.set([1, 2, 3]);
    this.etapa.set(1);
  }

  private aplicarContextoTatuador(queryParams: ParamMap): void {
    const tatuadorId = this.lerId(queryParams.get('tatuadorId'));
    const artista = this.artistas().find((item) => item.id === tatuadorId);

    if (!artista) return;

    this.origem.set('tatuador');
    this.opcao.set('referencia');
    this.artistaId.set(artista.id);
    this.etapasDisponiveis.set([0, 2, 3]);
    this.etapa.set(0);
  }

  private aplicarContextoFlash(queryParams: ParamMap): void {
    const flashId = this.lerId(queryParams.get('flashId'));
    const flash = this.flashTattoos.find((item) => item.id === flashId);

    if (!flash) return;

    this.origem.set('flash');
    this.opcao.set('referencia');
    this.flashSelecionada.set(flash);
    this.descricaoReferencia.set(`Flash tattoo: ${flash.titulo}`);
    this.etapasDisponiveis.set([1, 2, 3]);
    this.etapa.set(1);
  }

  private etapaAdjacente(direcao: -1 | 1): EtapaAgendamento | null {
    const etapas = this.etapasDisponiveis();
    const indiceAtual = etapas.indexOf(this.etapa());

    return etapas[indiceAtual + direcao] ?? null;
  }

  private descricaoProjeto(): string {
    const portfolio = this.portfolioSelecionado();
    if (portfolio) return `Portfólio: ${portfolio.titulo} — ${portfolio.artista}`;

    const flash = this.flashSelecionada();
    if (flash) return `Flash tattoo: ${flash.titulo}`;

    const descricao = this.descricaoReferencia().trim();
    if (descricao) return `Referência própria: ${descricao}`;

    return this.opcao() === 'portfolio' ? 'Inspiração do portfólio' : 'Referência própria';
  }

  private validarImagemReferencia(imagem: File): string {
    if (imagem.size <= 0) return 'A imagem de referência não pode estar vazia.';
    if (imagem.size > this.tamanhoMaximoImagem) {
      return 'A imagem de referência deve ter no máximo 50 MB.';
    }

    const extensao = imagem.name.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1];
    const mimePorExtensao: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    };
    if (!extensao) return 'Use uma imagem JPG, JPEG, PNG ou WEBP.';
    if (mimePorExtensao[extensao] !== imagem.type.toLowerCase()) {
      return 'O tipo do arquivo não corresponde à extensão da imagem.';
    }

    return '';
  }

  private revogarPreviewImagem(): void {
    const preview = this.previewImagemReferencia();
    if (preview) URL.revokeObjectURL(preview);
    this.previewImagemReferencia.set('');
  }

  private lerId(valor: string | null): number | null {
    if (!valor || !/^\d+$/.test(valor)) return null;

    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private formatarData(data: string): string {
    const resultado = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);

    return resultado ? `${resultado[3]}/${resultado[2]}/${resultado[1]}` : data;
  }
}
