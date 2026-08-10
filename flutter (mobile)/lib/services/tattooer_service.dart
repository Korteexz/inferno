import 'dart:typed_data';

import '../config/api_config.dart';
import '../models/tattooer_model.dart';
import 'api_client.dart';

class TattooerService {
  static Future<TattooerModel> getMine() async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.get('${ApiConfig.tattooers}/me'),
    );
    return TattooerModel.fromJson(response);
  }

  static Future<TattooerModel> updateMyPhoto(Uint8List jpegBytes) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.multipart(
        method: 'PUT',
        path: '${ApiConfig.tattooers}/me/foto',
        fields: const {},
        fileField: 'foto',
        fileBytes: jpegBytes,
        fileName: 'perfil.jpg',
        contentType: 'image/jpeg',
      ),
    );
    return TattooerModel.fromJson(response);
  }
}
