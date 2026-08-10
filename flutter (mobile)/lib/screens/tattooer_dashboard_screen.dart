import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../config/api_config.dart';
import '../models/booking_model.dart';
import '../models/tattoo_model.dart';
import '../services/auth_service.dart';
import '../services/booking_service.dart';
import '../services/portfolio_service.dart';
import '../utils/image_compressor.dart';
import '../widgets/theme_mode_button.dart';
import 'profile_screen.dart';

enum RoutinePeriod { day, month }

class TattooerDashboardScreen extends StatefulWidget {
  const TattooerDashboardScreen({super.key});

  @override
  State<TattooerDashboardScreen> createState() =>
      _TattooerDashboardScreenState();
}

class _TattooerDashboardScreenState extends State<TattooerDashboardScreen>
    with SingleTickerProviderStateMixin {
  static const _portfolioStyles = [
    'BLACKWORK',
    'JAPONESA',
    'FINELINE',
    'OLD_SCHOOL',
    'ALTERNATIVO',
    'TRIBAL',
  ];

  RoutinePeriod _period = RoutinePeriod.day;
  DateTime _reference = DateTime.now();
  List<BookingModel> _bookings = [];
  List<TattooModel> _portfolio = [];
  final Set<int> _busyBookings = {};
  bool _loading = true;
  bool _publishing = false;
  String? _error;
  late final TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this)
      ..addListener(() {
        if (!_tabController.indexIsChanging && mounted) setState(() {});
      });
    _load();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  (DateTime, DateTime) get _range {
    if (_period == RoutinePeriod.day) {
      final day = DateTime(_reference.year, _reference.month, _reference.day);
      return (day, day);
    }
    return (
      DateTime(_reference.year, _reference.month, 1),
      DateTime(_reference.year, _reference.month + 1, 0),
    );
  }

  List<BookingModel> get _visibleBookings {
    final range = _range;
    return _bookings.where((booking) {
      final date = _parseDate(booking.date);
      if (date == null) return false;
      return !date.isBefore(range.$1) && !date.isAfter(range.$2);
    }).toList();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        BookingService.getMyTattooerBookings(),
        PortfolioService.getMine(),
      ]);
      if (!mounted) return;
      setState(() {
        _bookings = results[0] as List<BookingModel>;
        _portfolio = results[1] as List<TattooModel>;
      });
    } catch (error) {
      if (mounted) setState(() => _error = _message(error));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _chooseDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: _reference,
      firstDate: DateTime(2020),
      lastDate: DateTime(2100),
    );
    if (date != null) setState(() => _reference = date);
  }

  Future<void> _updateStatus(BookingModel booking, String status) async {
    setState(() => _busyBookings.add(booking.id));
    try {
      final updated = await BookingService.updateTattooerStatus(
        booking.id,
        status,
      );
      _replaceBooking(updated);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_message(error))));
      }
    } finally {
      if (mounted) setState(() => _busyBookings.remove(booking.id));
    }
  }

  Future<void> _confirmStatus(BookingModel booking, String status) async {
    final action = status == 'Confirmado' ? 'confirmar' : 'cancelar';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          '${status == 'Confirmado' ? 'Confirmar' : 'Cancelar'} agendamento?',
        ),
        content: Text('Deseja $action o agendamento de ${booking.client}?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Voltar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(status == 'Confirmado' ? 'Confirmar' : 'Cancelar'),
          ),
        ],
      ),
    );
    if (confirmed == true) await _updateStatus(booking, status);
  }

  Future<void> _editBudget(BookingModel booking) async {
    final controller = TextEditingController(
      text: booking.budget?.toStringAsFixed(2).replaceAll('.', ',') ?? '',
    );
    final informed = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Definir orçamento'),
        content: TextField(
          controller: controller,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: const InputDecoration(
            labelText: 'Orçamento',
            prefixText: 'R\$ ',
          ),
          autofocus: true,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, controller.text),
            child: const Text('Salvar'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (informed == null) return;
    final budget = double.tryParse(informed.trim().replaceAll(',', '.'));
    if (budget == null || !budget.isFinite || budget <= 0) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Informe um orçamento válido.')),
        );
      }
      return;
    }
    setState(() => _busyBookings.add(booking.id));
    try {
      final updated = await BookingService.updateTattooerBudget(
        booking.id,
        budget,
      );
      _replaceBooking(updated);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_message(error))));
      }
    } finally {
      if (mounted) setState(() => _busyBookings.remove(booking.id));
    }
  }

  void _replaceBooking(BookingModel updated) {
    if (!mounted) return;
    setState(() {
      final index = _bookings.indexWhere((item) => item.id == updated.id);
      if (index >= 0) _bookings[index] = updated;
    });
  }

  Future<void> _addPortfolioImage() async {
    final selected = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 70,
      maxWidth: 1400,
    );
    if (selected == null || !mounted) return;

    Uint8List bytes;
    try {
      bytes = compressImage(await selected.readAsBytes());
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Não foi possível processar a imagem.')),
        );
      }
      return;
    }
    if (!mounted) return;

    final description = TextEditingController();
    var style = _portfolioStyles.first;
    final save = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: const Text('Adicionar ao portfólio'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.memory(
                    bytes,
                    height: 180,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: description,
                  minLines: 2,
                  maxLines: 4,
                  maxLength: 2000,
                  decoration: const InputDecoration(labelText: 'Descrição'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: style,
                  decoration: const InputDecoration(labelText: 'Estilo'),
                  items: _portfolioStyles
                      .map(
                        (item) => DropdownMenuItem(
                          value: item,
                          child: Text(item.replaceAll('_', ' ')),
                        ),
                      )
                      .toList(),
                  onChanged: (value) {
                    if (value != null) setDialogState(() => style = value);
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Publicar'),
            ),
          ],
        ),
      ),
    );

    if (save != true) {
      description.dispose();
      return;
    }
    final text = description.text.trim();
    description.dispose();
    if (text.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Informe a descrição da arte.')),
        );
      }
      return;
    }
    setState(() => _publishing = true);
    try {
      final created = await PortfolioService.createMine(
        imageBytes: bytes,
        description: text,
        style: style,
        date: DateTime.now(),
      );
      if (!mounted) return;
      setState(() => _portfolio.insert(0, created));
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Arte publicada com sucesso.')),
      );
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_message(error))));
      }
    } finally {
      if (mounted) setState(() => _publishing = false);
    }
  }

  Future<void> _deletePortfolio(TattooModel item) async {
    if (item.id == null) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Remover arte?'),
        content: Text('“${item.title}” será removida do seu portfólio.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Remover'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await PortfolioService.deleteMine(item.id!);
      if (!mounted) return;
      setState(() => _portfolio.removeWhere((art) => art.id == item.id));
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_message(error))));
      }
    }
  }

  Future<void> _logout() async {
    await AuthService.logout();
    if (!mounted) return;
    Navigator.pushNamedAndRemoveUntil(context, '/', (_) => false);
  }

  String get _dateLabel => _period == RoutinePeriod.day
      ? '${_reference.day.toString().padLeft(2, '0')}/'
            '${_reference.month.toString().padLeft(2, '0')}/${_reference.year}'
      : '${_reference.month.toString().padLeft(2, '0')}/${_reference.year}';

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text('Olá, ${AuthService.currentUser?.name ?? 'Tatuador'}'),
      bottom: TabBar(
        controller: _tabController,
        tabs: const [
          Tab(icon: Icon(Icons.calendar_today), text: 'Minha rotina'),
          Tab(icon: Icon(Icons.photo_library), text: 'Meu portfólio'),
          Tab(icon: Icon(Icons.person), text: 'Meu perfil'),
        ],
      ),
      actions: [
        const ThemeModeButton(),
        IconButton(
          tooltip: 'Sair',
          onPressed: _logout,
          icon: const Icon(Icons.logout),
        ),
      ],
    ),
    body: TabBarView(
      controller: _tabController,
      children: [
        _routineTab(),
        _portfolioTab(),
        const ProfileScreen(clientFeatures: false),
      ],
    ),
    floatingActionButton: _tabController.index == 1
        ? FloatingActionButton.extended(
            onPressed: _publishing ? null : _addPortfolioImage,
            icon: _publishing
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.add_a_photo),
            label: const Text('Adicionar arte'),
          )
        : null,
  );

  Widget _routineTab() {
    final visible = _visibleBookings;
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Wrap(
            spacing: 8,
            children: [
              ChoiceChip(
                label: const Text('Dia'),
                selected: _period == RoutinePeriod.day,
                onSelected: (_) => setState(() => _period = RoutinePeriod.day),
              ),
              ChoiceChip(
                label: const Text('Mês'),
                selected: _period == RoutinePeriod.month,
                onSelected: (_) =>
                    setState(() => _period = RoutinePeriod.month),
              ),
              OutlinedButton.icon(
                onPressed: _chooseDate,
                icon: const Icon(Icons.calendar_month),
                label: Text(_dateLabel),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading) const LinearProgressIndicator(),
          if (_error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Text(_error!),
              ),
            ),
          if (!_loading && _error == null && visible.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text('Nenhum atendimento atribuído para este período.'),
              ),
            ),
          ...visible.map(_bookingCard),
        ],
      ),
    );
  }

  Widget _bookingCard(BookingModel booking) {
    final busy = _busyBookings.contains(booking.id);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${_shortTime(booking.time)} — ${booking.client}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            Text(booking.project),
            const SizedBox(height: 8),
            Text('Status: ${booking.status}'),
            Text('Orçamento: ${_budget(booking.budget)}'),
            if (busy) ...[
              const SizedBox(height: 8),
              const LinearProgressIndicator(),
            ],
            if (booking.isPending) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: busy ? null : () => _editBudget(booking),
                    icon: const Icon(Icons.request_quote_outlined),
                    label: Text(
                      booking.budget == null
                          ? 'Definir orçamento'
                          : 'Alterar orçamento',
                    ),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: busy
                        ? null
                        : () => _confirmStatus(booking, 'Cancelado'),
                    icon: const Icon(Icons.close),
                    label: const Text('Cancelar'),
                  ),
                  FilledButton.icon(
                    onPressed: busy || booking.budget == null
                        ? null
                        : () => _confirmStatus(booking, 'Confirmado'),
                    icon: const Icon(Icons.check),
                    label: const Text('Confirmar'),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _portfolioTab() => RefreshIndicator(
    onRefresh: _load,
    child: _portfolio.isEmpty && !_loading
        ? ListView(
            padding: const EdgeInsets.all(24),
            children: const [
              Text(
                'Seu portfólio ainda está vazio. Use “Adicionar arte” para começar.',
              ),
            ],
          )
        : GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 320,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: .72,
            ),
            itemCount: _portfolio.length,
            itemBuilder: (_, index) {
              final item = _portfolio[index];
              return Card(
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: _PortfolioImage(source: item.image)),
                    ListTile(
                      title: Text(
                        item.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: Text(item.style.replaceAll('_', ' ')),
                      trailing: IconButton(
                        tooltip: 'Remover arte',
                        onPressed: () => _deletePortfolio(item),
                        icon: const Icon(Icons.delete_outline),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
  );

  DateTime? _parseDate(String value) {
    final br = RegExp(r'^(\d{2})/(\d{2})/(\d{4})$').firstMatch(value);
    if (br != null) {
      return DateTime(
        int.parse(br.group(3)!),
        int.parse(br.group(2)!),
        int.parse(br.group(1)!),
      );
    }
    return DateTime.tryParse(value);
  }

  String _shortTime(String value) =>
      value.substring(0, value.length >= 5 ? 5 : value.length);

  String _budget(double? value) => value == null
      ? 'Não definido'
      : 'R\$ ${value.toStringAsFixed(2).replaceAll('.', ',')}';

  String _message(Object error) =>
      error.toString().replaceFirst('Exception: ', '');
}

class _PortfolioImage extends StatelessWidget {
  const _PortfolioImage({required this.source});

  final String source;

  @override
  Widget build(BuildContext context) {
    if (source.startsWith('data:image') && source.contains(',')) {
      try {
        final Uint8List bytes = base64Decode(source.split(',').last);
        return Image.memory(bytes, width: double.infinity, fit: BoxFit.cover);
      } catch (_) {
        return const Center(child: Icon(Icons.broken_image));
      }
    }
    return Image.network(
      ApiConfig.resolveResourceUrl(source),
      width: double.infinity,
      fit: BoxFit.cover,
      errorBuilder: (_, _, _) => const Center(child: Icon(Icons.broken_image)),
    );
  }
}
