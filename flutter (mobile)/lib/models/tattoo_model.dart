class TattooModel {
  final int? id;
  final String title;
  final String style;
  final String image;
  final int? tattooerId;
  final String tattooerName;
  final String tattooerProfileImage;
  final String description;
  final DateTime? publishedAt;

  TattooModel({
    this.id,
    required this.title,
    required this.style,
    required this.image,
    this.tattooerId,
    this.tattooerName = '',
    this.tattooerProfileImage = '',
    this.description = '',
    this.publishedAt,
  });

  factory TattooModel.fromJson(Map<String, dynamic> json) => TattooModel(
    id: _requiredInt(json, 'id'),
    title: _requiredString(json, 'titulo'),
    style: _requiredString(json, 'estilo'),
    image: _requiredString(json, 'imagemUrl'),
    tattooerId: _requiredInt(json, 'tatuadorId'),
    tattooerName: _requiredString(json, 'artista'),
    description: _requiredString(json, 'descricao'),
    publishedAt: _requiredDate(json, 'dataPublicacao'),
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

  static DateTime _requiredDate(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value is String) {
      final parsed = DateTime.tryParse(value);
      if (parsed != null) return parsed;
    }
    throw FormatException('Campo obrigatório inválido: $key');
  }
}
