import 'dart:convert';

import 'package:flutter/material.dart';

import '../config/api_config.dart';
import '../models/booking_model.dart';
import '../models/tattoo_model.dart';
import '../models/tattooer_model.dart';
import '../services/auth_service.dart';
import '../services/booking_service.dart';
import '../utils/validators.dart';
import '../widgets/theme_mode_button.dart';

class BookingScreen extends StatefulWidget {
  const BookingScreen({
    this.embedded = false,
    this.initialTattoo,
    this.refreshToken = 0,
    this.onBookingChanged,
    super.key,
  });

  final bool embedded;
  final TattooModel? initialTattoo;
  final int refreshToken;
  final VoidCallback? onBookingChanged;

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _date = TextEditingController();
  final _time = TextEditingController();
  final _style = TextEditingController();
  final _note = TextEditingController();
  DateTime? _selectedDate;
  TimeOfDay? _selectedTime;
  late Future<List<TattooerModel>> _tattooers;
  late Future<List<BookingModel>> _myBookings;
  int? _selectedTattooerId;
  List<TattooerModel> _loadedTattooers = [];
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _tattooers = _loadTattooers();
    _myBookings = BookingService.getMyBookings();
  }

  @override
  void didUpdateWidget(covariant BookingScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialTattoo != oldWidget.initialTattoo) {
      _applySuggestedTattoo();
    }
    if (widget.refreshToken != oldWidget.refreshToken) {
      setState(() => _myBookings = BookingService.getMyBookings());
    }
  }

  @override
  void dispose() {
    _date.dispose();
    _time.dispose();
    _style.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<List<TattooerModel>> _loadTattooers() async {
    final tattooers = await BookingService.getTattooersCatalog();
    _loadedTattooers = tattooers;
    _applySuggestedTattoo();
    return tattooers;
  }

  void _applySuggestedTattoo() {
    final tattoo = widget.initialTattoo;
    if (tattoo == null || _loadedTattooers.isEmpty) return;
    _style.text = tattoo.style;
    TattooerModel? match;
    for (final tattooer in _loadedTattooers) {
      if ((tattoo.tattooerId != null && tattooer.id == tattoo.tattooerId) ||
          (tattoo.tattooerName.isNotEmpty &&
              tattooer.name == tattoo.tattooerName)) {
        match = tattooer;
        break;
      }
    }
    if (match != null && mounted) {
      setState(() => _selectedTattooerId = match!.id);
    }
  }

  void _reloadTattooers() {
    setState(() {
      _selectedTattooerId = null;
      _tattooers = _loadTattooers();
    });
  }

  void _reloadBookings() {
    setState(() => _myBookings = BookingService.getMyBookings());
  }

  ImageProvider? _profileImage(String source) {
    if (source.isEmpty) return null;
    if (source.startsWith('data:image') && source.contains(',')) {
      try {
        return MemoryImage(base64Decode(source.split(',').last));
      } catch (_) {
        return null;
      }
    }
    return NetworkImage(ApiConfig.resolveResourceUrl(source));
  }

  TattooerModel? get _selectedTattooer {
    for (final tattooer in _loadedTattooers) {
      if (tattooer.id == _selectedTattooerId) return tattooer;
    }
    return null;
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final user = AuthService.currentUser;
    final tattooer = _selectedTattooer;
    if (user == null ||
        tattooer == null ||
        _selectedDate == null ||
        _selectedTime == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Selecione o tatuador, a data e o horário.'),
        ),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await BookingService.create(
        client: user.name,
        artist: tattooer.name,
        date: _apiDate(_selectedDate!),
        time: _apiTime(_selectedTime!),
        project: _projectDescription(tattooer),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Agendamento enviado com sucesso.')),
      );
      _reloadBookings();
      widget.onBookingChanged?.call();
      _formKey.currentState?.reset();
      _date.clear();
      _time.clear();
      _style.clear();
      _note.clear();
      setState(() {
        _selectedDate = null;
        _selectedTime = null;
        _selectedTattooerId = null;
      });
      if (!widget.embedded) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(_message(error))));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  String _projectDescription(TattooerModel tattooer) {
    final selected = widget.initialTattoo;
    if (selected != null) {
      final artist = selected.tattooerName.isEmpty
          ? tattooer.name
          : selected.tattooerName;
      return 'Portfólio: ${selected.title} — $artist';
    }
    final parts = [
      _style.text.trim(),
      _note.text.trim(),
    ].where((part) => part.isNotEmpty).join(' — ');
    return 'Referência própria: $parts';
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final selected = await showDatePicker(
      context: context,
      initialDate: _selectedDate ?? today,
      firstDate: today,
      lastDate: DateTime(today.year + 2, 12, 31),
      helpText: 'Selecione a data do atendimento',
      cancelText: 'Cancelar',
      confirmText: 'Selecionar',
    );
    if (selected != null) {
      setState(() {
        _selectedDate = selected;
        _date.text = _apiDate(selected);
      });
    }
  }

  Future<void> _pickTime() async {
    final selected = await showTimePicker(
      context: context,
      initialTime: _selectedTime ?? const TimeOfDay(hour: 10, minute: 0),
      helpText: 'Selecione o horário',
      cancelText: 'Cancelar',
      confirmText: 'Selecionar',
    );
    if (selected != null) {
      setState(() {
        _selectedTime = selected;
        _time.text = _apiTime(selected);
      });
    }
  }

  String _apiDate(DateTime value) =>
      '${value.day.toString().padLeft(2, '0')}/'
      '${value.month.toString().padLeft(2, '0')}/${value.year}';

  String _apiTime(TimeOfDay value) =>
      '${value.hour.toString().padLeft(2, '0')}:'
      '${value.minute.toString().padLeft(2, '0')}';

  String _message(Object error) =>
      error.toString().replaceFirst('Exception: ', '');

  @override
  Widget build(BuildContext context) {
    final content = SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Form(key: _formKey, child: _bookingForm()),
          const SizedBox(height: 32),
          Row(
            children: [
              Expanded(
                child: Text(
                  'Meus agendamentos',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
              IconButton(
                tooltip: 'Atualizar agendamentos',
                onPressed: _reloadBookings,
                icon: const Icon(Icons.refresh),
              ),
            ],
          ),
          const SizedBox(height: 8),
          _myBookingsList(),
        ],
      ),
    );
    if (widget.embedded) return content;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Agendamento'),
        actions: const [ThemeModeButton()],
      ),
      body: content,
    );
  }

  Widget _bookingForm() => Column(
    children: [
      if (widget.initialTattoo != null) ...[
        Card(
          child: ListTile(
            leading: const Icon(Icons.brush_outlined),
            title: Text(widget.initialTattoo!.title),
            subtitle: Text('Arte escolhida • ${widget.initialTattoo!.style}'),
          ),
        ),
        const SizedBox(height: 12),
      ],
      FutureBuilder<List<TattooerModel>>(
        future: _tattooers,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const InputDecorator(
              decoration: InputDecoration(labelText: 'Tatuador'),
              child: Row(
                children: [
                  SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                  SizedBox(width: 12),
                  Text('Carregando tatuadores...'),
                ],
              ),
            );
          }
          if (snapshot.hasError) {
            return InputDecorator(
              decoration: const InputDecoration(
                labelText: 'Tatuador',
                errorText: 'Não foi possível carregar os tatuadores',
              ),
              child: Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: _reloadTattooers,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Tentar novamente'),
                ),
              ),
            );
          }
          final tattooers = snapshot.data ?? [];
          final selectedTattooer = _selectedTattooer;
          return Column(
            children: [
              if (selectedTattooer != null) ...[
                CircleAvatar(
                  radius: 42,
                  backgroundImage: _profileImage(selectedTattooer.photoUrl),
                  child: selectedTattooer.photoUrl.isEmpty
                      ? const Icon(Icons.person, size: 40)
                      : null,
                ),
                const SizedBox(height: 8),
                Text(
                  selectedTattooer.name,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 12),
              ],
              DropdownButtonFormField<int>(
                key: ValueKey(_selectedTattooerId),
                initialValue: _selectedTattooerId,
                decoration: const InputDecoration(
                  labelText: 'Tatuador',
                  hintText: 'Selecione um tatuador',
                  prefixIcon: Icon(Icons.person_outline),
                ),
                items: tattooers
                    .map(
                      (tattooer) => DropdownMenuItem<int>(
                        value: tattooer.id,
                        child: Text(tattooer.name),
                      ),
                    )
                    .toList(),
                onChanged: _saving || tattooers.isEmpty
                    ? null
                    : (value) => setState(() => _selectedTattooerId = value),
                validator: (value) {
                  if (tattooers.isEmpty) return 'Nenhum tatuador cadastrado';
                  return value == null ? 'Selecione um tatuador' : null;
                },
              ),
            ],
          );
        },
      ),
      const SizedBox(height: 12),
      TextFormField(
        controller: _date,
        readOnly: true,
        onTap: _saving ? null : _pickDate,
        decoration: const InputDecoration(
          labelText: 'Data',
          hintText: 'Selecione no calendário',
          suffixIcon: Icon(Icons.calendar_month),
        ),
        validator: (value) => Validators.required(value, 'Data'),
      ),
      const SizedBox(height: 12),
      TextFormField(
        controller: _time,
        readOnly: true,
        onTap: _saving ? null : _pickTime,
        decoration: const InputDecoration(
          labelText: 'Hora',
          hintText: 'Selecione o horário',
          suffixIcon: Icon(Icons.access_time),
        ),
        validator: (value) => Validators.required(value, 'Hora'),
      ),
      const SizedBox(height: 12),
      TextFormField(
        controller: _style,
        decoration: const InputDecoration(labelText: 'Estilo'),
        validator: (value) => Validators.required(value, 'Estilo'),
      ),
      const SizedBox(height: 12),
      TextFormField(
        controller: _note,
        minLines: 3,
        maxLines: 4,
        decoration: const InputDecoration(labelText: 'Observação'),
      ),
      const SizedBox(height: 20),
      ElevatedButton(
        onPressed: _saving ? null : _save,
        child: _saving
            ? const SizedBox(
                width: 22,
                height: 22,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Text('Salvar agendamento'),
      ),
    ],
  );

  Widget _myBookingsList() => FutureBuilder<List<BookingModel>>(
    future: _myBookings,
    builder: (context, snapshot) {
      if (snapshot.connectionState == ConnectionState.waiting) {
        return const Center(child: CircularProgressIndicator());
      }
      if (snapshot.hasError) {
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                Text(_message(snapshot.error!)),
                TextButton.icon(
                  onPressed: _reloadBookings,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Tentar novamente'),
                ),
              ],
            ),
          ),
        );
      }
      final bookings = snapshot.data ?? [];
      if (bookings.isEmpty) {
        return const Card(
          child: Padding(
            padding: EdgeInsets.all(20),
            child: Text('Você ainda não possui agendamentos.'),
          ),
        );
      }
      return Column(
        children: bookings
            .map(
              (booking) => Card(
                child: ListTile(
                  contentPadding: const EdgeInsets.all(16),
                  title: Text(booking.project),
                  subtitle: Text(
                    '${booking.artist} • ${booking.date} às ${booking.time}\n'
                    'Status: ${booking.status}\n'
                    'Orçamento: ${_budget(booking.budget)}',
                  ),
                  isThreeLine: true,
                ),
              ),
            )
            .toList(),
      );
    },
  );

  String _budget(double? value) => value == null
      ? 'Aguardando definição'
      : 'R\$ ${value.toStringAsFixed(2).replaceAll('.', ',')}';
}
