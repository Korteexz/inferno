// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.controller;

import com.pi.code_ink.dto.PortfolioRequest;
import com.pi.code_ink.dto.PortfolioResponse;
import com.pi.code_ink.dto.PortfolioUploadRequest;
import com.pi.code_ink.service.PortfolioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/portfolios")
@RequiredArgsConstructor
public class PortfolioController {

    private final PortfolioService portfolioService;

    @GetMapping
    public ResponseEntity<List<PortfolioResponse>> listarTodos(
            @RequestParam(required = false) Long tatuadorId
    ) {
        return ResponseEntity.ok(
                tatuadorId == null
                        ? portfolioService.listarTodos()
                        : portfolioService.listarPorTatuador(tatuadorId)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<PortfolioResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(portfolioService.buscarPorId(id));
    }

    @GetMapping("/meus")
    public ResponseEntity<List<PortfolioResponse>> listarMeus(Principal principal) {
        return ResponseEntity.ok(portfolioService.listarMeus(principal.getName()));
    }

    @PostMapping(value = "/meus", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PortfolioResponse> criarMeu(
            @Valid @ModelAttribute PortfolioUploadRequest request,
            Principal principal
    ) {
        return ResponseEntity.ok(portfolioService.criarMeu(request, principal.getName()));
    }

    @DeleteMapping("/meus/{id}")
    public ResponseEntity<Void> deletarMeu(@PathVariable Long id, Principal principal) {
        portfolioService.deletarMeu(id, principal.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping
    public ResponseEntity<PortfolioResponse> criar(@Valid @RequestBody PortfolioRequest request) {
        return ResponseEntity.ok(portfolioService.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PortfolioResponse> atualizar(@PathVariable Long id, @Valid @RequestBody PortfolioRequest request) {
        return ResponseEntity.ok(portfolioService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        portfolioService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
