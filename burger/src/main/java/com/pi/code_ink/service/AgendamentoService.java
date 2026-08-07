// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.AgendamentoRequest;
import com.pi.code_ink.dto.AgendamentoResponse;
import com.pi.code_ink.dto.AtualizarStatusAgendamentoRequest;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.OrigemDecisaoAgendamento;
import com.pi.code_ink.exception.ConflictException;
import com.pi.code_ink.exception.ForbiddenException;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.AgendamentoMapper;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AgendamentoService {

    private static final String PENDENTE = "Pendente";
    private static final String CONFIRMADO = "Confirmado";
    private static final String CANCELADO = "Cancelado";

    private final AgendamentoRepository agendamentoRepository;
    private final AgendamentoMapper agendamentoMapper;
    private final UsuarioRepository usuarioRepository;

    public List<AgendamentoResponse> listarTodos() {
        return agendamentoRepository.findAll().stream()
                .map(agendamentoMapper::toResponse)
                .collect(Collectors.toList());
    }

    public List<AgendamentoResponse> listarMeus(String emailUsuarioAutenticado) {
        String emailNormalizado = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByEmail(emailNormalizado)
                .orElseThrow(() -> new NotFoundException("Usuario autenticado nao encontrado."));

        return agendamentoRepository.findAllByClienteIgnoreCase(usuario.getNome()).stream()
                .map(agendamentoMapper::toResponse)
                .collect(Collectors.toList());
    }

    public List<AgendamentoResponse> listarMeusDoTatuador(String emailUsuarioAutenticado) {
        String emailNormalizado = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByEmail(emailNormalizado)
                .orElseThrow(() -> new NotFoundException("Usuario autenticado nao encontrado."));

        return agendamentoRepository.findAllByArtistaIgnoreCase(usuario.getNome()).stream()
                .map(agendamentoMapper::toResponse)
                .collect(Collectors.toList());
    }

    public AgendamentoResponse buscarPorId(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public AgendamentoResponse criar(AgendamentoRequest request) {
        Agendamento agendamento = agendamentoMapper.toEntity(request);
        Agendamento agendamentoSalvo = agendamentoRepository.save(agendamento);
        return agendamentoMapper.toResponse(agendamentoSalvo);
    }

    public AgendamentoResponse atualizar(Long id, AgendamentoRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public AgendamentoResponse atualizarStatus(Long id, AtualizarStatusAgendamentoRequest request) {
        Agendamento agendamento = agendamentoRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Agendamento nao encontrado com o id: " + id));

        aplicarDecisaoDoAdmin(agendamento, request.getStatus());

        Agendamento agendamentoAtualizado = agendamentoRepository.save(agendamento);
        return agendamentoMapper.toResponse(agendamentoAtualizado);
    }

    public AgendamentoResponse atualizarStatusComoTatuador(
            Long id,
            AtualizarStatusAgendamentoRequest request,
            String emailUsuarioAutenticado
    ) {
        Usuario tatuador = buscarUsuarioAutenticado(emailUsuarioAutenticado);
        Agendamento agendamento = agendamentoRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Agendamento nao encontrado com o id: " + id));

        if (!tatuador.getNome().equalsIgnoreCase(agendamento.getArtista())) {
            throw new ForbiddenException("O agendamento nao pertence ao tatuador autenticado.");
        }

        if (!PENDENTE.equals(agendamento.getStatus())) {
            throw new ConflictException("O tatuador so pode decidir agendamentos pendentes.");
        }

        validarDecisaoPermitida(request.getStatus());
        agendamento.setStatus(request.getStatus());
        agendamento.setDecididoPor(OrigemDecisaoAgendamento.TATUADOR);

        Agendamento agendamentoAtualizado = agendamentoRepository.save(agendamento);
        return agendamentoMapper.toResponse(agendamentoAtualizado);
    }

    public void deletar(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    private void aplicarDecisaoDoAdmin(Agendamento agendamento, String novoStatus) {
        if (PENDENTE.equals(agendamento.getStatus())) {
            validarDecisaoPermitida(novoStatus);
            agendamento.setStatus(novoStatus);
            agendamento.setDecididoPor(OrigemDecisaoAgendamento.ADMIN);
            return;
        }

        boolean cancelamentoAposConfirmacaoDoTatuador =
                CONFIRMADO.equals(agendamento.getStatus())
                        && CANCELADO.equals(novoStatus)
                        && OrigemDecisaoAgendamento.TATUADOR.equals(agendamento.getDecididoPor());

        if (cancelamentoAposConfirmacaoDoTatuador) {
            agendamento.setStatus(CANCELADO);
            agendamento.setDecididoPor(OrigemDecisaoAgendamento.ADMIN);
            return;
        }

        throw new ConflictException("A transicao de status solicitada nao e permitida para o Admin.");
    }

    private void validarDecisaoPermitida(String novoStatus) {
        if (!CONFIRMADO.equals(novoStatus) && !CANCELADO.equals(novoStatus)) {
            throw new ConflictException("Apenas confirmar ou cancelar sao acoes permitidas.");
        }
    }

    private Usuario buscarUsuarioAutenticado(String emailUsuarioAutenticado) {
        String emailNormalizado = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmail(emailNormalizado)
                .orElseThrow(() -> new NotFoundException("Usuario autenticado nao encontrado."));
    }
}
