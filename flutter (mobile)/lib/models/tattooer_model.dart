class TattooerModel {
  const TattooerModel({
    required this.id,
    required this.name,
    required this.style,
    required this.biography,
    required this.photoUrl,
    required this.totalWorks,
    required this.totalClients,
    required this.totalAppointments,
  });

  final int id;
  final String name;
  final String style;
  final String biography;
  final String photoUrl;
  final int totalWorks;
  final int totalClients;
  final int totalAppointments;

  factory TattooerModel.fromJson(Map<String, dynamic> json) => TattooerModel(
    id: _requiredInt(json, 'id'),
    name: _requiredString(json, 'nome'),
    style: _optionalString(json, 'estilo'),
    biography: _optionalString(json, 'biografia'),
    photoUrl: _optionalString(json, 'fotoUrl'),
    totalWorks: _requiredInt(json, 'totalTrabalhos'),
    totalClients: _requiredInt(json, 'totalClientes'),
    totalAppointments: _requiredInt(json, 'totalAgendamentos'),
  );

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

  static String _optionalString(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value == null) return '';
    if (value is String) return value.trim();
    throw FormatException('Campo opcional inválido: $key');
  }
}
