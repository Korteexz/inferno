package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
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
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class UsuarioAdminSecurityIntegrationTest {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
        usuarioRepository.deleteAll();
    }

    @Test
    void adminDeveListarPromoverEUsuarioPromovidoDeveContinuarAutenticando() throws Exception {
        criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        Usuario cliente = criarUsuario("Cliente", "cliente@exemplo.com", Role.CLIENTE);
        criarUsuario("Tatuador", "tatuador@exemplo.com", Role.TATUADOR);
        String tokenAdmin = fazerLogin("admin@exemplo.com");

        mockMvc.perform(get("/api/usuarios")
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[?(@.email == 'cliente@exemplo.com')].perfil").value("CLIENTE"));

        mockMvc.perform(patch("/api/usuarios/{id}/tatuador", cliente.getId())
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("TATUADOR"));

        assertEquals(Role.TATUADOR, usuarioRepository.findById(cliente.getId()).orElseThrow().getPerfil());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "cliente@exemplo.com",
                                  "senha": "SenhaSegura123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("TATUADOR"));
    }

    @Test
    void clienteNaoDeveListarNemPromoverUsuarios() throws Exception {
        Usuario clienteA = criarUsuario("Cliente A", "cliente.a@exemplo.com", Role.CLIENTE);
        Usuario clienteB = criarUsuario("Cliente B", "cliente.b@exemplo.com", Role.CLIENTE);
        String tokenCliente = fazerLogin(clienteA.getEmail());

        mockMvc.perform(get("/api/usuarios")
                        .header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/usuarios/{id}/tatuador", clienteB.getId())
                        .header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isForbidden());

        assertEquals(Role.CLIENTE, usuarioRepository.findById(clienteB.getId()).orElseThrow().getPerfil());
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

    private String fazerLogin(String email) throws Exception {
        String resposta = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "senha": "SenhaSegura123"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode json = objectMapper.readTree(resposta);
        return json.get("token").asText();
    }
}
