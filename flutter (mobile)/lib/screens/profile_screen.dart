import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../config/api_config.dart';
import '../models/tattooer_model.dart';
import '../models/user_model.dart';
import '../services/auth_service.dart';
import '../services/tattooer_service.dart';
import '../utils/image_compressor.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({
    this.clientFeatures = true,
    this.onProfileUpdated,
    this.refreshToken = 0,
    super.key,
  });

  final bool clientFeatures;
  final VoidCallback? onProfileUpdated;
  final int refreshToken;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Future<TattooerModel>? _tattooer;
  bool _updatingPhoto = false;

  @override
  void initState() {
    super.initState();
    if (!widget.clientFeatures) _tattooer = TattooerService.getMine();
  }

  @override
  void didUpdateWidget(covariant ProfileScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.clientFeatures &&
        widget.refreshToken != oldWidget.refreshToken) {
      setState(() => _tattooer = TattooerService.getMine());
    }
  }

  Future<void> _pickTattooerPhoto() async {
    final file = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      maxWidth: 900,
      imageQuality: 70,
    );
    if (file == null) return;
    setState(() => _updatingPhoto = true);
    try {
      final bytes = compressImage(
        await file.readAsBytes(),
        maxBytes: 650 * 1024,
        maxDimension: 900,
      );
      final updated = await TattooerService.updateMyPhoto(bytes);
      if (!mounted) return;
      setState(() => _tattooer = Future.value(updated));
      widget.onProfileUpdated?.call();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Foto atualizada com sucesso.')),
      );
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(error.toString())));
      }
    } finally {
      if (mounted) setState(() => _updatingPhoto = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = AuthService.currentUser;
    if (user == null) {
      return const Center(child: Text('Sessão não encontrada.'));
    }
    return widget.clientFeatures
        ? _clientProfile(user)
        : _tattooerProfile(user);
  }

  Widget _clientProfile(UserModel user) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      const Center(
        child: CircleAvatar(
          radius: 54,
          child: Icon(Icons.person_outline, size: 54),
        ),
      ),
      const SizedBox(height: 24),
      _field('Nome', user.name, Icons.person_outline),
      _field('E-mail', user.email, Icons.email_outlined),
      _field('Telefone', user.phone, Icons.phone_outlined),
      _field('Perfil', user.role, Icons.badge_outlined),
      const SizedBox(height: 12),
      const Text(
        'A edição do perfil não está disponível no contrato atual da API.',
        textAlign: TextAlign.center,
      ),
    ],
  );

  Widget _tattooerProfile(UserModel user) => FutureBuilder<TattooerModel>(
    future: _tattooer,
    builder: (context, snapshot) {
      if (snapshot.connectionState == ConnectionState.waiting) {
        return const Center(child: CircularProgressIndicator());
      }
      if (snapshot.hasError) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(snapshot.error.toString(), textAlign: TextAlign.center),
                TextButton.icon(
                  onPressed: () =>
                      setState(() => _tattooer = TattooerService.getMine()),
                  icon: const Icon(Icons.refresh),
                  label: const Text('Tentar novamente'),
                ),
              ],
            ),
          ),
        );
      }
      final tattooer = snapshot.data!;
      final image = _imageProvider(tattooer.photoUrl);
      return ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Center(
            child: Stack(
              alignment: Alignment.bottomRight,
              children: [
                CircleAvatar(
                  radius: 54,
                  backgroundImage: image,
                  child: image == null
                      ? const Icon(Icons.person_outline, size: 54)
                      : null,
                ),
                IconButton.filled(
                  tooltip: 'Atualizar foto',
                  onPressed: _updatingPhoto ? null : _pickTattooerPhoto,
                  icon: _updatingPhoto
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.camera_alt_outlined),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          _field('Nome', tattooer.name, Icons.person_outline),
          _field('E-mail', user.email, Icons.email_outlined),
          _field(
            'Estilo principal',
            tattooer.style.isEmpty ? 'Não informado' : tattooer.style,
            Icons.brush_outlined,
          ),
          _field(
            'Biografia',
            tattooer.biography.isEmpty ? 'Não informada' : tattooer.biography,
            Icons.description_outlined,
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: _metric('Trabalhos', tattooer.totalWorks)),
              const SizedBox(width: 8),
              Expanded(child: _metric('Clientes', tattooer.totalClients)),
              const SizedBox(width: 8),
              Expanded(
                child: _metric('Agendamentos', tattooer.totalAppointments),
              ),
            ],
          ),
        ],
      );
    },
  );

  Widget _field(String label, String value, IconData icon) => Card(
    child: ListTile(
      leading: Icon(icon),
      title: Text(label),
      subtitle: Text(value),
    ),
  );

  Widget _metric(String label, int value) => Card(
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
      child: Column(
        children: [
          Text('$value', style: Theme.of(context).textTheme.titleLarge),
          Text(label, textAlign: TextAlign.center),
        ],
      ),
    ),
  );

  ImageProvider? _imageProvider(String source) {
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
}
