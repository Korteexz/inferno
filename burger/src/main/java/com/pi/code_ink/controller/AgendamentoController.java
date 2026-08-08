// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.controller;

import com.pi.code_ink.dto.AgendamentoRequest;
import com.pi.code_ink.dto.AgendamentoResponse;
import com.pi.code_ink.dto.AtualizarOrcamentoAgendamentoRequest;
import com.pi.code_ink.dto.AtualizarStatusAgendamentoRequest;
import com.pi.code_ink.service.AgendamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/agendamentos")
@RequiredArgsConstructor
public class AgendamentoController {

    private final AgendamentoService agendamentoService;

    @GetMapping
    public ResponseEntity<List<AgendamentoResponse>> listarTodos() {
        return ResponseEntity.ok(agendamentoService.listarTodos());
    }

    @GetMapping("/meus")
    public ResponseEntity<List<AgendamentoResponse>> listarMeus(Principal principal) {
        return ResponseEntity.ok(agendamentoService.listarMeus(principal.getName()));
    }

    @GetMapping("/tatuador/meus")
    public ResponseEntity<List<AgendamentoResponse>> listarMeusDoTatuador(Principal principal) {
        return ResponseEntity.ok(agendamentoService.listarMeusDoTatuador(principal.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AgendamentoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(agendamentoService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<AgendamentoResponse> criar(@Valid @RequestBody AgendamentoRequest request) {
        return ResponseEntity.ok(agendamentoService.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AgendamentoResponse> atualizar(@PathVariable Long id, @Valid @RequestBody AgendamentoRequest request) {
        return ResponseEntity.ok(agendamentoService.atualizar(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<AgendamentoResponse> atualizarStatus(
            @PathVariable Long id,
            @Valid @RequestBody AtualizarStatusAgendamentoRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.atualizarStatus(id, request));
    }

    @PatchMapping("/{id}/orcamento")
    public ResponseEntity<AgendamentoResponse> atualizarOrcamento(
            @PathVariable Long id,
            @Valid @RequestBody AtualizarOrcamentoAgendamentoRequest request
    ) {
        return ResponseEntity.ok(agendamentoService.atualizarOrcamento(id, request));
    }

    @PatchMapping("/tatuador/{id}/status")
    public ResponseEntity<AgendamentoResponse> atualizarStatusComoTatuador(
            @PathVariable Long id,
            @Valid @RequestBody AtualizarStatusAgendamentoRequest request,
            Principal principal
    ) {
        return ResponseEntity.ok(
                agendamentoService.atualizarStatusComoTatuador(id, request, principal.getName())
        );
    }

    @PatchMapping("/tatuador/{id}/orcamento")
    public ResponseEntity<AgendamentoResponse> atualizarOrcamentoComoTatuador(
            @PathVariable Long id,
            @Valid @RequestBody AtualizarOrcamentoAgendamentoRequest request,
            Principal principal
    ) {
        return ResponseEntity.ok(
                agendamentoService.atualizarOrcamentoComoTatuador(
                        id,
                        request,
                        principal.getName()
                )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        agendamentoService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
