import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../models/user_model.dart';

class SessionStore {
  static const _tokenKey = 'codeink.jwt';
  static const _userKey = 'codeink.user';
  static const _storage = FlutterSecureStorage();

  static String? _token;
  static UserModel? _user;

  static String? get token => _token;
  static UserModel? get user => _user;
  static bool get hasToken => _token?.isNotEmpty == true;

  static Future<void> load() async {
    try {
      final token = await _storage.read(key: _tokenKey);
      final storedUser = await _storage.read(key: _userKey);
      _token = token?.trim().isEmpty == true ? null : token?.trim();
      _user = storedUser == null
          ? null
          : UserModel.fromStoredJson(
              Map<String, dynamic>.from(jsonDecode(storedUser) as Map),
            );
      if (_token == null) _user = null;
    } catch (_) {
      await clear();
    }
  }

  static Future<void> save(String token, UserModel user) async {
    final normalizedToken = token.trim();
    if (normalizedToken.isEmpty) {
      throw const FormatException('Token JWT ausente na resposta de login.');
    }
    _token = normalizedToken;
    _user = user;
    try {
      await _storage.write(key: _tokenKey, value: normalizedToken);
      await _storage.write(key: _userKey, value: jsonEncode(user.toJson()));
    } catch (_) {
      await clear();
      rethrow;
    }
  }

  static Future<void> updateUser(UserModel user) async {
    _user = user;
    if (_token != null) {
      await _storage.write(key: _userKey, value: jsonEncode(user.toJson()));
    }
  }

  static Future<void> clear() async {
    _token = null;
    _user = null;
    try {
      await Future.wait([
        _storage.delete(key: _tokenKey),
        _storage.delete(key: _userKey),
      ]);
    } catch (_) {
      // A sessão em memória já foi invalidada. Falhas do cofre não podem
      // impedir logout nem manter o app autenticado nesta execução.
    }
  }
}
