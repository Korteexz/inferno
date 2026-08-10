// Estrutura gerada automaticamente a partir do contrato dos services do Angular.
// Apenas esqueleto: sem regras de negocio, sem integracao com banco, sem validacoes.

package com.pi.code_ink.controller;

import com.pi.code_ink.dto.AgendamentoRequest;
import com.pi.code_ink.dto.AgendamentoResponse;
import com.pi.code_ink.dto.AtualizarOrcamentoAgendamentoRequest;
import com.pi.code_ink.dto.AtualizarStatusAgendamentoRequest;
import com.pi.code_ink.dto.ImagemReferenciaDownload;
import com.pi.code_ink.service.AgendamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;
import java.nio.charset.StandardCharsets;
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

    @PostMapping(value = "/{id}/referencia", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AgendamentoResponse> salvarImagemReferencia(
            @PathVariable Long id,
            @RequestPart(value = "imagem", required = false) List<MultipartFile> imagens,
            Principal principal
    ) {
        return ResponseEntity.ok(
                agendamentoService.salvarImagemReferencia(id, imagens, principal.getName())
        );
    }

    @GetMapping("/{id}/referencia")
    public ResponseEntity<Resource> buscarImagemReferencia(
            @PathVariable Long id,
            Principal principal
    ) {
        ImagemReferenciaDownload imagem =
                agendamentoService.buscarImagemReferencia(id, principal.getName());
        MediaType mediaType = MediaType.parseMediaType(imagem.mimeType());
        ContentDisposition disposicao = ContentDisposition.inline()
                .filename(imagem.nomeOriginal(), StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .contentLength(imagem.tamanho())
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposicao.toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(imagem.conteudo());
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
