package com.pi.code_ink.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.entity.Portfolio;
import com.pi.code_ink.enums.EstiloPortfolio;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.PortfolioRepository;
import com.pi.code_ink.repository.TatuadorRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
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
import java.time.LocalDate;
import java.util.Comparator;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class PortfolioImagemSecurityIntegrationTest {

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

    @Value("${app.upload.dir}")
    private String diretorioUploads;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() throws IOException {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
        limparDados();
        limparUploads();
    }

    @AfterEach
    void tearDown() throws IOException {
        limparDados();
        limparUploads();
    }

    @Test
    void tatuadorDeveAdicionarSubstituirEExporSuaPropriaFoto() throws Exception {
        Usuario artista = criarUsuario("Artista A", "artista.a@exemplo.com", Role.TATUADOR);
        String token = fazerLogin(artista.getEmail());

        mockMvc.perform(get("/api/tatuadores/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").isEmpty());

        String primeiraFoto = enviarFoto(token, "primeira.png");
        Path primeiroArquivo = caminhoDoUpload(primeiraFoto);
        assertTrue(Files.exists(primeiroArquivo));

        mockMvc.perform(get("/api/tatuadores/{id}", artista.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value(primeiraFoto));
        mockMvc.perform(get("/api/tatuadores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fotoUrl").value(primeiraFoto));
        mockMvc.perform(get(primeiraFoto))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        String segundaFoto = enviarFoto(token, "segunda.png");
        assertFalse(Files.exists(primeiroArquivo));
        assertTrue(Files.exists(caminhoDoUpload(segundaFoto)));
        mockMvc.perform(get("/api/tatuadores/{id}", artista.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value(segundaFoto));
    }

    @Test
    void portfolioDeveUsarUsuarioAutenticadoEPermitirExclusaoSomenteAoDonoOuAdmin()
            throws Exception {
        Usuario artistaA = criarUsuario("Artista A", "a@exemplo.com", Role.TATUADOR);
        Usuario artistaB = criarUsuario("Artista B", "b@exemplo.com", Role.TATUADOR);
        Usuario admin = criarUsuario("Admin", "admin@exemplo.com", Role.ADMIN);
        Usuario cliente = criarUsuario("Cliente", "cliente@exemplo.com", Role.CLIENTE);
        String tokenA = fazerLogin(artistaA.getEmail());
        String tokenB = fazerLogin(artistaB.getEmail());
        String tokenAdmin = fazerLogin(admin.getEmail());
        String tokenCliente = fazerLogin(cliente.getEmail());

        JsonNode criado = criarPortfolio(tokenA, "Trabalho persistido", EstiloPortfolio.FINELINE);
        long portfolioId = criado.get("id").asLong();
        String imagemUrl = criado.get("imagemUrl").asText();
        assertTrue(Files.exists(caminhoDoUpload(imagemUrl)));
        assertEquals("FINELINE", criado.get("estilo").asText());
        assertEquals(
                EstiloPortfolio.FINELINE,
                portfolioRepository.findById(portfolioId).orElseThrow().getEstilo()
        );

        mockMvc.perform(get("/api/portfolios/meus")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].tatuadorId").value(artistaA.getId()));
        mockMvc.perform(get("/api/portfolios/meus")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/portfolios").param("tatuadorId", artistaA.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].descricao").value("Trabalho persistido"));
        mockMvc.perform(get("/api/portfolios/meus")
                        .header("Authorization", "Bearer " + tokenCliente))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/portfolios/meus/{id}", portfolioId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden());
        assertTrue(portfolioRepository.existsById(portfolioId));

        mockMvc.perform(delete("/api/portfolios/{id}", portfolioId)
                        .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isNoContent());
        assertFalse(portfolioRepository.existsById(portfolioId));
        assertFalse(Files.exists(caminhoDoUpload(imagemUrl)));
    }

    @Test
    void portfolioDevePersistirERetornarEstilosDiferentes() throws Exception {
        Usuario artista = criarUsuario("Artista", "estilos@exemplo.com", Role.TATUADOR);
        String token = fazerLogin(artista.getEmail());

        JsonNode blackwork = criarPortfolio(token, "Trabalho Blackwork", EstiloPortfolio.BLACKWORK);
        JsonNode japonesa = criarPortfolio(token, "Trabalho Japonesa", EstiloPortfolio.JAPONESA);

        assertEquals("BLACKWORK", blackwork.get("estilo").asText());
        assertEquals("JAPONESA", japonesa.get("estilo").asText());
        assertEquals(
                EstiloPortfolio.BLACKWORK,
                portfolioRepository.findById(blackwork.get("id").asLong()).orElseThrow().getEstilo()
        );
        assertEquals(
                EstiloPortfolio.JAPONESA,
                portfolioRepository.findById(japonesa.get("id").asLong()).orElseThrow().getEstilo()
        );

        mockMvc.perform(get("/api/portfolios/{id}", blackwork.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estilo").value("BLACKWORK"));
        mockMvc.perform(get("/api/portfolios/{id}", japonesa.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estilo").value("JAPONESA"));
    }

    @Test
    void tatuadorDeveExcluirOProprioTrabalhoEUploadsInvalidosDevemSerRecusados()
            throws Exception {
        Usuario artista = criarUsuario("Artista", "artista@exemplo.com", Role.TATUADOR);
        String token = fazerLogin(artista.getEmail());
        JsonNode criado = criarPortfolio(token, "Trabalho removível", EstiloPortfolio.FINELINE);
        long portfolioId = criado.get("id").asLong();

        mockMvc.perform(delete("/api/portfolios/meus/{id}", portfolioId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/portfolios/{id}", portfolioId))
                .andExpect(status().isNotFound());

        MockMultipartFile texto = new MockMultipartFile(
                "imagem",
                "arquivo.txt",
                MediaType.TEXT_PLAIN_VALUE,
                "não é imagem".getBytes()
        );
        mockMvc.perform(multipart("/api/portfolios/meus")
                        .file(texto)
                        .param("descricao", "Inválido")
                        .param("estilo", "TRIBAL")
                        .param("data", "2026-08-07")
                        .header("Authorization", "Bearer " + token)
                        .with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Formato de imagem nao suportado. Use JPEG ou PNG."));

        mockMvc.perform(multipart("/api/portfolios/meus")
                        .file(imagemPng("sem-estilo.png", "imagem"))
                        .param("descricao", "Sem estilo")
                        .param("data", "2026-08-07")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("O estilo e obrigatorio."));

        mockMvc.perform(multipart("/api/portfolios/meus")
                        .file(imagemPng("invalido.png", "imagem"))
                        .param("descricao", "Estilo inválido")
                        .param("estilo", "REALISMO")
                        .param("data", "2026-08-07")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        Portfolio antigo = portfolioRepository.save(Portfolio.builder()
                .tatuador(artista)
                .titulo("Trabalho antigo")
                .imagemUrl("/images/portfolio/antigo.png")
                .descricao("Registro anterior ao campo de estilo")
                .dataPublicacao(LocalDate.of(2025, 1, 1))
                .build());
        mockMvc.perform(get("/api/portfolios/{id}", antigo.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estilo").isEmpty());
    }

    @Test
    void clienteEAdminNaoDevemAlterarFotoDeTatuador() throws Exception {
        Usuario cliente = criarUsuario("Cliente", "cliente2@exemplo.com", Role.CLIENTE);
        Usuario admin = criarUsuario("Admin", "admin2@exemplo.com", Role.ADMIN);
        MockMultipartFile foto = imagemPng("perfil.png", "foto");

        for (String email : new String[]{cliente.getEmail(), admin.getEmail()}) {
            String token = fazerLogin(email);
            mockMvc.perform(multipart("/api/tatuadores/me/foto")
                            .file(foto)
                            .header("Authorization", "Bearer " + token)
                            .with(request -> {
                                request.setMethod("PUT");
                                return request;
                            }))
                    .andExpect(status().isForbidden());
        }
    }

    private String enviarFoto(String token, String nomeArquivo) throws Exception {
        String resposta = mockMvc.perform(multipart("/api/tatuadores/me/foto")
                        .file(imagemPng(nomeArquivo, "foto"))
                        .header("Authorization", "Bearer " + token)
                        .with(request -> {
                            request.setMethod("PUT");
                            return request;
                        }))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(resposta).get("fotoUrl").asText();
    }

    private JsonNode criarPortfolio(
            String token,
            String descricao,
            EstiloPortfolio estilo
    ) throws Exception {
        String resposta = mockMvc.perform(multipart("/api/portfolios/meus")
                        .file(imagemPng("trabalho.png", "imagem"))
                        .param("descricao", descricao)
                        .param("estilo", estilo.name())
                        .param("data", "2026-08-07")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descricao").value(descricao))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(resposta);
    }

    private MockMultipartFile imagemPng(String nomeArquivo, String campo) throws IOException {
        BufferedImage imagem = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagem, "png", bytes);
        return new MockMultipartFile(campo, nomeArquivo, MediaType.IMAGE_PNG_VALUE, bytes.toByteArray());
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
        return objectMapper.readTree(resposta).get("token").asText();
    }

    private Path caminhoDoUpload(String url) {
        return Path.of(diretorioUploads)
                .toAbsolutePath()
                .normalize()
                .resolve(url.substring("/uploads/".length()))
                .normalize();
    }

    private void limparDados() {
        portfolioRepository.deleteAll();
        tatuadorRepository.deleteAll();
        agendamentoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    private void limparUploads() throws IOException {
        Path raiz = Path.of(diretorioUploads).toAbsolutePath().normalize();
        if (!Files.exists(raiz)) return;

        try (var caminhos = Files.walk(raiz)) {
            for (Path caminho : caminhos.sorted(Comparator.reverseOrder()).toList()) {
                Files.deleteIfExists(caminho);
            }
        }
    }
}
