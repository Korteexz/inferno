package com.pi.code_ink.service;

import com.pi.code_ink.exception.BusinessException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@Service
public class ImagemStorageService {

    private static final Map<String, String> EXTENSOES_SUPORTADAS = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png"
    );

    private final Path diretorioRaiz;
    private final long tamanhoMaximo;

    public ImagemStorageService(
            @Value("${app.upload.dir:uploads}") String diretorio,
            @Value("${app.upload.max-bytes:5242880}") long tamanhoMaximo
    ) {
        this.diretorioRaiz = Path.of(diretorio).toAbsolutePath().normalize();
        this.tamanhoMaximo = tamanhoMaximo;
    }

    @PostConstruct
    void prepararDiretorio() {
        try {
            Files.createDirectories(diretorioRaiz);
        } catch (IOException exception) {
            throw new IllegalStateException("Nao foi possivel preparar o diretorio de uploads.", exception);
        }
    }

    public String salvar(MultipartFile arquivo, String categoria) {
        validar(arquivo);

        String extensao = EXTENSOES_SUPORTADAS.get(arquivo.getContentType());
        String nomeArquivo = UUID.randomUUID() + extensao;
        Path diretorioCategoria = diretorioRaiz.resolve(categoria).normalize();
        Path destino = diretorioCategoria.resolve(nomeArquivo).normalize();

        if (!destino.startsWith(diretorioRaiz)) {
            throw new BusinessException("Destino de imagem invalido.");
        }

        try {
            Files.createDirectories(diretorioCategoria);
            try (InputStream input = arquivo.getInputStream()) {
                Files.copy(input, destino, StandardCopyOption.REPLACE_EXISTING);
            }
            return "/uploads/" + categoria + "/" + nomeArquivo;
        } catch (IOException exception) {
            throw new BusinessException("Nao foi possivel salvar a imagem.");
        }
    }

    public void excluir(String imagemUrl) {
        if (imagemUrl == null || !imagemUrl.startsWith("/uploads/")) return;

        Path arquivo = diretorioRaiz.resolve(imagemUrl.substring("/uploads/".length())).normalize();
        if (!arquivo.startsWith(diretorioRaiz)) return;

        try {
            Files.deleteIfExists(arquivo);
        } catch (IOException ignored) {
            // A exclusao do registro nao deve falhar por causa de um arquivo ja ausente.
        }
    }

    private void validar(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new BusinessException("A imagem e obrigatoria.");
        }
        if (arquivo.getSize() > tamanhoMaximo) {
            throw new BusinessException("A imagem deve ter no maximo 5 MB.");
        }
        if (!EXTENSOES_SUPORTADAS.containsKey(arquivo.getContentType())) {
            throw new BusinessException("Formato de imagem nao suportado. Use JPEG ou PNG.");
        }

        try (InputStream input = arquivo.getInputStream()) {
            if (ImageIO.read(input) == null) {
                throw new BusinessException("O arquivo enviado nao e uma imagem valida.");
            }
        } catch (IOException exception) {
            throw new BusinessException("Nao foi possivel validar a imagem.");
        }
    }
}
