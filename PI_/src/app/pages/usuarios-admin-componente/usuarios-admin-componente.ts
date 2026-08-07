import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UsuarioService } from '../../core/services/usuario-service';
import type { UsuarioResumo } from '../../models/usuario';

@Component({
  selector: 'app-usuarios-admin-componente',
  imports: [RouterLink],
  templateUrl: './usuarios-admin-componente.html',
  styleUrl: './usuarios-admin-componente.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuariosAdminComponente {
  private readonly usuarioService = inject(UsuarioService);
  private readonly usuariosState = signal<readonly UsuarioResumo[]>([]);
  private readonly idsAtualizandoState = signal<readonly number[]>([]);
  private readonly mensagemErroState = signal<string | null>(null);

  protected readonly usuarios = this.usuariosState.asReadonly();
  protected readonly idsAtualizando = this.idsAtualizandoState.asReadonly();
  protected readonly mensagemErro = this.mensagemErroState.asReadonly();

  constructor() {
    this.usuarioService.listar().subscribe({
      next: (usuarios) => this.usuariosState.set(usuarios),
      error: () => {
        this.usuariosState.set([]);
        this.mensagemErroState.set('Não foi possível carregar os usuários. Tente novamente.');
      },
    });
  }

  protected promoverParaTatuador(usuario: UsuarioResumo): void {
    if (usuario.perfil !== 'CLIENTE' || this.estaAtualizando(usuario.id)) return;

    this.mensagemErroState.set(null);
    this.idsAtualizandoState.update((ids) => [...ids, usuario.id]);

    this.usuarioService.promoverParaTatuador(usuario.id).subscribe({
      next: (usuarioAtualizado) => {
        this.usuariosState.update((usuarios) =>
          usuarios.map((item) => (item.id === usuarioAtualizado.id ? usuarioAtualizado : item)),
        );
        this.finalizarAtualizacao(usuario.id);
      },
      error: () => {
        this.mensagemErroState.set('Não foi possível promover o cliente. Tente novamente.');
        this.finalizarAtualizacao(usuario.id);
      },
    });
  }

  protected estaAtualizando(id: number): boolean {
    return this.idsAtualizando().includes(id);
  }

  protected rotuloPerfil(perfil: UsuarioResumo['perfil']): string {
    if (perfil === 'TATUADOR') return 'Tatuador';
    if (perfil === 'ADMIN') return 'Administrador';
    return 'Cliente';
  }

  private finalizarAtualizacao(id: number): void {
    this.idsAtualizandoState.update((ids) => ids.filter((itemId) => itemId !== id));
  }
}
