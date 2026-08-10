// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TatuadorResponse {

    private Long id;
    private String nome;
    private String estilo;
    private String biografia;
    private String fotoUrl;
    private long totalTrabalhos;
    private long totalClientes;
    private long totalAgendamentos;
}
