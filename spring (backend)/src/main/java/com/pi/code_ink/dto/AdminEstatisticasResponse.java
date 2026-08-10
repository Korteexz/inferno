package com.pi.code_ink.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminEstatisticasResponse {

    private long totalClientes;
    private long totalTatuadores;
    private long totalAgendamentos;
    private long totalPendentes;
    private long totalConfirmados;
}
