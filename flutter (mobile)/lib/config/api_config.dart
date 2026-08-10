import 'package:flutter/foundation.dart';

class ApiConfig {
  // Desenvolvimento:
  // - Web/Desktop: http://localhost:8080
  // - Android Emulator: http://10.0.2.2:8080
  // - Celular fisico: use --dart-define=API_BASE_URL=http://IP_DA_MAQUINA:8080
  static const _customUrl = String.fromEnvironment('API_BASE_URL');
  static const _webDesktopUrl = 'http://localhost:8080';
  static const _androidEmulatorUrl = 'http://10.0.2.2:8080';

  static String get baseUrl {
    final configured = _customUrl.isNotEmpty
        ? _customUrl
        : kIsWeb
        ? _webDesktopUrl
        : defaultTargetPlatform == TargetPlatform.android
        ? _androidEmulatorUrl
        : _webDesktopUrl;
    return configured.replaceFirst(RegExp(r'/+$'), '');
  }

  static const authLogin = '/api/auth/login';
  static const authRegister = '/api/auth/cadastro';
  static const authMe = '/api/auth/me';
  static const appointments = '/api/agendamentos';
  static const tattooers = '/api/tatuadores';
  static const portfolios = '/api/portfolios';

  static Uri uri(String path, [Map<String, dynamic>? queryParameters]) {
    final query = queryParameters?.map(
      (key, value) => MapEntry(key, value.toString()),
    );
    return Uri.parse('$baseUrl$path').replace(queryParameters: query);
  }

  static String resolveResourceUrl(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty || Uri.tryParse(trimmed)?.hasScheme == true) {
      return trimmed;
    }
    return '$baseUrl/${trimmed.replaceFirst(RegExp(r'^/+'), '')}';
  }
}
