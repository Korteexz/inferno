package com.pi.code_ink.service;

import com.pi.code_ink.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ImagemReferenciaStorageServiceTest {

    private static final long LIMITE = 50L * 1024 * 1024;

    @TempDir
    Path temporario;

    @Test
    void deveAceitarJpegPngEWebpValidos() throws Exception {
        ImagemReferenciaStorageService service = criarService();

        var jpeg = service.salvar(arquivoImagem("referencia.jpeg", "image/jpeg", imagem("jpg")));
        var png = service.salvar(arquivoImagem("referencia.png", "image/png", imagem("png")));
        var webp = service.salvar(arquivoImagem("referencia.webp", "image/webp", webpMinimo()));

        assertEquals("image/jpeg", jpeg.mimeType());
        assertEquals("image/png", png.mimeType());
        assertEquals("image/webp", webp.mimeType());
        assertTrue(service.carregar(jpeg.identificador()).tamanho() > 0);
        assertTrue(service.carregar(png.identificador()).tamanho() > 0);
        assertEquals(42, service.carregar(webp.identificador()).tamanho());
    }

    @Test
    void deveAceitarJpegRealComDadosAposMarcadorFinal() throws Exception {
        ImagemReferenciaStorageService service = criarService();
        byte[] jpeg = jpegRealComDadosAposMarcadorFinal();

        BufferedImage imagemLida = ImageIO.read(new ByteArrayInputStream(jpeg));
        assertNotNull(imagemLida);
        assertEquals(776, imagemLida.getWidth());
        assertEquals(1012, imagemLida.getHeight());
        assertEquals(188 * 1024, jpeg.length);

        var salvo = service.salvar(arquivoImagem("referencia.jpeg", "image/jpeg", jpeg));

        assertEquals("image/jpeg", salvo.mimeType());
        assertEquals(jpeg.length, service.carregar(salvo.identificador()).tamanho());
    }

    @Test
    void deveRejeitarArquivoVazioConteudoFalsoMimeEExtensoesProibidas() throws Exception {
        ImagemReferenciaStorageService service = criarService();
        byte[] jpeg = imagem("jpg");

        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("vazia.jpg", "image/jpeg", new byte[0])
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("executavel.jpg", "image/jpeg", new byte[]{'M', 'Z', 0, 0})
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("jpeg-sem-scan.jpg", "image/jpeg", new byte[]{
                        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0,
                        (byte) 0xFF, (byte) 0xD9
                })
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("jpeg-sem-final.jpg", "image/jpeg", new byte[]{
                        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xDA, 0, 0
                })
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("foto.jpg", "image/png", jpeg)
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("foto.gif", "image/gif", jpeg)
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("vetor.svg", "image/svg+xml", "<svg/>".getBytes())
        ));
        assertThrows(BusinessException.class, () -> service.salvar(
                arquivoImagem("documento.pdf", MediaType.APPLICATION_PDF_VALUE, "%PDF".getBytes())
        ));
    }

    @Test
    void deveAceitarExatamenteCinquentaMegabytesERejeitarAcimaDoLimite() {
        ImagemReferenciaStorageService service = criarService();

        var salvo = service.salvar(new JpegVirtualMultipartFile(LIMITE));
        assertEquals(LIMITE, service.carregar(salvo.identificador()).tamanho());

        assertThrows(
                BusinessException.class,
                () -> service.salvar(new JpegVirtualMultipartFile(LIMITE + 1))
        );
    }

    @Test
    void deveIgnorarCaminhoDoNomeOriginalEGerarIdentificadorSeguro() {
        ImagemReferenciaStorageService service = criarService();
        var salvo = service.salvar(arquivoImagem(
                "../../referencia.jpg",
                "image/jpeg",
                new byte[]{
                        (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xDA,
                        (byte) 0xFF, (byte) 0xD9
                }
        ));

        assertEquals("referencia.jpg", salvo.nomeOriginal());
        assertTrue(salvo.identificador().matches("[0-9a-f-]{36}\\.jpg"));
    }

    private ImagemReferenciaStorageService criarService() {
        ImagemReferenciaStorageService service = new ImagemReferenciaStorageService(
                temporario.resolve("privado").toString(),
                LIMITE,
                temporario.resolve("publico").toString()
        );
        service.prepararDiretorio();
        return service;
    }

    private MockMultipartFile arquivoImagem(String nome, String mime, byte[] conteudo) {
        return new MockMultipartFile("imagem", nome, mime, conteudo);
    }

    private byte[] imagem(String formato) throws IOException {
        BufferedImage imagem = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagem, formato, bytes);
        return bytes.toByteArray();
    }

    private byte[] jpegRealComDadosAposMarcadorFinal() throws IOException {
        BufferedImage imagem = new BufferedImage(776, 1012, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(imagem, "jpg", bytes);
        return Arrays.copyOf(bytes.toByteArray(), 188 * 1024);
    }

    private byte[] webpMinimo() {
        return Base64.getDecoder().decode(
                "UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA"
        );
    }

    private static final class JpegVirtualMultipartFile implements MultipartFile {

        private final long tamanho;

        private JpegVirtualMultipartFile(long tamanho) {
            this.tamanho = tamanho;
        }

        @Override
        public String getName() {
            return "imagem";
        }

        @Override
        public String getOriginalFilename() {
            return "limite.jpg";
        }

        @Override
        public String getContentType() {
            return "image/jpeg";
        }

        @Override
        public boolean isEmpty() {
            return tamanho == 0;
        }

        @Override
        public long getSize() {
            return tamanho;
        }

        @Override
        public byte[] getBytes() throws IOException {
            throw new IOException("O teste nao deve materializar 50 MB em memoria.");
        }

        @Override
        public InputStream getInputStream() {
            return new InputStream() {
                private long posicao;

                @Override
                public int read() {
                    if (posicao >= tamanho) return -1;
                    int valor = valorNaPosicao(posicao);
                    posicao++;
                    return valor;
                }

                @Override
                public int read(byte[] destino, int offset, int comprimento) {
                    if (posicao >= tamanho) return -1;
                    int quantidade = (int) Math.min(comprimento, tamanho - posicao);
                    java.util.Arrays.fill(destino, offset, offset + quantidade, (byte) 0);
                    for (int indice = 0; indice < quantidade; indice++) {
                        int valor = valorNaPosicao(posicao + indice);
                        if (valor != 0) destino[offset + indice] = (byte) valor;
                    }
                    posicao += quantidade;
                    return quantidade;
                }

                @Override
                public long skip(long quantidade) {
                    long ignorados = Math.min(quantidade, tamanho - posicao);
                    posicao += ignorados;
                    return ignorados;
                }

                private int valorNaPosicao(long indice) {
                    if (indice == 0 || indice == 2 || indice == tamanho - 2) return 0xFF;
                    if (indice == 1) return 0xD8;
                    if (indice == 3) return 0xDA;
                    if (indice == tamanho - 1) return 0xD9;
                    return 0;
                }
            };
        }

        @Override
        public void transferTo(File destino) throws IOException {
            try (InputStream input = getInputStream()) {
                Files.copy(input, destino.toPath());
            }
        }
    }
}
