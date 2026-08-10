package com.pi.code_ink.service;

import com.pi.code_ink.dto.AgendamentoResponse;
import com.pi.code_ink.dto.AtualizarStatusAgendamentoRequest;
import com.pi.code_ink.entity.Agendamento;
import com.pi.code_ink.entity.Usuario;
import com.pi.code_ink.exception.NotFoundException;
import com.pi.code_ink.mapper.AgendamentoMapper;
import com.pi.code_ink.repository.AgendamentoRepository;
import com.pi.code_ink.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AgendamentoServiceTest {

    private AgendamentoRepository agendamentoRepository;
    private UsuarioRepository usuarioRepository;
    private AgendamentoService agendamentoService;

    @BeforeEach
    void setUp() {
        agendamentoRepository = mock(AgendamentoRepository.class);
        usuarioRepository = mock(UsuarioRepository.class);
        agendamentoService = new AgendamentoService(
                agendamentoRepository,
                new AgendamentoMapper(),
                usuarioRepository,
                mock(ImagemReferenciaStorageService.class)
        );
    }

    @Test
    void deveRetornarListaVaziaQuandoClienteNaoPossuirAgendamentos() {
        Usuario cliente = Usuario.builder().nome("Cliente A").email("cliente.a@exemplo.com").build();
        when(usuarioRepository.findByEmail("cliente.a@exemplo.com")).thenReturn(Optional.of(cliente));
        when(agendamentoRepository.findAllByClienteIgnoreCase("Cliente A")).thenReturn(List.of());

        List<AgendamentoResponse> resposta = agendamentoService.listarMeus("CLIENTE.A@EXEMPLO.COM");

        assertEquals(0, resposta.size());
        verify(agendamentoRepository).findAllByClienteIgnoreCase("Cliente A");
    }

    @Test
    void deveRetornarUmAgendamentoDoClienteAutenticado() {
        Usuario cliente = Usuario.builder().nome("Cliente A").email("cliente.a@exemplo.com").build();
        Agendamento agendamento = criarAgendamento(1L, "Cliente A", "Pendente");
        when(usuarioRepository.findByEmail("cliente.a@exemplo.com")).thenReturn(Optional.of(cliente));
        when(agendamentoRepository.findAllByClienteIgnoreCase("Cliente A"))
                .thenReturn(List.of(agendamento));

        List<AgendamentoResponse> resposta = agendamentoService.listarMeus("cliente.a@exemplo.com");

        assertEquals(1, resposta.size());
        assertEquals("Cliente A", resposta.getFirst().getCliente());
        assertEquals("Pendente", resposta.getFirst().getStatus());
    }

    @Test
    void deveRetornarVariosStatusSemIncluirOutroCliente() {
        Usuario cliente = Usuario.builder().nome("Cliente A").email("cliente.a@exemplo.com").build();
        List<Agendamento> agendamentosDoCliente = List.of(
                criarAgendamento(1L, "Cliente A", "Pendente"),
                criarAgendamento(2L, "Cliente A", "Confirmado"),
                criarAgendamento(3L, "Cliente A", "Cancelado")
        );
        when(usuarioRepository.findByEmail("cliente.a@exemplo.com")).thenReturn(Optional.of(cliente));
        when(agendamentoRepository.findAllByClienteIgnoreCase("Cliente A"))
                .thenReturn(agendamentosDoCliente);

        List<AgendamentoResponse> resposta = agendamentoService.listarMeus("cliente.a@exemplo.com");

        assertEquals(3, resposta.size());
        assertEquals(List.of("Pendente", "Confirmado", "Cancelado"),
                resposta.stream().map(AgendamentoResponse::getStatus).toList());
        assertEquals(0, resposta.stream().filter(item -> "Cliente B".equals(item.getCliente())).count());
        verify(agendamentoRepository).findAllByClienteIgnoreCase("Cliente A");
    }

    @Test
    void deveRetornarSomenteAgendamentosDoTatuadorAutenticado() {
        Usuario tatuador = Usuario.builder()
                .nome("Artista A")
                .email("artista.a@exemplo.com")
                .build();
        List<Agendamento> agendamentosDoTatuador = List.of(
                criarAgendamentoDoArtista(10L, "Cliente A", "Artista A"),
                criarAgendamentoDoArtista(11L, "Cliente B", "Artista A")
        );
        when(usuarioRepository.findByEmail("artista.a@exemplo.com")).thenReturn(Optional.of(tatuador));
        when(agendamentoRepository.findAllByArtistaIgnoreCase("Artista A"))
                .thenReturn(agendamentosDoTatuador);

        List<AgendamentoResponse> resposta =
                agendamentoService.listarMeusDoTatuador(" ARTISTA.A@EXEMPLO.COM ");

        assertEquals(2, resposta.size());
        assertEquals(0, resposta.stream().filter(item -> "Artista B".equals(item.getArtista())).count());
        verify(agendamentoRepository).findAllByArtistaIgnoreCase("Artista A");
        verify(agendamentoRepository, never()).findAll();
    }

    @Test
    void deveAtualizarSomenteOStatusDoAgendamento() {
        Agendamento agendamento = Agendamento.builder()
                .id(1L)
                .cliente("Joao Silva")
                .artista("Lucas Oliveira")
                .data("30/08/2026")
                .horario("15:00")
                .status("Pendente")
                .projeto("Inspiracao do portfolio")
                .orcamento(new BigDecimal("350.00"))
                .build();
        AtualizarStatusAgendamentoRequest request = new AtualizarStatusAgendamentoRequest();
        request.setStatus("Confirmado");

        when(agendamentoRepository.findById(1L)).thenReturn(Optional.of(agendamento));
        when(agendamentoRepository.save(agendamento)).thenReturn(agendamento);

        AgendamentoResponse response = agendamentoService.atualizarStatus(1L, request);

        assertEquals("Confirmado", response.getStatus());
        assertEquals("Joao Silva", response.getCliente());
        assertEquals("Lucas Oliveira", response.getArtista());
        assertEquals("30/08/2026", response.getData());
        assertEquals("15:00", response.getHorario());
        assertEquals("Inspiracao do portfolio", response.getProjeto());
        assertEquals(new BigDecimal("350.00"), response.getOrcamento());
        verify(agendamentoRepository).save(agendamento);
    }

    @Test
    void deveLancarExcecaoQuandoAgendamentoNaoExistir() {
        AtualizarStatusAgendamentoRequest request = new AtualizarStatusAgendamentoRequest();
        request.setStatus("Cancelado");
        when(agendamentoRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                NotFoundException.class,
                () -> agendamentoService.atualizarStatus(99L, request)
        );

        verify(agendamentoRepository, never()).save(any());
    }

    private Agendamento criarAgendamento(Long id, String cliente, String status) {
        return Agendamento.builder()
                .id(id)
                .cliente(cliente)
                .artista("Artista Teste")
                .data("30/08/2026")
                .horario("14:00")
                .status(status)
                .projeto("Projeto Teste")
                .build();
    }

    private Agendamento criarAgendamentoDoArtista(Long id, String cliente, String artista) {
        return Agendamento.builder()
                .id(id)
                .cliente(cliente)
                .artista(artista)
                .data("30/08/2026")
                .horario("14:00")
                .status("Pendente")
                .projeto("Projeto Teste")
                .build();
    }
}
