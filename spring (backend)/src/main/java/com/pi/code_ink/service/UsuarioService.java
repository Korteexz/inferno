// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.UsuarioRequest;
import com.pi.code_ink.dto.UsuarioResponse;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.exception.BusinessException;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.UsuarioMapper;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioMapper usuarioMapper;

    public List<UsuarioResponse> listarTodos() {
        return usuarioRepository.findAll().stream()
                .map(usuarioMapper::toResponse)
                .toList();
    }

    public UsuarioResponse promoverParaTatuador(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Usuario nao encontrado com o id: " + id));

        if (usuario.getPerfil() != Role.CLIENTE) {
            throw new BusinessException("Somente clientes podem ser promovidos a tatuador.");
        }

        usuario.setPerfil(Role.TATUADOR);
        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    public UsuarioResponse buscarPorId(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public UsuarioResponse criar(UsuarioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public UsuarioResponse atualizar(Long id, UsuarioRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public void deletar(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }
}
