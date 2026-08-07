// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.controller;

import com.pi.code_ink.dto.TatuadorRequest;
import com.pi.code_ink.dto.TatuadorResponse;
import com.pi.code_ink.service.TatuadorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/tatuadores")
@RequiredArgsConstructor
public class TatuadorController {

    private final TatuadorService tatuadorService;

    @GetMapping
    public ResponseEntity<List<TatuadorResponse>> listarTodos() {
        return ResponseEntity.ok(tatuadorService.listarTodos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TatuadorResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(tatuadorService.buscarPorId(id));
    }

    @GetMapping("/me")
    public ResponseEntity<TatuadorResponse> buscarMeuPerfil(Principal principal) {
        return ResponseEntity.ok(tatuadorService.buscarMeuPerfil(principal.getName()));
    }

    @PutMapping(value = "/me/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TatuadorResponse> atualizarMinhaFoto(
            @RequestPart("foto") MultipartFile foto,
            Principal principal
    ) {
        return ResponseEntity.ok(tatuadorService.atualizarMinhaFoto(principal.getName(), foto));
    }

    @PostMapping
    public ResponseEntity<TatuadorResponse> criar(@Valid @RequestBody TatuadorRequest request) {
        return ResponseEntity.ok(tatuadorService.criar(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TatuadorResponse> atualizar(@PathVariable Long id, @Valid @RequestBody TatuadorRequest request) {
        return ResponseEntity.ok(tatuadorService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        tatuadorService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
