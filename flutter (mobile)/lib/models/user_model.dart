class UserModel {
  const UserModel({
    required this.id,
    required this.name,
    required this.email,
    this.phone = '',
    required this.role,
    this.cpf = '',
    this.profileImage = '',
    this.biography = '',
    this.mainStyle = '',
    this.instagram = '',
  });

  final int id;
  final String name;
  final String email;
  final String phone;
  final String role;

  // Mantidos temporariamente para que telas órfãs continuem compilando até a
  // auditoria específica de código morto.
  final String cpf;
  final String profileImage;
  final String biography;
  final String mainStyle;
  final String instagram;

  factory UserModel.fromLoginJson(Map<String, dynamic> json) => UserModel(
    id: _requiredInt(json, 'usuarioId'),
    name: _requiredString(json, 'nome'),
    email: _requiredString(json, 'email'),
    role: _requiredString(json, 'perfil'),
  );

  factory UserModel.fromAuthenticatedJson(Map<String, dynamic> json) =>
      UserModel(
        id: _requiredInt(json, 'id'),
        name: _requiredString(json, 'nome'),
        email: _requiredString(json, 'email'),
        phone: _requiredString(json, 'telefone'),
        role: _requiredString(json, 'perfil'),
      );

  factory UserModel.fromRegistrationJson(Map<String, dynamic> json) =>
      UserModel.fromAuthenticatedJson(json);

  factory UserModel.fromStoredJson(Map<String, dynamic> json) => UserModel(
    id: _requiredInt(json, 'id'),
    name: _requiredString(json, 'name'),
    email: _requiredString(json, 'email'),
    phone: json['phone'] as String? ?? '',
    role: _requiredString(json, 'role'),
  );

  factory UserModel.fromJson(Map<String, dynamic> json) {
    if (json.containsKey('nome') || json.containsKey('perfil')) {
      return UserModel.fromAuthenticatedJson(json);
    }
    return UserModel.fromStoredJson(json);
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'email': email,
    'phone': phone,
    'role': role,
  };

  static int _requiredInt(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value is int) return value;
    if (value is num && value.isFinite) return value.toInt();
    throw FormatException('Campo obrigatório inválido: $key');
  }

  static String _requiredString(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value is String && value.trim().isNotEmpty) return value.trim();
    throw FormatException('Campo obrigatório inválido: $key');
  }
}
