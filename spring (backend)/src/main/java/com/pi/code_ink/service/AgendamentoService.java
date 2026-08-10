// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.AgendamentoRequest;
import com.pi.code_ink.dto.AgendamentoResponse;
import com.pi.code_ink.dto.AtualizarOrcamentoAgendamentoRequest;
import com.pi.code_ink.dto.AtualizarStatusAgendamentoRequest;
import com.pi.code_ink.dto.ImagemReferenciaDownload;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.OrigemDecisaoAgendamento;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.BusinessException;
import com.pi.code_ink.exception.ConflictException;
import com.pi.code_ink.exception.ForbiddenException;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.AgendamentoMapper;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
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
    private final ImagemReferenciaStorageService imagemReferenciaStorageService;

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

    @Transactional
    public AgendamentoResponse salvarImagemReferencia(
            Long id,
            List<MultipartFile> imagens,
            String emailUsuarioAutenticado
    ) {
        if (imagens == null || imagens.size() != 1) {
            throw new BusinessException("Envie exatamente uma imagem de referencia.");
        }

        Usuario cliente = buscarUsuarioAutenticado(emailUsuarioAutenticado);
        if (cliente.getPerfil() != Role.CLIENTE) {
            throw new ForbiddenException("Apenas o cliente pode enviar a imagem de referencia.");
        }

        Agendamento agendamento = agendamentoRepository.findByIdParaAtualizacao(id)
                .orElseThrow(() -> new NotFoundException(
                        "Agendamento nao encontrado com o id: " + id
                ));
        validarClienteResponsavel(cliente, agendamento);

        if (agendamento.getImagemReferenciaArquivo() != null) {
            throw new ConflictException("O agendamento ja possui uma imagem de referencia.");
        }

        ImagemReferenciaStorageService.ArquivoArmazenado arquivo =
                imagemReferenciaStorageService.salvar(imagens.get(0));
        agendamento.setImagemReferenciaArquivo(arquivo.identificador());
        agendamento.setImagemReferenciaMimeType(arquivo.mimeType());
        agendamento.setImagemReferenciaNomeOriginal(arquivo.nomeOriginal());

        try {
            Agendamento atualizado = agendamentoRepository.saveAndFlush(agendamento);
            return agendamentoMapper.toResponse(atualizado);
        } catch (RuntimeException exception) {
            imagemReferenciaStorageService.excluir(arquivo.identificador());
            throw exception;
        }
    }

    public ImagemReferenciaDownload buscarImagemReferencia(
            Long id,
            String emailUsuarioAutenticado
    ) {
        Usuario usuario = buscarUsuarioAutenticado(emailUsuarioAutenticado);
        Agendamento agendamento = buscarAgendamento(id);
        validarAcessoImagemReferencia(usuario, agendamento);

        if (agendamento.getImagemReferenciaArquivo() == null) {
            throw new NotFoundException("O agendamento nao possui imagem de referencia.");
        }

        ImagemReferenciaStorageService.ArquivoCarregado arquivo =
                imagemReferenciaStorageService.carregar(agendamento.getImagemReferenciaArquivo());
        return new ImagemReferenciaDownload(
                arquivo.conteudo(),
                agendamento.getImagemReferenciaMimeType(),
                agendamento.getImagemReferenciaNomeOriginal(),
                arquivo.tamanho()
        );
    }

    public AgendamentoResponse atualizarOrcamento(
            Long id,
            AtualizarOrcamentoAgendamentoRequest request
    ) {
        Agendamento agendamento = buscarAgendamento(id);
        return salvarOrcamento(agendamento, request.getOrcamento());
    }

    public AgendamentoResponse atualizarOrcamentoComoTatuador(
            Long id,
            AtualizarOrcamentoAgendamentoRequest request,
            String emailUsuarioAutenticado
    ) {
        Usuario tatuador = buscarUsuarioAutenticado(emailUsuarioAutenticado);
        Agendamento agendamento = buscarAgendamento(id);
        validarTatuadorResponsavel(tatuador, agendamento);
        return salvarOrcamento(agendamento, request.getOrcamento());
    }

    public AgendamentoResponse atualizarStatusComoTatuador(
            Long id,
            AtualizarStatusAgendamentoRequest request,
            String emailUsuarioAutenticado
    ) {
        Usuario tatuador = buscarUsuarioAutenticado(emailUsuarioAutenticado);
        Agendamento agendamento = buscarAgendamento(id);
        validarTatuadorResponsavel(tatuador, agendamento);

        if (!PENDENTE.equals(agendamento.getStatus())) {
            throw new ConflictException("O tatuador so pode decidir agendamentos pendentes.");
        }

        validarDecisaoPermitida(request.getStatus());
        validarOrcamentoParaConfirmacao(agendamento, request.getStatus());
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
            validarOrcamentoParaConfirmacao(agendamento, novoStatus);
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

    private AgendamentoResponse salvarOrcamento(Agendamento agendamento, BigDecimal orcamento) {
        validarOrcamento(orcamento);
        agendamento.setOrcamento(orcamento);
        return agendamentoMapper.toResponse(agendamentoRepository.save(agendamento));
    }

    private void validarOrcamento(BigDecimal orcamento) {
        if (orcamento == null) {
            throw new BusinessException("O orcamento e obrigatorio.");
        }
        if (orcamento.signum() <= 0) {
            throw new BusinessException("O orcamento deve ser maior que zero.");
        }
        if (orcamento.scale() > 2 || orcamento.precision() - orcamento.scale() > 8) {
            throw new BusinessException(
                    "O orcamento deve ter no maximo 8 digitos inteiros e 2 casas decimais."
            );
        }
    }

    private void validarOrcamentoParaConfirmacao(Agendamento agendamento, String novoStatus) {
        if (CONFIRMADO.equals(novoStatus) && !orcamentoValido(agendamento.getOrcamento())) {
            throw new ConflictException(
                    "E necessario definir um orcamento antes de confirmar o agendamento."
            );
        }
    }

    private boolean orcamentoValido(BigDecimal orcamento) {
        return orcamento != null
                && orcamento.signum() > 0
                && orcamento.scale() <= 2
                && orcamento.precision() - orcamento.scale() <= 8;
    }

    private Agendamento buscarAgendamento(Long id) {
        return agendamentoRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Agendamento nao encontrado com o id: " + id));
    }

    private void validarTatuadorResponsavel(Usuario tatuador, Agendamento agendamento) {
        if (!tatuador.getNome().equalsIgnoreCase(agendamento.getArtista())) {
            throw new ForbiddenException("O agendamento nao pertence ao tatuador autenticado.");
        }
    }

    private void validarClienteResponsavel(Usuario cliente, Agendamento agendamento) {
        if (!cliente.getNome().equalsIgnoreCase(agendamento.getCliente())) {
            throw new ForbiddenException("O agendamento nao pertence ao cliente autenticado.");
        }
    }

    private void validarAcessoImagemReferencia(Usuario usuario, Agendamento agendamento) {
        boolean acessoPermitido = switch (usuario.getPerfil()) {
            case ADMIN -> true;
            case CLIENTE -> usuario.getNome().equalsIgnoreCase(agendamento.getCliente());
            case TATUADOR -> usuario.getNome().equalsIgnoreCase(agendamento.getArtista());
        };

        if (!acessoPermitido) {
            throw new ForbiddenException("Acesso negado a imagem de referencia deste agendamento.");
        }
    }

    private Usuario buscarUsuarioAutenticado(String emailUsuarioAutenticado) {
        String emailNormalizado = emailUsuarioAutenticado.trim().toLowerCase(Locale.ROOT);
        return usuarioRepository.findByEmail(emailNormalizado)
                .orElseThrow(() -> new NotFoundException("Usuario autenticado nao encontrado."));
    }
}
