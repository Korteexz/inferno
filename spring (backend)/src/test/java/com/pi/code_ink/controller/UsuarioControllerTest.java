package com.pi.code_ink.controller;

import com.pi.code_ink.dto.UsuarioResponse;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.GlobalExceptionHandler;
import com.pi.code_ink.service.UsuarioService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UsuarioControllerTest {

    private UsuarioService usuarioService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        usuarioService = mock(UsuarioService.class);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new UsuarioController(usuarioService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void deveListarUsuariosComPerfil() throws Exception {
        when(usuarioService.listarTodos()).thenReturn(List.of(
                usuario(1L, "Cliente", "cliente@exemplo.com", Role.CLIENTE),
                usuario(2L, "Tatuador", "tatuador@exemplo.com", Role.TATUADOR)
        ));

        mockMvc.perform(get("/api/usuarios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].perfil").value("CLIENTE"))
                .andExpect(jsonPath("$[1].perfil").value("TATUADOR"))
                .andExpect(jsonPath("$[0].senha").doesNotExist());
    }

    @Test
    void devePromoverClienteParaTatuador() throws Exception {
        when(usuarioService.promoverParaTatuador(1L))
                .thenReturn(usuario(1L, "Cliente", "cliente@exemplo.com", Role.TATUADOR));

        mockMvc.perform(patch("/api/usuarios/1/tatuador"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.perfil").value("TATUADOR"));

        verify(usuarioService).promoverParaTatuador(1L);
    }

    private UsuarioResponse usuario(Long id, String nome, String email, Role perfil) {
        return UsuarioResponse.builder()
                .id(id)
                .nome(nome)
                .email(email)
                .perfil(perfil)
                .build();
    }
}
