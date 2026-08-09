package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AgendamentoImagemReferenciaSecurityIntegrationTest {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${app.reference-image.dir}")
    private String diretorioReferencias;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() throws IOException {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
        limparDados();
        limparReferencias();
    }

    @AfterEach
    void tearDown() throws IOException {
        limparDados();
        limparReferencias();
    }

    @Test
    void clienteDeveAssociarUmaImagemEListagensDevemRetornarSomenteMetadado() throws Exception {
        Contexto contexto = prepararContexto();
        byte[] jpeg = imagemJpeg();

        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .file(new MockMultipartFile(
                                "imagem",
                                "referencia.jpeg",
                                MediaType.IMAGE_JPEG_VALUE,
                                jpeg
                        ))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.possuiImagemReferencia").value(true));

        Agendamento salvo = agendamentoRepository.findById(contexto.agendamento().getId())
                .orElseThrow();
        assertNotNull(salvo.getImagemReferenciaArquivo());
        assertEquals("image/jpeg", salvo.getImagemReferenciaMimeType());
        assertEquals("referencia.jpeg", salvo.getImagemReferenciaNomeOriginal());
        assertTrue(Files.isRegularFile(
                raizReferencias().resolve(salvo.getImagemReferenciaArquivo())
        ));

        validarListagemSemBinario("/api/agendamentos", contexto.admin());
        validarListagemSemBinario("/api/agendamentos/meus", contexto.clienteA());
        validarListagemSemBinario("/api/agendamentos/tatuador/meus", contexto.tatuadorA());
    }

    @Test
    void imagemDeveSerBaixadaSomenteSobDemandaPelosParticipantesAutorizados() throws Exception {
        Contexto contexto = prepararContexto();
        byte[] jpeg = imagemJpeg();
        enviarImagem(contexto.agendamento().getId(), contexto.clienteA(), jpeg);

        for (String token : new String[]{
                contexto.admin(), contexto.tatuadorA(), contexto.clienteA()
        }) {
            mockMvc.perform(get(
                            "/api/agendamentos/{id}/referencia",
                            contexto.agendamento().getId()
                    ).header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                    .andExpect(content().bytes(jpeg))
                    .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                    .andExpect(header().string("X-Content-Type-Options", "nosniff"));
        }

        mockMvc.perform(get("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.tatuadorB()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteB()))
                .andExpect(status().isForbidden());
    }

    @Test
    void trocaManualDeIdNaoDeveContornarAutorizacaoEAusenciaNaoDeveGerarErro500()
            throws Exception {
        Contexto contexto = prepararContexto();
        Agendamento deOutroCliente = agendamentoRepository.save(criarAgendamento(
                "Cliente B",
                "Artista B"
        ));

        mockMvc.perform(get("/api/agendamentos/{id}/referencia", deOutroCliente.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/agendamentos/{id}/referencia", deOutroCliente.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.tatuadorA()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRecusarSegundoArquivoUploadMultiploEClienteDeOutroAgendamento() throws Exception {
        Contexto contexto = prepararContexto();
        byte[] jpeg = imagemJpeg();
        MockMultipartFile primeira = new MockMultipartFile(
                "imagem", "a.jpg", MediaType.IMAGE_JPEG_VALUE, jpeg
        );
        MockMultipartFile segunda = new MockMultipartFile(
                "imagem", "b.jpg", MediaType.IMAGE_JPEG_VALUE, jpeg
        );

        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isBadRequest());

        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .file(primeira)
                        .file(segunda)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isBadRequest());

        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .file(primeira)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteB()))
                .andExpect(status().isForbidden());

        enviarImagem(contexto.agendamento().getId(), contexto.clienteA(), jpeg);
        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", contexto.agendamento().getId())
                        .file(segunda)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA()))
                .andExpect(status().isConflict());
    }

    @Test
    void criacaoSemImagemDeveContinuarComDescricaoEContratoJsonOriginais() throws Exception {
        Contexto contexto = prepararContextoSemAgendamento();

        mockMvc.perform(post("/api/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + contexto.clienteA())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "cliente": "Cliente A",
                                  "artista": "Artista A",
                                  "data": "30/08/2026",
                                  "horario": "14:00",
                                  "status": "Pendente",
                                  "projeto": "Referencia propria: flores"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projeto").value("Referencia propria: flores"))
                .andExpect(jsonPath("$.possuiImagemReferencia").value(false));
    }

    private void validarListagemSemBinario(String url, String token) throws Exception {
        mockMvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].possuiImagemReferencia").value(true))
                .andExpect(jsonPath("$[0].imagemReferenciaArquivo").doesNotExist())
                .andExpect(jsonPath("$[0].imagemReferenciaMimeType").doesNotExist())
                .andExpect(jsonPath("$[0].imagemReferenciaNomeOriginal").doesNotExist())
                .andExpect(jsonPath("$[0].imagemReferencia").doesNotExist());
    }

    private void enviarImagem(Long id, String token, byte[] jpeg) throws Exception {
        mockMvc.perform(multipart("/api/agendamentos/{id}/referencia", id)
                        .file(new MockMultipartFile(
                                "imagem", "referencia.jpg", MediaType.IMAGE_JPEG_VALUE, jpeg
                        ))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
    }

    private Contexto prepararContexto() throws Exception {
        Contexto contexto = prepararContextoSemAgendamento();
        return new Contexto(
                contexto.admin(),
                contexto.tatuadorA(),
                contexto.tatuadorB(),
                contexto.clienteA(),
                contexto.clienteB(),
                agendamentoRepository.save(criarAgendamento("Cliente A", "Artista A"))
        );
    }

    private Contexto prepararContextoSemAgendamento() throws Exception {
        criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        criarUsuario("Artista A", "artista.a@exemplo.com", Role.TATUADOR);
        criarUsuario("Artista B", "artista.b@exemplo.com", Role.TATUADOR);
        criarUsuario("Cliente A", "cliente.a@exemplo.com", Role.CLIENTE);
        criarUsuario("Cliente B", "cliente.b@exemplo.com", Role.CLIENTE);

        return new Contexto(
                fazerLogin("admin@exemplo.com"),
                fazerLogin("artista.a@exemplo.com"),
                fazerLogin("artista.b@exemplo.com"),
                fazerLogin("cliente.a@exemplo.com"),
                fazerLogin("cliente.b@exemplo.com"),
                null
        );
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

    private Agendamento criarAgendamento(String cliente, String artista) {
        return Agendamento.builder()
                .cliente(cliente)
                .artista(artista)
                .data("30/08/2026")
                .horario("14:00")
                .status("Pendente")
                .projeto("Referencia propria: flores")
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
        return objectMapper.readTree(resposta).get("token").asText();
    }

    private byte[] imagemJpeg() throws IOException {
        BufferedImage imagem = new BufferedImage(776, 1012, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagem, "jpg", bytes);
        return Arrays.copyOf(bytes.toByteArray(), 188 * 1024);
    }

    private void limparDados() {
        agendamentoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    private void limparReferencias() throws IOException {
        Path raiz = raizReferencias();
        Files.createDirectories(raiz);
        try (var arquivos = Files.list(raiz)) {
            for (Path arquivo : arquivos.toList()) Files.deleteIfExists(arquivo);
        }
    }

    private Path raizReferencias() {
        return Path.of(diretorioReferencias).toAbsolutePath().normalize();
    }

    private record Contexto(
            String admin,
            String tatuadorA,
            String tatuadorB,
            String clienteA,
            String clienteB,
            Agendamento agendamento
    ) {
    }
}
