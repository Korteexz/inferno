// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.entity;

import com.pi.code_ink.enums.OrigemDecisaoAgendamento;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "agendamentos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Agendamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cliente;
    private String artista;
    private String data;
    private String horario;
    private String status;
    private String projeto;

    @Column(precision = 10, scale = 2)
    private BigDecimal orcamento;

    @Column(name = "imagem_referencia_arquivo", length = 50)
    private String imagemReferenciaArquivo;

    @Column(name = "imagem_referencia_mime_type", length = 50)
    private String imagemReferenciaMimeType;

    @Column(name = "imagem_referencia_nome_original", length = 255)
    private String imagemReferenciaNomeOriginal;

    @Enumerated(EnumType.STRING)
    @Column(name = "decidido_por", length = 20)
    private OrigemDecisaoAgendamento decididoPor;
}
