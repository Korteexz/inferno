package com.pi.code_ink.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
public class AtualizarOrcamentoAgendamentoRequest {

    @NotNull(message = "O orcamento e obrigatorio.")
    @DecimalMin(value = "0.01", message = "O orcamento deve ser maior que zero.")
    @Digits(
            integer = 8,
            fraction = 2,
            message = "O orcamento deve ter no maximo 8 digitos inteiros e 2 casas decimais."
    )
    private BigDecimal orcamento;
}
