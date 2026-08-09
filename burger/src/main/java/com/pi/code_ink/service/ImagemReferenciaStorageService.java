package com.pi.code_ink.service;

import com.pi.code_ink.exception.BusinessException;
import com.pi.code_ink.exception.NotFoundException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class ImagemReferenciaStorageService {

    private static final Map<String, FormatoImagem> FORMATOS_POR_EXTENSAO = Map.of(
            ".jpg", new FormatoImagem("image/jpeg", TipoAssinatura.JPEG),
            ".jpeg", new FormatoImagem("image/jpeg", TipoAssinatura.JPEG),
            ".png", new FormatoImagem("image/png", TipoAssinatura.PNG),
            ".webp", new FormatoImagem("image/webp", TipoAssinatura.WEBP)
    );

    private static final byte[] ASSINATURA_PNG = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    };
    private static final byte[] FINAL_PNG = new byte[]{
            0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
            (byte) 0xAE, 0x42, 0x60, (byte) 0x82
    };

    private final Path diretorioPrivado;
    private final long tamanhoMaximo;

    public ImagemReferenciaStorageService(
            @Value("${app.reference-image.dir:private-uploads/referencias}") String diretorio,
            @Value("${app.reference-image.max-bytes:52428800}") long tamanhoMaximo,
            @Value("${app.upload.dir:uploads}") String diretorioPublico
    ) {
        this.diretorioPrivado = Path.of(diretorio).toAbsolutePath().normalize();
        this.tamanhoMaximo = tamanhoMaximo;

        Path raizPublica = Path.of(diretorioPublico).toAbsolutePath().normalize();
        if (diretorioPrivado.startsWith(raizPublica)) {
            throw new IllegalStateException(
                    "O diretorio de referencias privadas nao pode ficar dentro do diretorio publico."
            );
        }
    }

    @PostConstruct
    void prepararDiretorio() {
        try {
            Files.createDirectories(diretorioPrivado);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Nao foi possivel preparar o diretorio privado de referencias.",
                    exception
            );
        }
    }

    public ArquivoArmazenado salvar(MultipartFile arquivo) {
        ArquivoValidado validado = validar(arquivo);
        String identificador = UUID.randomUUID() + validado.extensaoNormalizada();
        Path destino = resolverDestino(identificador);

        try (InputStream input = arquivo.getInputStream()) {
            Files.copy(input, destino, StandardCopyOption.REPLACE_EXISTING);
            if (Files.size(destino) != arquivo.getSize()) {
                Files.deleteIfExists(destino);
                throw new BusinessException("Nao foi possivel salvar a imagem de referencia completa.");
            }
        } catch (BusinessException exception) {
            throw exception;
        } catch (IOException exception) {
            try {
                Files.deleteIfExists(destino);
            } catch (IOException ignored) {
                // O erro original de armazenamento deve ser preservado.
            }
            throw new BusinessException("Nao foi possivel salvar a imagem de referencia.");
        }

        return new ArquivoArmazenado(
                identificador,
                validado.formato().mimeType(),
                validado.nomeOriginalSeguro()
        );
    }

    public ArquivoCarregado carregar(String identificador) {
        Path arquivo = resolverDestino(identificador);
        if (!Files.isRegularFile(arquivo)) {
            throw new NotFoundException("Imagem de referencia nao encontrada.");
        }

        try {
            return new ArquivoCarregado(new FileSystemResource(arquivo), Files.size(arquivo));
        } catch (IOException exception) {
            throw new NotFoundException("Imagem de referencia nao encontrada.");
        }
    }

    public void excluir(String identificador) {
        if (identificador == null) return;

        try {
            Files.deleteIfExists(resolverDestino(identificador));
        } catch (IOException ignored) {
            // A compensacao do arquivo nao deve esconder o erro principal do banco.
        }
    }

    private ArquivoValidado validar(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty() || arquivo.getSize() <= 0) {
            throw new BusinessException("A imagem de referencia nao pode estar vazia.");
        }
        if (arquivo.getSize() > tamanhoMaximo) {
            throw new BusinessException("A imagem de referencia deve ter no maximo 50 MB.");
        }

        String nomeSeguro = sanitizarNomeOriginal(arquivo.getOriginalFilename());
        String extensao = obterExtensao(nomeSeguro);
        FormatoImagem formato = FORMATOS_POR_EXTENSAO.get(extensao);
        if (formato == null) {
            throw new BusinessException("Extensao nao permitida. Use JPG, JPEG, PNG ou WEBP.");
        }

        String mimeType = arquivo.getContentType() == null
                ? ""
                : arquivo.getContentType().toLowerCase(Locale.ROOT);
        if (!formato.mimeType().equals(mimeType)) {
            throw new BusinessException("O tipo MIME nao corresponde a extensao da imagem.");
        }

        validarAssinatura(arquivo, formato.tipoAssinatura());
        return new ArquivoValidado(extensao, nomeSeguro, formato);
    }

    private void validarAssinatura(MultipartFile arquivo, TipoAssinatura tipo) {
        try (InputStream input = arquivo.getInputStream()) {
            byte[] cabecalho = input.readNBytes(16);
            boolean valido = switch (tipo) {
                case JPEG -> assinaturaJpegValida(cabecalho) && finalJpegValido(arquivo);
                case PNG -> assinaturaPngValida(cabecalho) && finalPngValido(arquivo);
                case WEBP -> assinaturaWebpValida(cabecalho, arquivo.getSize());
            };

            if (!valido) {
                throw new BusinessException(
                        "O conteudo do arquivo nao corresponde a uma imagem JPEG, PNG ou WEBP valida."
                );
            }
        } catch (BusinessException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new BusinessException("Nao foi possivel validar a imagem de referencia.");
        }
    }

    private boolean assinaturaJpegValida(byte[] cabecalho) {
        return cabecalho.length >= 3
                && cabecalho[0] == (byte) 0xFF
                && cabecalho[1] == (byte) 0xD8
                && cabecalho[2] == (byte) 0xFF;
    }

    private boolean finalJpegValido(MultipartFile arquivo) throws IOException {
        try (InputStream input = arquivo.getInputStream()) {
            byte[] buffer = new byte[8192];
            int byteAnterior = -1;
            boolean inicioDosDadosEncontrado = false;
            int quantidadeLida;

            while ((quantidadeLida = input.read(buffer)) != -1) {
                for (int indice = 0; indice < quantidadeLida; indice++) {
                    int byteAtual = Byte.toUnsignedInt(buffer[indice]);
                    if (byteAnterior == 0xFF && byteAtual == 0xDA) {
                        inicioDosDadosEncontrado = true;
                    } else if (inicioDosDadosEncontrado
                            && byteAnterior == 0xFF
                            && byteAtual == 0xD9) {
                        return true;
                    }
                    byteAnterior = byteAtual;
                }
            }
            return false;
        }
    }

    private boolean assinaturaPngValida(byte[] cabecalho) {
        if (cabecalho.length < ASSINATURA_PNG.length) return false;
        for (int indice = 0; indice < ASSINATURA_PNG.length; indice++) {
            if (cabecalho[indice] != ASSINATURA_PNG[indice]) return false;
        }
        return true;
    }

    private boolean finalPngValido(MultipartFile arquivo) throws IOException {
        byte[] finalArquivo = lerFinal(arquivo, FINAL_PNG.length);
        if (finalArquivo.length != FINAL_PNG.length) return false;
        for (int indice = 0; indice < FINAL_PNG.length; indice++) {
            if (finalArquivo[indice] != FINAL_PNG[indice]) return false;
        }
        return true;
    }

    private boolean assinaturaWebpValida(byte[] cabecalho, long tamanhoArquivo) {
        if (cabecalho.length < 16 || tamanhoArquivo < 20) return false;

        boolean marcadoresValidos = cabecalho[0] == 'R'
                && cabecalho[1] == 'I'
                && cabecalho[2] == 'F'
                && cabecalho[3] == 'F'
                && cabecalho[8] == 'W'
                && cabecalho[9] == 'E'
                && cabecalho[10] == 'B'
                && cabecalho[11] == 'P';
        boolean blocoDeImagemValido =
                (cabecalho[12] == 'V' && cabecalho[13] == 'P' && cabecalho[14] == '8'
                        && (cabecalho[15] == ' ' || cabecalho[15] == 'L' || cabecalho[15] == 'X'));
        long tamanhoDeclarado = Integer.toUnsignedLong(
                ByteBuffer.wrap(cabecalho, 4, 4).order(ByteOrder.LITTLE_ENDIAN).getInt()
        );
        return marcadoresValidos
                && blocoDeImagemValido
                && tamanhoDeclarado == tamanhoArquivo - 8;
    }

    private byte[] lerFinal(MultipartFile arquivo, int quantidade) throws IOException {
        if (arquivo.getSize() < quantidade) return new byte[0];

        try (InputStream input = arquivo.getInputStream()) {
            input.skipNBytes(arquivo.getSize() - quantidade);
            return input.readNBytes(quantidade);
        }
    }

    private String sanitizarNomeOriginal(String nomeOriginal) {
        String nome = nomeOriginal == null ? "" : nomeOriginal.replace('\\', '/');
        int ultimoSeparador = nome.lastIndexOf('/');
        if (ultimoSeparador >= 0) nome = nome.substring(ultimoSeparador + 1);

        nome = nome.replaceAll("[\\p{Cntrl}]", "_").trim();
        if (nome.isBlank()) {
            throw new BusinessException("O nome do arquivo de referencia e invalido.");
        }
        return nome.length() <= 255 ? nome : nome.substring(nome.length() - 255);
    }

    private String obterExtensao(String nomeArquivo) {
        int ponto = nomeArquivo.lastIndexOf('.');
        return ponto < 0 ? "" : nomeArquivo.substring(ponto).toLowerCase(Locale.ROOT);
    }

    private Path resolverDestino(String identificador) {
        if (identificador == null || !identificador.matches(
                "[0-9a-fA-F-]{36}\\.(jpg|jpeg|png|webp)"
        )) {
            throw new NotFoundException("Imagem de referencia nao encontrada.");
        }

        Path destino = diretorioPrivado.resolve(identificador).normalize();
        if (!destino.startsWith(diretorioPrivado)) {
            throw new NotFoundException("Imagem de referencia nao encontrada.");
        }
        return destino;
    }

    public record ArquivoArmazenado(
            String identificador,
            String mimeType,
            String nomeOriginal
    ) {
    }

    public record ArquivoCarregado(Resource conteudo, long tamanho) {
    }

    private record ArquivoValidado(
            String extensaoNormalizada,
            String nomeOriginalSeguro,
            FormatoImagem formato
    ) {
    }

    private record FormatoImagem(String mimeType, TipoAssinatura tipoAssinatura) {
    }

    private enum TipoAssinatura {
        JPEG,
        PNG,
        WEBP
    }
}
