// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.dto;

import com.pi.code_ink.enums.OrigemDecisaoAgendamento;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AgendamentoResponse {

    private Long id;

    private String cliente;
    private String artista;
    private String data;
    private String horario;
    private String status;
    private String projeto;
    private BigDecimal orcamento;
    private boolean possuiImagemReferencia;
    private OrigemDecisaoAgendamento decididoPor;
}
