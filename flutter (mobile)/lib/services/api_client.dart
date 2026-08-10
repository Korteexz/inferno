import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

import '../config/api_config.dart';
import 'api_exception.dart';
import 'session_store.dart';

class ApiClient {
  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  static final ApiClient instance = ApiClient();
  static void Function()? onUnauthorized;

  final http.Client _client;
  static const _timeout = Duration(seconds: 20);

  Future<Object?> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    bool authenticated = true,
  }) async {
    final response = await _request(
      () => _client.get(
        ApiConfig.uri(path, queryParameters),
        headers: _headers(authenticated: authenticated),
      ),
      authenticated: authenticated,
    );
    return _decode(response);
  }

  Future<Object?> postJson(
    String path,
    Map<String, dynamic> body, {
    bool authenticated = true,
  }) async {
    final response = await _request(
      () => _client.post(
        ApiConfig.uri(path),
        headers: _headers(authenticated: authenticated, json: true),
        body: jsonEncode(body),
      ),
      authenticated: authenticated,
    );
    return _decode(response);
  }

  Future<Object?> patchJson(String path, Map<String, dynamic> body) async {
    final response = await _request(
      () => _client.patch(
        ApiConfig.uri(path),
        headers: _headers(authenticated: true, json: true),
        body: jsonEncode(body),
      ),
      authenticated: true,
    );
    return _decode(response);
  }

  Future<Object?> delete(String path) async {
    final response = await _request(
      () => _client.delete(
        ApiConfig.uri(path),
        headers: _headers(authenticated: true),
      ),
      authenticated: true,
    );
    return _decode(response);
  }

  Future<Object?> multipart({
    required String method,
    required String path,
    required Map<String, String> fields,
    required String fileField,
    required Uint8List fileBytes,
    required String fileName,
    required String contentType,
  }) async {
    try {
      final request = http.MultipartRequest(method, ApiConfig.uri(path));
      request.headers.addAll(_headers(authenticated: true));
      request.fields.addAll(fields);
      request.files.add(
        http.MultipartFile.fromBytes(
          fileField,
          fileBytes,
          filename: fileName,
          contentType: MediaType.parse(contentType),
        ),
      );
      final streamed = await request.send().timeout(_timeout);
      final response = await http.Response.fromStream(
        streamed,
      ).timeout(_timeout);
      await _handleAuthenticationFailure(response, authenticated: true);
      return _decode(response);
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException('A API demorou demais para responder.');
    } on http.ClientException {
      throw const ApiException(
        'Não foi possível conectar à API. Verifique o endereço e o servidor.',
      );
    }
  }

  Map<String, String> _headers({
    required bool authenticated,
    bool json = false,
  }) {
    final headers = <String, String>{'Accept': 'application/json'};
    if (json) headers['Content-Type'] = 'application/json';
    final token = SessionStore.token;
    if (authenticated && token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  Future<http.Response> _request(
    Future<http.Response> Function() send, {
    required bool authenticated,
  }) async {
    try {
      final response = await send().timeout(_timeout);
      await _handleAuthenticationFailure(
        response,
        authenticated: authenticated,
      );
      return response;
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException('A API demorou demais para responder.');
    } on http.ClientException {
      throw const ApiException(
        'Não foi possível conectar à API. Verifique o endereço e o servidor.',
      );
    }
  }

  Future<void> _handleAuthenticationFailure(
    http.Response response, {
    required bool authenticated,
  }) async {
    if (authenticated && response.statusCode == 401) {
      await SessionStore.clear();
      onUnauthorized?.call();
    }
  }

  Object? _decode(http.Response response) {
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(
        _errorMessage(response),
        statusCode: response.statusCode,
      );
    }
    if (response.body.trim().isEmpty) return null;
    try {
      return jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      throw ApiException(
        'A API retornou uma resposta JSON inválida.',
        statusCode: response.statusCode,
      );
    }
  }

  String _errorMessage(http.Response response) {
    if (response.body.trim().isNotEmpty) {
      try {
        final body = jsonDecode(utf8.decode(response.bodyBytes));
        if (body is Map && body['message'] is String) {
          final message = (body['message'] as String).trim();
          if (message.isNotEmpty) return message;
        }
      } on FormatException {
        // Usa uma mensagem segura baseada no status.
      }
    }
    return switch (response.statusCode) {
      400 => 'Os dados enviados são inválidos.',
      401 => 'Sua sessão expirou. Entre novamente.',
      403 => 'Você não tem permissão para realizar esta ação.',
      404 => 'O recurso solicitado não foi encontrado.',
      409 => 'A ação conflita com o estado atual do recurso.',
      _ => 'A API retornou o erro ${response.statusCode}.',
    };
  }

  static Map<String, dynamic> expectObject(Object? value) {
    if (value is Map) return Map<String, dynamic>.from(value);
    throw const ApiException('A API retornou um objeto JSON inválido.');
  }

  static List<Map<String, dynamic>> expectObjectList(Object? value) {
    if (value is! List) {
      throw const ApiException('A API retornou uma lista JSON inválida.');
    }
    try {
      return value
          .map((item) => Map<String, dynamic>.from(item as Map))
          .toList();
    } catch (_) {
      throw const ApiException('A API retornou itens JSON inválidos.');
    }
  }
}
