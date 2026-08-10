import '../config/api_config.dart';
import '../models/booking_model.dart';
import '../models/booking_notification_model.dart';
import '../models/dashboard_summary.dart';
import '../models/feedback_model.dart';
import '../models/tattooer_model.dart';
import '../models/user_model.dart';
import 'api_client.dart';

class BookingService {
  static Future<List<BookingModel>> getMyBookings() async {
    final items = ApiClient.expectObjectList(
      await ApiClient.instance.get('${ApiConfig.appointments}/meus'),
    );
    return items.map(BookingModel.fromJson).toList();
  }

  static Future<List<BookingModel>> getMyTattooerBookings() async {
    final items = ApiClient.expectObjectList(
      await ApiClient.instance.get('${ApiConfig.appointments}/tatuador/meus'),
    );
    return items.map(BookingModel.fromJson).toList();
  }

  static Future<BookingModel> create({
    required String client,
    required String artist,
    required String date,
    required String time,
    required String project,
  }) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.postJson(ApiConfig.appointments, {
        'cliente': client.trim(),
        'artista': artist.trim(),
        'data': date,
        'horario': time,
        'status': 'Pendente',
        'projeto': project.trim(),
      }),
    );
    return BookingModel.fromJson(response);
  }

  static Future<List<TattooerModel>> getTattooersCatalog() async {
    final items = ApiClient.expectObjectList(
      await ApiClient.instance.get(ApiConfig.tattooers, authenticated: false),
    );
    return items.map(TattooerModel.fromJson).toList();
  }

  static Future<BookingModel> updateTattooerStatus(
    int id,
    String status,
  ) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.patchJson(
        '${ApiConfig.appointments}/tatuador/$id/status',
        {'status': status},
      ),
    );
    return BookingModel.fromJson(response);
  }

  static Future<BookingModel> updateTattooerBudget(
    int id,
    double budget,
  ) async {
    final response = ApiClient.expectObject(
      await ApiClient.instance.patchJson(
        '${ApiConfig.appointments}/tatuador/$id/orcamento',
        {'orcamento': budget},
      ),
    );
    return BookingModel.fromJson(response);
  }

  // API antiga preservada apenas para manter arquivos órfãos compiláveis. Os
  // fluxos ativos não chamam estes métodos e nenhum endpoint legado é usado.
  static Never _outsideScope() => throw UnsupportedError(
    'Funcionalidade fora do escopo da integração mobile atual.',
  );

  static Future<List<BookingModel>> getAll() async => _outsideScope();

  static Future<bool> remove(int id) async => _outsideScope();

  static Future<List<BookingModel>> getPeriod(
    DateTime start,
    DateTime end, {
    int? tattooerId,
  }) async => _outsideScope();

  static Future<DashboardSummary> getDashboard(
    DateTime start,
    DateTime end,
  ) async => _outsideScope();

  static Future<void> updateFinancials(
    int id, {
    required String status,
    required double value,
    required double cost,
    int? tattooerId,
  }) async => _outsideScope();

  static Future<List<UserModel>> getTattooers() async => _outsideScope();

  static Future<List<BookingModel>> getCompletedByClient(int userId) async =>
      _outsideScope();

  static Future<void> saveFeedback({
    required int bookingId,
    required int userId,
    required int drawingRating,
    required int comfortRating,
    required int tattooerRating,
    required int resultRating,
    String comment = '',
  }) async => _outsideScope();

  static Future<List<FeedbackModel>> getFeedbacks() async => _outsideScope();

  static Future<List<BookingModel>> getActiveByClient(int userId) async =>
      _outsideScope();

  static Future<List<BookingNotificationModel>> getNotifications(
    int userId,
  ) async => _outsideScope();

  static Future<void> markNotificationRead(
    int notificationId,
    int userId,
  ) async => _outsideScope();

  static Future<void> acceptQuote(int bookingId, int userId) async =>
      _outsideScope();
}
