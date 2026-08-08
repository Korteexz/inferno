package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Portfolio;
import com.pi.code_ink.entity.Tatuador;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.enums.EstiloPortfolio;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.PortfolioRepository;
import com.pi.code_ink.repository.TatuadorRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDate;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class CatalogoRealSecurityIntegrationTest {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private TatuadorRepository tatuadorRepository;

    @Autowired
    private PortfolioRepository portfolioRepository;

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
        limparDados();
    }

    @AfterEach
    void tearDown() {
        limparDados();
    }

    @Test
    void deveListarSomenteUsuariosTatuadoresEIncluirPromocaoSemDadosPrivados() throws Exception {
        Usuario admin = criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        Usuario cliente = criarUsuario("Novo Artista", "novo@exemplo.com", Role.CLIENTE);
        Usuario artista = criarUsuario("Artista Real", "artista@exemplo.com", Role.TATUADOR);
        tatuadorRepository.save(Tatuador.builder()
                .usuario(artista)
                .estilo("Realismo")
                .biografia("Perfil persistido no banco.")
                .build());
        portfolioRepository.save(criarPortfolio(
                artista,
                "Trabalho real",
                LocalDate.of(2026, 8, 1),
                null
        ));
        agendamentoRepository.save(criarAgendamento("Cliente 1", artista.getNome(), "Pendente"));
        agendamentoRepository.save(criarAgendamento("Cliente 2", artista.getNome(), "Confirmado"));

        mockMvc.perform(get("/api/tatuadores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(artista.getId()))
                .andExpect(jsonPath("$[0].nome").value("Artista Real"))
                .andExpect(jsonPath("$[0].estilo").value("Realismo"))
                .andExpect(jsonPath("$[0].totalTrabalhos").value(1))
                .andExpect(jsonPath("$[0].totalClientes").value(2))
                .andExpect(jsonPath("$[0].totalAgendamentos").value(2))
                .andExpect(jsonPath("$[0].email").doesNotExist())
                .andExpect(jsonPath("$[0].telefone").doesNotExist())
                .andExpect(jsonPath("$[0].senha").doesNotExist());

        String tokenAdmin = fazerLogin(admin.getEmail());
        mockMvc.perform(patch("/api/usuarios/{id}/tatuador", cliente.getId())
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/tatuadores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.nome == 'Novo Artista')]").exists());
    }

    @Test
    void deveExporSomentePortfoliosPersistidosEFiltrarPorTatuador() throws Exception {
        Usuario artistaA = criarUsuario("Artista A", "a@exemplo.com", Role.TATUADOR);
        Usuario artistaB = criarUsuario("Artista B", "b@exemplo.com", Role.TATUADOR);
        tatuadorRepository.save(Tatuador.builder().usuario(artistaA).estilo("Fine Line").build());
        tatuadorRepository.save(Tatuador.builder().usuario(artistaB).estilo("Blackwork").build());
        portfolioRepository.save(criarPortfolio(
                artistaA,
                "Trabalho A",
                LocalDate.of(2026, 8, 1),
                EstiloPortfolio.FINELINE
        ));
        portfolioRepository.save(criarPortfolio(
                artistaB,
                "Trabalho B",
                LocalDate.of(2026, 8, 2),
                EstiloPortfolio.BLACKWORK
        ));

        mockMvc.perform(get("/api/portfolios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].titulo").value("Trabalho B"))
                .andExpect(jsonPath("$[0].imagemUrl").value("/imagens/trabalho-real.png"))
                .andExpect(jsonPath("$[0].email").doesNotExist());

        mockMvc.perform(get("/api/portfolios").param("tatuadorId", artistaA.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].tatuadorId").value(artistaA.getId()))
                .andExpect(jsonPath("$[0].artista").value("Artista A"))
                .andExpect(jsonPath("$[0].estilo").value("FINELINE"));
    }

    @Test
    void deveCalcularMetricasDoAdminAPartirDoBanco() throws Exception {
        Usuario admin = criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        criarUsuario("Cliente A", "cliente.a@exemplo.com", Role.CLIENTE);
        criarUsuario("Cliente B", "cliente.b@exemplo.com", Role.CLIENTE);
        criarUsuario("Artista", "artista@exemplo.com", Role.TATUADOR);
        agendamentoRepository.save(criarAgendamento("Cliente A", "Artista", "Pendente"));
        agendamentoRepository.save(criarAgendamento("Cliente B", "Artista", "Confirmado"));
        String tokenAdmin = fazerLogin(admin.getEmail());

        mockMvc.perform(get("/api/admins/estatisticas")
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalClientes").value(2))
                .andExpect(jsonPath("$.totalTatuadores").value(1))
                .andExpect(jsonPath("$.totalAgendamentos").value(2))
                .andExpect(jsonPath("$.totalPendentes").value(1))
                .andExpect(jsonPath("$.totalConfirmados").value(1));

        String tokenCliente = fazerLogin("cliente.a@exemplo.com");
        mockMvc.perform(get("/api/admins/estatisticas")
                        .header("Authorization", "Bearer " + tokenCliente))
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

    private Portfolio criarPortfolio(
            Usuario artista,
            String titulo,
            LocalDate data,
            EstiloPortfolio estilo
    ) {
        return Portfolio.builder()
                .tatuador(artista)
                .titulo(titulo)
                .imagemUrl("/imagens/trabalho-real.png")
                .descricao("Descrição persistida")
                .estilo(estilo)
                .dataPublicacao(data)
                .build();
    }

    private Agendamento criarAgendamento(String cliente, String artista, String status) {
        return Agendamento.builder()
                .cliente(cliente)
                .artista(artista)
                .data("30/08/2026")
                .horario("14:00")
                .status(status)
                .projeto("Projeto real")
                .build();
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

    private void limparDados() {
        portfolioRepository.deleteAll();
        tatuadorRepository.deleteAll();
        agendamentoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }
}
