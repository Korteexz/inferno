// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.dto;

import com.pi.code_ink.enums.EstiloPortfolio;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PortfolioResponse {

    private Long id;
    private Long tatuadorId;
    private String titulo;
    private String artista;
    private EstiloPortfolio estilo;
    private String imagemUrl;
    private String descricao;
    private LocalDate dataPublicacao;
}
