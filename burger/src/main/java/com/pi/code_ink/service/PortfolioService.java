// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.PortfolioRequest;
import com.pi.code_ink.dto.PortfolioResponse;
import com.pi.code_ink.entity.Portfolio;
import com.pi.code_ink.entity.Tatuador;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.PortfolioMapper;
import com.pi.code_ink.repository.PortfolioRepository;
import com.pi.code_ink.repository.TatuadorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final TatuadorRepository tatuadorRepository;
    private final PortfolioMapper portfolioMapper;

    public List<PortfolioResponse> listarTodos() {
        return portfolioRepository.findAllByTatuadorPerfilOrderByDataPublicacaoDescIdDesc(Role.TATUADOR)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public PortfolioResponse buscarPorId(Long id) {
        Portfolio portfolio = portfolioRepository.findByIdAndTatuadorPerfil(id, Role.TATUADOR)
                .orElseThrow(() -> new NotFoundException("Portfolio nao encontrado com o id: " + id));
        return toResponse(portfolio);
    }

    public List<PortfolioResponse> listarPorTatuador(Long tatuadorId) {
        return portfolioRepository
                .findAllByTatuadorIdAndTatuadorPerfilOrderByDataPublicacaoDescIdDesc(
                        tatuadorId,
                        Role.TATUADOR
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public PortfolioResponse criar(PortfolioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public PortfolioResponse atualizar(Long id, PortfolioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public void deletar(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    private PortfolioResponse toResponse(Portfolio portfolio) {
        String estilo = tatuadorRepository.findByUsuarioId(portfolio.getTatuador().getId())
                .map(Tatuador::getEstilo)
                .orElse(null);
        return portfolioMapper.toResponse(portfolio, estilo);
    }
}
