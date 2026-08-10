class BookingModel {
  const BookingModel({
    required this.id,
    required this.client,
    required this.artist,
    required this.date,
    required this.time,
    required this.status,
    required this.project,
    required this.budget,
    required this.hasReferenceImage,
    required this.decidedBy,
  });

  final int id;
  final String client;
  final String artist;
  final String date;
  final String time;
  final String status;
  final String project;
  final double? budget;
  final bool hasReferenceImage;
  final String? decidedBy;

  factory BookingModel.fromJson(Map<String, dynamic> json) => BookingModel(
    id: _requiredInt(json, 'id'),
    client: _requiredString(json, 'cliente'),
    artist: _requiredString(json, 'artista'),
    date: _requiredString(json, 'data'),
    time: _requiredString(json, 'horario'),
    status: _requiredString(json, 'status'),
    project: _requiredString(json, 'projeto'),
    budget: _optionalDouble(json, 'orcamento'),
    hasReferenceImage: _requiredBool(json, 'possuiImagemReferencia'),
    decidedBy: json['decididoPor'] as String?,
  );

  bool get isPending => status == 'Pendente';

  // Compatibilidade temporária para a tela administrativa órfã. Esses getters
  // não participam dos fluxos ativos nem do contrato JSON do Spring.
  String get style => project;
  String get note => '';
  int? get userId => null;
  String get clientName => client;
  double get value => budget ?? 0;
  double get cost => 0;
  int? get tattooerId => null;
  String get tattooerName => artist;
  int? get drawingRating => null;
  int? get comfortRating => null;
  int? get tattooerRating => null;
  String get tattooerProfileImage => '';
  int? get resultRating => null;
  double get profit => value;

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

  static double? _optionalDouble(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value == null) return null;
    if (value is num && value.isFinite) return value.toDouble();
    throw FormatException('Campo opcional inválido: $key');
  }

  static bool _requiredBool(Map<String, dynamic> json, String key) {
    final value = json[key];
    if (value is bool) return value;
    throw FormatException('Campo obrigatório inválido: $key');
  }
}
