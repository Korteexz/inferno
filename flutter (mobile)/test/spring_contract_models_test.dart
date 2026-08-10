import 'package:code_ink/models/booking_model.dart';
import 'package:code_ink/models/tattoo_model.dart';
import 'package:code_ink/models/tattooer_model.dart';
import 'package:code_ink/models/user_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('contratos Spring', () {
    test('interpreta LoginResponse sem objeto user aninhado', () {
      final user = UserModel.fromLoginJson({
        'token': 'jwt',
        'tipo': 'Bearer',
        'usuarioId': 7,
        'nome': 'Cliente Teste',
        'email': 'cliente@example.com',
        'perfil': 'CLIENTE',
      });

      expect(user.id, 7);
      expect(user.name, 'Cliente Teste');
      expect(user.role, 'CLIENTE');
      expect(user.phone, isEmpty);
    });

    test('interpreta UsuarioAutenticadoResponse', () {
      final user = UserModel.fromAuthenticatedJson({
        'id': 8,
        'nome': 'Tatuador Teste',
        'email': 'tatuador@example.com',
        'telefone': '11999999999',
        'perfil': 'TATUADOR',
      });

      expect(user.phone, '11999999999');
      expect(user.role, 'TATUADOR');
    });

    test('interpreta AgendamentoResponse com orçamento nulo', () {
      final booking = BookingModel.fromJson({
        'id': 12,
        'cliente': 'Cliente Teste',
        'artista': 'Tatuador Teste',
        'data': '10/08/2026',
        'horario': '14:00',
        'status': 'Pendente',
        'projeto': 'Referência própria: floral',
        'orcamento': null,
        'possuiImagemReferencia': false,
        'decididoPor': null,
      });

      expect(booking.budget, isNull);
      expect(booking.isPending, isTrue);
      expect(booking.artist, 'Tatuador Teste');
    });

    test('não mascara campo obrigatório ausente no agendamento', () {
      expect(
        () => BookingModel.fromJson({'id': 12, 'cliente': 'Cliente Teste'}),
        throwsFormatException,
      );
    });

    test('interpreta PortfolioResponse e TatuadorResponse', () {
      final portfolio = TattooModel.fromJson({
        'id': 3,
        'tatuadorId': 9,
        'titulo': 'Arte floral',
        'artista': 'Tatuador Teste',
        'estilo': 'FINELINE',
        'imagemUrl': '/uploads/portfolios/arte.jpg',
        'descricao': 'Arte floral delicada',
        'dataPublicacao': '2026-08-10',
      });
      final tattooer = TattooerModel.fromJson({
        'id': 9,
        'nome': 'Tatuador Teste',
        'estilo': 'FINELINE',
        'biografia': null,
        'fotoUrl': null,
        'totalTrabalhos': 1,
        'totalClientes': 1,
        'totalAgendamentos': 2,
      });

      expect(portfolio.tattooerId, tattooer.id);
      expect(portfolio.style, 'FINELINE');
      expect(tattooer.biography, isEmpty);
    });
  });
}
