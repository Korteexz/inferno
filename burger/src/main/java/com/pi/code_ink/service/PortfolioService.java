// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.PortfolioRequest;
import com.pi.code_ink.dto.PortfolioResponse;
import com.pi.code_ink.dto.PortfolioUploadRequest;
import com.pi.code_ink.entity.Portfolio;
import com.pi.code_ink.entity.Tatuador;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.exception.ForbiddenException;
import com.pi.code_ink.mapper.PortfolioMapper;
import com.pi.code_ink.repository.PortfolioRepository;
import com.pi.code_ink.repository.TatuadorRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final TatuadorRepository tatuadorRepository;
    private final PortfolioMapper portfolioMapper;
    private final UsuarioRepository usuarioRepository;
    private final ImagemStorageService imagemStorageService;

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

    public List<PortfolioResponse> listarMeus(String emailUsuarioAutenticado) {
        Usuario tatuador = buscarTatuadorAutenticado(emailUsuarioAutenticado);
        return listarPorTatuador(tatuador.getId());
    }

    public PortfolioResponse criarMeu(
            PortfolioUploadRequest request,
            String emailUsuarioAutenticado
    ) {
        Usuario tatuador = buscarTatuadorAutenticado(emailUsuarioAutenticado);
        String imagemUrl = imagemStorageService.salvar(request.getImagem(), "portfolios");
        String descricao = request.getDescricao().trim();
        Portfolio portfolio = Portfolio.builder()
                .tatuador(tatuador)
                .titulo(criarTitulo(descricao))
                .imagemUrl(imagemUrl)
                .descricao(descricao)
                .dataPublicacao(request.getData())
                .build();

        try {
            return toResponse(portfolioRepository.save(portfolio));
        } catch (RuntimeException exception) {
            imagemStorageService.excluir(imagemUrl);
            throw exception;
        }
    }

    public void deletarMeu(Long id, String emailUsuarioAutenticado) {
        Usuario tatuador = buscarTatuadorAutenticado(emailUsuarioAutenticado);
        Portfolio portfolio = portfolioRepository.findByIdAndTatuadorId(id, tatuador.getId())
                .orElseThrow(() -> new ForbiddenException(
                        "O trabalho nao pertence ao tatuador autenticado."
                ));
        excluirPortfolio(portfolio);
    }

    public PortfolioResponse criar(PortfolioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public PortfolioResponse atualizar(Long id, PortfolioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public void deletar(Long id) {
        Portfolio portfolio = portfolioRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Portfolio nao encontrado com o id: " + id));
        excluirPortfolio(portfolio);
    }

    private PortfolioResponse toResponse(Portfolio portfolio) {
        String estilo = tatuadorRepository.findByUsuarioId(portfolio.getTatuador().getId())
                .map(Tatuador::getEstilo)
                .orElse(null);
        return portfolioMapper.toResponse(portfolio, estilo);
    }

    private Usuario buscarTatuadorAutenticado(String emailUsuarioAutenticado) {
        String email = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmail(email)
                .filter(usuario -> usuario.getPerfil() == Role.TATUADOR)
                .orElseThrow(() -> new NotFoundException("Tatuador autenticado nao encontrado."));
    }

    private String criarTitulo(String descricao) {
        return descricao.length() <= 150 ? descricao : descricao.substring(0, 147) + "...";
    }

    private void excluirPortfolio(Portfolio portfolio) {
        portfolioRepository.delete(portfolio);
        imagemStorageService.excluir(portfolio.getImagemUrl());
    }
}
