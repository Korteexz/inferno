import '../config/api_config.dart';
import '../models/user_model.dart';
import 'api_client.dart';
import 'api_exception.dart';
import 'session_store.dart';

class AuthService {
  static UserModel? get currentUser => SessionStore.user;

  static Future<UserModel> login(String email, String password) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.postJson(ApiConfig.authLogin, {
        'email': email.trim(),
        'senha': password,
      }, authenticated: false),
    );
    final token = response['token'];
    if (token is! String || token.trim().isEmpty) {
      throw const ApiException('A resposta de login não contém um JWT válido.');
    }
    final loginUser = UserModel.fromLoginJson(response);
    await SessionStore.save(token, loginUser);
    try {
      final authenticated = ApiClient.expectObject(
        await ApiClient.instance.get(ApiConfig.authMe),
      );
      final user = UserModel.fromAuthenticatedJson(authenticated);
      await SessionStore.updateUser(user);
      return user;
    } catch (_) {
      await SessionStore.clear();
      rethrow;
    }
  }

  static Future<UserModel?> restoreSession() async {
    await SessionStore.load();
    if (!SessionStore.hasToken) return null;
    try {
      final response = ApiClient.expectObject(
        await ApiClient.instance.get(ApiConfig.authMe),
      );
      final user = UserModel.fromAuthenticatedJson(response);
      await SessionStore.updateUser(user);
      return user;
    } on ApiException catch (error) {
      if (error.isUnauthorized) return null;
      rethrow;
    } on FormatException {
      await SessionStore.clear();
      rethrow;
    }
  }

  static Future<UserModel> register({
    required String name,
    required String email,
    required String password,
    required String phone,
  }) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.postJson(ApiConfig.authRegister, {
        'nome': name.trim(),
        'email': email.trim(),
        'telefone': phone.trim(),
        'senha': password,
      }, authenticated: false),
    );
    return UserModel.fromRegistrationJson(response);
  }

  static Future<void> logout() => SessionStore.clear();

  // Mantidos temporariamente para os arquivos administrativos órfãos. Nenhum
  // deles é exposto pela navegação mobile desta rodada.
  static Future<UserModel> updateProfile({
    required String name,
    required String email,
    required String phone,
    required String cpf,
    required String profileImage,
    String password = '',
  }) => throw UnsupportedError(
    'Edição de perfil não está disponível no contrato atual da API.',
  );

  static Future<UserModel> createStaff({
    required String name,
    required String email,
    required String password,
    required String phone,
    required String role,
    String biography = '',
    String mainStyle = '',
    String instagram = '',
    String profileImage = '',
    int permissionLevel = 1,
  }) => throw UnsupportedError(
    'Administração mobile está fora do escopo desta versão.',
  );

  static Future<UserModel> updateTattooer({
    required int tattooerId,
    required String name,
    required String email,
    required String phone,
    required String profileImage,
    required String biography,
    required String mainStyle,
    required String instagram,
    String password = '',
  }) => throw UnsupportedError(
    'Administração mobile está fora do escopo desta versão.',
  );

  static Future<void> deleteTattooer(int tattooerId) => throw UnsupportedError(
    'Administração mobile está fora do escopo desta versão.',
  );
}
