package com.pi.code_ink.dto;

import com.pi.code_ink.enums.EstiloPortfolio;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;

@Data
@NoArgsConstructor
public class PortfolioUploadRequest {

    @NotNull(message = "A imagem e obrigatoria.")
    private MultipartFile imagem;

    @NotBlank(message = "A descricao e obrigatoria.")
    @Size(max = 2000, message = "A descricao deve ter no maximo 2000 caracteres.")
    private String descricao;

    @NotNull(message = "O estilo e obrigatorio.")
    private EstiloPortfolio estilo;

    @NotNull(message = "A data e obrigatoria.")
    @PastOrPresent(message = "A data nao pode estar no futuro.")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    private LocalDate data;
}
