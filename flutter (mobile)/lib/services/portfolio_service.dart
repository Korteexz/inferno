import 'dart:typed_data';

import '../config/api_config.dart';
import '../models/tattoo_model.dart';
import 'api_client.dart';

class PortfolioService {
  static Future<List<TattooModel>> getAll() =>
      _list(ApiConfig.portfolios, authenticated: false);

  static Future<List<TattooModel>> getByTattooer(int tattooerId) => _list(
    ApiConfig.portfolios,
    authenticated: false,
    queryParameters: {'tatuadorId': tattooerId},
  );

  static Future<List<TattooModel>> getMine() =>
      _list('${ApiConfig.portfolios}/meus');

  static Future<TattooModel> createMine({
    required Uint8List imageBytes,
    required String description,
    required String style,
    required DateTime date,
  }) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.multipart(
        method: 'POST',
        path: '${ApiConfig.portfolios}/meus',
        fields: {
          'descricao': description.trim(),
          'estilo': style,
          'data': _isoDate(date),
        },
        fileField: 'imagem',
        fileBytes: imageBytes,
        fileName: 'portfolio.jpg',
        contentType: 'image/jpeg',
      ),
    );
    return TattooModel.fromJson(response);
  }

  static Future<void> deleteMine(int portfolioId) async {
    await ApiClient.instance.delete(
      '${ApiConfig.portfolios}/meus/$portfolioId',
    );
  }

  static Future<List<TattooModel>> _list(
    String path, {
    bool authenticated = true,
    Map<String, dynamic>? queryParameters,
  }) async {
    final items = ApiClient.expectObjectList(
      await ApiClient.instance.get(
        path,
        queryParameters: queryParameters,
        authenticated: authenticated,
      ),
    );
    return items.map(TattooModel.fromJson).toList();
  }

  static String _isoDate(DateTime value) =>
      '${value.year.toString().padLeft(4, '0')}-'
      '${value.month.toString().padLeft(2, '0')}-'
      '${value.day.toString().padLeft(2, '0')}';

  // Assinaturas administrativas antigas mantidas para a futura auditoria de
  // código morto, sem chamadas aos endpoints legados.
  static Future<TattooModel?> create(TattooModel tattoo) async =>
      throw UnsupportedError(
        'Administração de portfólio mobile está fora do escopo.',
      );

  static Future<void> assignTattooer(int portfolioId, int tattooerId) async =>
      throw UnsupportedError(
        'Administração de portfólio mobile está fora do escopo.',
      );

  static Future<void> remove(int portfolioId) async => throw UnsupportedError(
    'Administração de portfólio mobile está fora do escopo.',
  );
}
