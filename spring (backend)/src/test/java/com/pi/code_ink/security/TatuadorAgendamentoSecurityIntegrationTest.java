package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class TatuadorAgendamentoSecurityIntegrationTest {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
        agendamentoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    @Test
    void tatuadorDeveFazerLoginEReceberSomenteOsPropriosAgendamentos() throws Exception {
        criarUsuario("Artista A", "artista.a@exemplo.com", Role.TATUADOR);
        criarUsuario("Artista B", "artista.b@exemplo.com", Role.TATUADOR);
        agendamentoRepository.save(criarAgendamento("Cliente 1", "Artista A", "Pendente"));
        agendamentoRepository.save(criarAgendamento("Cliente 2", "Artista A", "Confirmado"));
        agendamentoRepository.save(criarAgendamento("Cliente 3", "Artista B", "Cancelado"));

        String tokenArtistaA = fazerLogin("artista.a@exemplo.com", "TATUADOR");
        String resposta = mockMvc.perform(get("/api/agendamentos/tatuador/meus")
                        .header("Authorization", "Bearer " + tokenArtistaA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode agendamentos = objectMapper.readTree(resposta);
        assertTrue(agendamentos.isArray());
        agendamentos.forEach(item -> assertEquals("Artista A", item.get("artista").asText()));

        String tokenArtistaB = fazerLogin("artista.b@exemplo.com", "TATUADOR");
        mockMvc.perform(get("/api/agendamentos/tatuador/meus")
                        .header("Authorization", "Bearer " + tokenArtistaB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].artista").value("Artista B"));
    }

    @Test
    void clienteNaoDeveAcessarAgendaDoTatuadorEContinuaAcessandoAPropriaAgenda() throws Exception {
        criarUsuario("Cliente A", "cliente.a@exemplo.com", Role.CLIENTE);
        agendamentoRepository.save(criarAgendamento("Cliente A", "Artista A", "Pendente"));
        String tokenCliente = fazerLogin("cliente.a@exemplo.com", "CLIENTE");

        mockMvc.perform(get("/api/agendamentos/tatuador/meus")
                        .header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/agendamentos/meus")
                        .header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].cliente").value("Cliente A"));
    }

    @Test
    void adminContinuaAcessandoAListagemAdministrativa() throws Exception {
        criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        agendamentoRepository.save(criarAgendamento("Cliente A", "Artista A", "Confirmado"));
        String tokenAdmin = fazerLogin("admin@exemplo.com", "ADMIN");

        mockMvc.perform(get("/api/agendamentos")
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/agendamentos/tatuador/meus")
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isForbidden());
    }

    private Usuario criarUsuario(String nome, String email, Role perfil) {
        return usuarioRepository.save(Usuario.builder()
                .nome(nome)
                .email(email)
                .telefone("21999999999")
                .senha(passwordEncoder.encode("SenhaSegura123"))
                .perfil(perfil)
                .build());
    }

    private Agendamento criarAgendamento(String cliente, String artista, String status) {
        return Agendamento.builder()
                .cliente(cliente)
                .artista(artista)
                .data("30/08/2026")
                .horario("14:00")
                .status(status)
                .projeto("Projeto Teste")
                .build();
    }

    private String fazerLogin(String email, String perfilEsperado) throws Exception {
        String resposta = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "senha": "SenhaSegura123"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value(perfilEsperado))
                .andReturn()
                .getResponse()
                .getContentAsString();

        return objectMapper.readTree(resposta).get("token").asText();
    }
}
