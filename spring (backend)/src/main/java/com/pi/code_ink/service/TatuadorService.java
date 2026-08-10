// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.TatuadorRequest;
import com.pi.code_ink.dto.TatuadorResponse;
import com.pi.code_ink.entity.Tatuador;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.TatuadorMapper;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.PortfolioRepository;
import com.pi.code_ink.repository.TatuadorRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class TatuadorService {

    private final TatuadorRepository tatuadorRepository;
    private final UsuarioRepository usuarioRepository;
    private final PortfolioRepository portfolioRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final TatuadorMapper tatuadorMapper;
    private final ImagemStorageService imagemStorageService;

    public List<TatuadorResponse> listarTodos() {
        return usuarioRepository.findAllByPerfilOrderByNomeAsc(Role.TATUADOR).stream()
                .map(this::toResponse)
                .toList();
    }

    public TatuadorResponse buscarPorId(Long id) {
        Usuario usuario = usuarioRepository.findByIdAndPerfil(id, Role.TATUADOR)
                .orElseThrow(() -> new NotFoundException("Tatuador nao encontrado com o id: " + id));
        return toResponse(usuario);
    }

    public TatuadorResponse buscarMeuPerfil(String emailUsuarioAutenticado) {
        return toResponse(buscarUsuarioTatuador(emailUsuarioAutenticado));
    }

    public TatuadorResponse atualizarMinhaFoto(
            String emailUsuarioAutenticado,
            MultipartFile foto
    ) {
        Usuario usuario = buscarUsuarioTatuador(emailUsuarioAutenticado);
        Tatuador perfil = tatuadorRepository.findByUsuarioId(usuario.getId())
                .orElseGet(() -> Tatuador.builder().usuario(usuario).build());
        String fotoAnterior = perfil.getFotoUrl();
        String novaFoto = imagemStorageService.salvar(foto, "perfis");

        try {
            perfil.setFotoUrl(novaFoto);
            tatuadorRepository.save(perfil);
        } catch (RuntimeException exception) {
            imagemStorageService.excluir(novaFoto);
            throw exception;
        }

        imagemStorageService.excluir(fotoAnterior);
        return toResponse(usuario);
    }

    public TatuadorResponse criar(TatuadorRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public TatuadorResponse atualizar(Long id, TatuadorRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public void deletar(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    private TatuadorResponse toResponse(Usuario usuario) {
        Tatuador perfil = tatuadorRepository.findByUsuarioId(usuario.getId()).orElse(null);
        return tatuadorMapper.toResponse(
                usuario,
                perfil,
                portfolioRepository.countByTatuadorId(usuario.getId()),
                agendamentoRepository.countClientesDistintosPorArtista(usuario.getNome()),
                agendamentoRepository.countByArtistaIgnoreCase(usuario.getNome())
        );
    }

    private Usuario buscarUsuarioTatuador(String emailUsuarioAutenticado) {
        String email = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmail(email)
                .filter(usuario -> usuario.getPerfil() == Role.TATUADOR)
                .orElseThrow(() -> new NotFoundException("Tatuador autenticado nao encontrado."));
    }
}
