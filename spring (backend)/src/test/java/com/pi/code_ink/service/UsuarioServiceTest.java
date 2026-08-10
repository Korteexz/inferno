package com.pi.code_ink.service;

import com.pi.code_ink.dto.UsuarioResponse;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.BusinessException;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.UsuarioMapper;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UsuarioServiceTest {

    private UsuarioRepository usuarioRepository;
    private UsuarioService usuarioService;

    @BeforeEach
    void setUp() {
        usuarioRepository = mock(UsuarioRepository.class);
        usuarioService = new UsuarioService(usuarioRepository, new UsuarioMapper());
    }

    @Test
    void deveListarUsuariosComSeusPerfisSemExporSenha() {
        when(usuarioRepository.findAll()).thenReturn(List.of(
                criarUsuario(1L, "Cliente", "cliente@exemplo.com", Role.CLIENTE),
                criarUsuario(2L, "Tatuador", "tatuador@exemplo.com", Role.TATUADOR),
                criarUsuario(3L, "Admin", "admin@exemplo.com", Role.ADMIN)
        ));

        List<UsuarioResponse> resposta = usuarioService.listarTodos();

        assertEquals(3, resposta.size());
        assertEquals(List.of(Role.CLIENTE, Role.TATUADOR, Role.ADMIN),
                resposta.stream().map(UsuarioResponse::getPerfil).toList());
    }

    @Test
    void devePromoverClienteParaTatuador() {
        Usuario cliente = criarUsuario(1L, "Cliente", "cliente@exemplo.com", Role.CLIENTE);
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(cliente));
        when(usuarioRepository.save(cliente)).thenReturn(cliente);

        UsuarioResponse resposta = usuarioService.promoverParaTatuador(1L);

        assertEquals(Role.TATUADOR, resposta.getPerfil());
        assertEquals(Role.TATUADOR, cliente.getPerfil());
        verify(usuarioRepository).save(cliente);
    }

    @Test
    void deveRejeitarPromocaoDeUsuarioQueNaoSejaCliente() {
        Usuario tatuador = criarUsuario(2L, "Tatuador", "tatuador@exemplo.com", Role.TATUADOR);
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(tatuador));

        assertThrows(BusinessException.class, () -> usuarioService.promoverParaTatuador(2L));

        verify(usuarioRepository, never()).save(tatuador);
    }

    @Test
    void deveRetornarNotFoundQuandoUsuarioNaoExistir() {
        when(usuarioRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> usuarioService.promoverParaTatuador(99L));
    }

    private Usuario criarUsuario(Long id, String nome, String email, Role perfil) {
        return Usuario.builder()
                .id(id)
                .nome(nome)
                .email(email)
                .telefone("21999999999")
                .senha("hash-nao-exposto")
                .perfil(perfil)
                .build();
    }
}
