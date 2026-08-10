// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.repository;

import com.pi.code_ink.entity.Portfolio;
import com.pi.code_ink.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PortfolioRepository extends JpaRepository<Portfolio, Long> {

    List<Portfolio> findAllByTatuadorPerfilOrderByDataPublicacaoDescIdDesc(Role perfil);

    List<Portfolio> findAllByTatuadorIdAndTatuadorPerfilOrderByDataPublicacaoDescIdDesc(
            Long tatuadorId,
            Role perfil
    );

    Optional<Portfolio> findByIdAndTatuadorPerfil(Long id, Role perfil);

    Optional<Portfolio> findByIdAndTatuadorId(Long id, Long tatuadorId);

    long countByTatuadorId(Long tatuadorId);
}
