import 'dart:convert';

import 'package:code_ink/models/user_model.dart';
import 'package:code_ink/services/api_client.dart';
import 'package:code_ink/services/api_exception.dart';
import 'package:code_ink/services/session_store.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const user = UserModel(
    id: 5,
    name: 'Cliente Teste',
    email: 'cliente@example.com',
    phone: '11999999999',
    role: 'CLIENTE',
  );

  setUp(() async {
    FlutterSecureStorage.setMockInitialValues({});
    await SessionStore.clear();
    ApiClient.onUnauthorized = null;
  });

  test('adiciona Bearer automaticamente em endpoint autenticado', () async {
    await SessionStore.save('jwt-de-teste', user);
    final client = ApiClient(
      client: MockClient((request) async {
        expect(request.headers['authorization'], 'Bearer jwt-de-teste');
        return http.Response(jsonEncode({'ok': true}), 200);
      }),
    );

    final response = ApiClient.expectObject(await client.get('/api/teste'));

    expect(response['ok'], isTrue);
  });

  test('não envia Bearer em autenticação pública', () async {
    await SessionStore.save('jwt-antigo', user);
    final client = ApiClient(
      client: MockClient((request) async {
        expect(request.headers.containsKey('authorization'), isFalse);
        return http.Response(jsonEncode({'ok': true}), 200);
      }),
    );

    await client.postJson('/api/auth/login', {
      'email': 'cliente@example.com',
      'senha': 'senha-segura',
    }, authenticated: false);
  });

  test('401 limpa a sessão persistida', () async {
    await SessionStore.save('jwt-expirado', user);
    final client = ApiClient(
      client: MockClient(
        (_) async => http.Response(
          jsonEncode({'message': 'Autenticação necessária.'}),
          401,
        ),
      ),
    );

    await expectLater(
      client.get('/api/agendamentos/meus'),
      throwsA(
        isA<ApiException>().having(
          (error) => error.statusCode,
          'statusCode',
          401,
        ),
      ),
    );
    expect(SessionStore.token, isNull);
    expect(SessionStore.user, isNull);
  });

  test('403 preserva a sessão e mantém mensagem distinta', () async {
    await SessionStore.save('jwt-cliente', user);
    final client = ApiClient(
      client: MockClient(
        (_) async =>
            http.Response(jsonEncode({'message': 'Acesso negado.'}), 403),
      ),
    );

    await expectLater(
      client.get('/api/agendamentos/tatuador/meus'),
      throwsA(
        isA<ApiException>()
            .having((error) => error.statusCode, 'statusCode', 403)
            .having((error) => error.message, 'message', 'Acesso negado.'),
      ),
    );
    expect(SessionStore.token, 'jwt-cliente');
  });

  test('resposta 2xx com JSON inválido é rejeitada', () async {
    final client = ApiClient(
      client: MockClient((_) async => http.Response('<html>erro</html>', 200)),
    );

    await expectLater(
      client.get('/api/portfolios', authenticated: false),
      throwsA(isA<ApiException>()),
    );
  });
}
