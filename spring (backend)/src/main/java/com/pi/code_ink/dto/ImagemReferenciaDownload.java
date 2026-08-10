package com.pi.code_ink.dto;

import org.springframework.core.io.Resource;

public record ImagemReferenciaDownload(
        Resource conteudo,
        String mimeType,
        String nomeOriginal,
        long tamanho
) {
}
