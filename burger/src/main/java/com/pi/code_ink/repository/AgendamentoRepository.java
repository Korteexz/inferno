// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.repository;

import com.pi.code_ink.entity.Agendamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {

    List<Agendamento> findAllByClienteIgnoreCase(String cliente);

    List<Agendamento> findAllByArtistaIgnoreCase(String artista);

    long countByArtistaIgnoreCase(String artista);

    long countByStatusIgnoreCase(String status);

    @Query("select count(distinct a.cliente) from Agendamento a where lower(a.artista) = lower(:artista)")
    long countClientesDistintosPorArtista(@Param("artista") String artista);
}
