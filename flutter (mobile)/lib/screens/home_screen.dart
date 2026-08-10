import 'package:flutter/material.dart';

import '../models/tattoo_model.dart';
import '../services/auth_service.dart';
import '../widgets/theme_mode_button.dart';
import 'booking_screen.dart';
import 'portfolio_screen.dart';
import 'profile_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  var _selectedIndex = 0;
  TattooModel? _selectedTattoo;
  var _bookingRefresh = 0;

  static const _titles = ['Portfólio', 'Agendamentos', 'Meu perfil'];

  Future<void> _logout() async {
    await AuthService.logout();
    if (!mounted) return;
    Navigator.pushNamedAndRemoveUntil(context, '/', (_) => false);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(_titles[_selectedIndex]),
      actions: [
        const ThemeModeButton(),
        IconButton(
          tooltip: 'Sair',
          onPressed: _logout,
          icon: const Icon(Icons.logout),
        ),
      ],
    ),
    body: IndexedStack(
      index: _selectedIndex,
      children: [
        PortfolioScreen(
          embedded: true,
          onTattooSelected: (tattoo) => setState(() {
            _selectedTattoo = tattoo;
            _selectedIndex = 1;
            _bookingRefresh++;
          }),
        ),
        BookingScreen(
          embedded: true,
          initialTattoo: _selectedTattoo,
          refreshToken: _bookingRefresh,
        ),
        const ProfileScreen(),
      ],
    ),
    bottomNavigationBar: NavigationBar(
      selectedIndex: _selectedIndex,
      onDestinationSelected: (index) {
        setState(() {
          _selectedIndex = index;
          if (index == 1) _bookingRefresh++;
        });
      },
      destinations: const [
        NavigationDestination(
          icon: Icon(Icons.photo_library_outlined),
          selectedIcon: Icon(Icons.photo_library),
          label: 'Portfólio',
        ),
        NavigationDestination(
          icon: Icon(Icons.event_available_outlined),
          selectedIcon: Icon(Icons.event_available),
          label: 'Agendamentos',
        ),
        NavigationDestination(
          icon: Icon(Icons.person_outline),
          selectedIcon: Icon(Icons.person),
          label: 'Perfil',
        ),
      ],
    ),
  );
}
