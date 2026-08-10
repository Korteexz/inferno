// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.service;

import com.pi.code_ink.dto.AdminRequest;
import com.pi.code_ink.dto.AdminResponse;
import com.pi.code_ink.dto.AdminEstatisticasResponse;
import com.pi.code_ink.enums.Role;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.AdminRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final AdminRepository adminRepository;
    private final UsuarioRepository usuarioRepository;
    private final AgendamentoRepository agendamentoRepository;

    public AdminEstatisticasResponse obterEstatisticas() {
        return AdminEstatisticasResponse.builder()
                .totalClientes(usuarioRepository.countByPerfil(Role.CLIENTE))
                .totalTatuadores(usuarioRepository.countByPerfil(Role.TATUADOR))
                .totalAgendamentos(agendamentoRepository.count())
                .totalPendentes(agendamentoRepository.countByStatusIgnoreCase("Pendente"))
                .totalConfirmados(agendamentoRepository.countByStatusIgnoreCase("Confirmado"))
                .build();
    }

    public List<AdminResponse> listarTodos() {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public AdminResponse buscarPorId(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public AdminResponse criar(AdminRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public AdminResponse atualizar(Long id, AdminRequest request) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    public void deletar(Long id) {
        throw new UnsupportedOperationException("Not implemented yet");
    }
}
