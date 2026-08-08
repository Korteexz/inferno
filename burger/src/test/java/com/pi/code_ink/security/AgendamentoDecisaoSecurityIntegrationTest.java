package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.OrigemDecisaoAgendamento;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.repository.AgendamentoRepository;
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

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AgendamentoDecisaoSecurityIntegrationTest {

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
        limparDados();
    }

    @AfterEach
    void tearDown() {
        limparDados();
    }

    @Test
    void adminConfirmaPendenteETatuadorNaoPodeMaisAgir() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamento = agendamentoRepository.save(criarAgendamento("Artista A"));

        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Confirmado")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Confirmado"))
                .andExpect(jsonPath("$.decididoPor").value("ADMIN"));

        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Cancelado")
                .andExpect(status().isConflict());
        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Confirmado")
                .andExpect(status().isConflict());

        assertAgendamento(agendamento.getId(), "Confirmado", OrigemDecisaoAgendamento.ADMIN);
    }

    @Test
    void adminCancelaPendenteEEstadoFicaFinal() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamento = agendamentoRepository.save(criarAgendamento("Artista A"));

        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Cancelado")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decididoPor").value("ADMIN"));

        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Confirmado")
                .andExpect(status().isConflict());
        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Cancelado")
                .andExpect(status().isConflict());

        assertAgendamento(agendamento.getId(), "Cancelado", OrigemDecisaoAgendamento.ADMIN);
    }

    @Test
    void tatuadorConfirmaPendenteEAdminPodeSomenteCancelar() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamento = agendamentoRepository.save(criarAgendamento("Artista A"));

        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Confirmado")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Confirmado"))
                .andExpect(jsonPath("$.decididoPor").value("TATUADOR"));

        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Confirmado")
                .andExpect(status().isConflict());
        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Cancelado")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Cancelado"))
                .andExpect(jsonPath("$.decididoPor").value("ADMIN"));

        assertAgendamento(agendamento.getId(), "Cancelado", OrigemDecisaoAgendamento.ADMIN);
    }

    @Test
    void tatuadorCancelaPendenteENinguemPodeReverter() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamento = agendamentoRepository.save(criarAgendamento("Artista A"));

        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Cancelado")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decididoPor").value("TATUADOR"));

        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Confirmado")
                .andExpect(status().isConflict());
        decidirComoAdmin(tokens.admin(), agendamento.getId(), "Cancelado")
                .andExpect(status().isConflict());
        decidirComoTatuador(tokens.tatuadorA(), agendamento.getId(), "Confirmado")
                .andExpect(status().isConflict());

        assertAgendamento(agendamento.getId(), "Cancelado", OrigemDecisaoAgendamento.TATUADOR);
    }

    @Test
    void tatuadorNaoPodeAlterarAgendamentoDeOutroTatuadorEClienteNaoPodeUsarARota() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamentoDoArtistaB = agendamentoRepository.save(criarAgendamento("Artista B"));

        decidirComoTatuador(tokens.tatuadorA(), agendamentoDoArtistaB.getId(), "Confirmado")
                .andExpect(status().isForbidden());
        decidirComoTatuador(tokens.cliente(), agendamentoDoArtistaB.getId(), "Confirmado")
                .andExpect(status().isForbidden());

        assertAgendamento(agendamentoDoArtistaB.getId(), "Pendente", null);
    }

    @Test
    void criacaoContinuaPendenteEClienteContinuaVendoSeusAgendamentos() throws Exception {
        Tokens tokens = prepararUsuarios();

        mockMvc.perform(post("/api/agendamentos")
                        .header("Authorization", "Bearer " + tokens.cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "cliente": "Cliente A",
                                  "artista": "Artista A",
                                  "data": "30/08/2026",
                                  "horario": "14:00",
                                  "status": "Confirmado",
                                  "projeto": "Projeto Teste"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Pendente"))
                .andExpect(jsonPath("$.orcamento").isEmpty())
                .andExpect(jsonPath("$.decididoPor").doesNotExist());

        mockMvc.perform(get("/api/agendamentos/meus")
                        .header("Authorization", "Bearer " + tokens.cliente()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].cliente").value("Cliente A"))
                .andExpect(jsonPath("$[0].orcamento").isEmpty());
    }

    @Test
    void somenteAdminETatuadorResponsavelPodemDefinirOrcamento() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento doArtistaA = agendamentoRepository.save(criarAgendamentoSemOrcamento("Artista A"));
        Agendamento doArtistaB = agendamentoRepository.save(criarAgendamentoSemOrcamento("Artista B"));

        definirOrcamentoComoTatuador(tokens.tatuadorA(), doArtistaA.getId(), "450.50")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orcamento").value(450.50));
        assertEquals(
                new BigDecimal("450.50"),
                agendamentoRepository.findById(doArtistaA.getId()).orElseThrow().getOrcamento()
        );

        definirOrcamentoComoTatuador(tokens.tatuadorA(), doArtistaB.getId(), "600.00")
                .andExpect(status().isForbidden());
        definirOrcamentoComoAdmin(tokens.admin(), doArtistaB.getId(), "700.00")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orcamento").value(700.00));
        definirOrcamentoComoAdmin(tokens.cliente(), doArtistaA.getId(), "800.00")
                .andExpect(status().isForbidden());
    }

    @Test
    void valoresDeOrcamentoInvalidosDevemSerRejeitados() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento agendamento = agendamentoRepository.save(criarAgendamentoSemOrcamento("Artista A"));

        for (String valor : new String[]{
                "null",
                "0",
                "-1",
                "10.999",
                "100000000.00",
                "\"valor invalido\"",
                "\"NaN\"",
                "\"Infinity\""
        }) {
            definirOrcamentoComoAdmin(tokens.admin(), agendamento.getId(), valor)
                    .andExpect(status().isBadRequest());
            assertNull(agendamentoRepository.findById(agendamento.getId()).orElseThrow().getOrcamento());
        }
    }

    @Test
    void confirmarExigeOrcamentoMasCancelarContinuaPermitidoSemEle() throws Exception {
        Tokens tokens = prepararUsuarios();
        Agendamento paraAdmin = agendamentoRepository.save(criarAgendamentoSemOrcamento("Artista A"));
        Agendamento paraTatuador = agendamentoRepository.save(criarAgendamentoSemOrcamento("Artista A"));

        decidirComoAdmin(tokens.admin(), paraAdmin.getId(), "Confirmado")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(
                        "E necessario definir um orcamento antes de confirmar o agendamento."
                ));
        decidirComoTatuador(tokens.tatuadorA(), paraTatuador.getId(), "Confirmado")
                .andExpect(status().isConflict());

        decidirComoAdmin(tokens.admin(), paraAdmin.getId(), "Cancelado")
                .andExpect(status().isOk());
        decidirComoTatuador(tokens.tatuadorA(), paraTatuador.getId(), "Cancelado")
                .andExpect(status().isOk());
    }

    private Tokens prepararUsuarios() throws Exception {
        criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        criarUsuario("Artista A", "artista.a@exemplo.com", Role.TATUADOR);
        criarUsuario("Artista B", "artista.b@exemplo.com", Role.TATUADOR);
        criarUsuario("Cliente A", "cliente.a@exemplo.com", Role.CLIENTE);

        return new Tokens(
                fazerLogin("admin@exemplo.com", "ADMIN"),
                fazerLogin("artista.a@exemplo.com", "TATUADOR"),
                fazerLogin("cliente.a@exemplo.com", "CLIENTE")
        );
    }

    private org.springframework.test.web.servlet.ResultActions decidirComoAdmin(
            String token,
            Long id,
            String statusDesejado
    ) throws Exception {
        return mockMvc.perform(patch("/api/agendamentos/{id}/status", id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"%s\"}".formatted(statusDesejado)));
    }

    private org.springframework.test.web.servlet.ResultActions decidirComoTatuador(
            String token,
            Long id,
            String statusDesejado
    ) throws Exception {
        return mockMvc.perform(patch("/api/agendamentos/tatuador/{id}/status", id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"%s\"}".formatted(statusDesejado)));
    }

    private org.springframework.test.web.servlet.ResultActions definirOrcamentoComoAdmin(
            String token,
            Long id,
            String valorJson
    ) throws Exception {
        return mockMvc.perform(patch("/api/agendamentos/{id}/orcamento", id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"orcamento\":%s}".formatted(valorJson)));
    }

    private org.springframework.test.web.servlet.ResultActions definirOrcamentoComoTatuador(
            String token,
            Long id,
            String valorJson
    ) throws Exception {
        return mockMvc.perform(patch("/api/agendamentos/tatuador/{id}/orcamento", id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"orcamento\":%s}".formatted(valorJson)));
    }

    private void assertAgendamento(Long id, String statusEsperado, OrigemDecisaoAgendamento origemEsperada) {
        Agendamento salvo = agendamentoRepository.findById(id).orElseThrow();
        assertEquals(statusEsperado, salvo.getStatus());
        if (origemEsperada == null) {
            assertNull(salvo.getDecididoPor());
        } else {
            assertEquals(origemEsperada, salvo.getDecididoPor());
        }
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

    private Agendamento criarAgendamento(String artista) {
        return Agendamento.builder()
                .cliente("Cliente A")
                .artista(artista)
                .data("30/08/2026")
                .horario("14:00")
                .status("Pendente")
                .projeto("Projeto Teste")
                .orcamento(new BigDecimal("500.00"))
                .build();
    }

    private Agendamento criarAgendamentoSemOrcamento(String artista) {
        Agendamento agendamento = criarAgendamento(artista);
        agendamento.setOrcamento(null);
        return agendamento;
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

        JsonNode body = objectMapper.readTree(resposta);
        return body.get("token").asText();
    }

    private void limparDados() {
        agendamentoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    private record Tokens(String admin, String tatuadorA, String cliente) {
    }
}
