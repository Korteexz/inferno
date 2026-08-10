import 'package:flutter/material.dart';

import 'models/user_model.dart';
import 'screens/booking_screen.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'screens/portfolio_screen.dart';
import 'screens/register_screen.dart';
import 'screens/tattooer_dashboard_screen.dart';
import 'services/api_client.dart';
import 'services/auth_service.dart';
import 'themes/app_theme.dart';
import 'widgets/theme_mode_button.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const CodeInkApp());
}

class CodeInkApp extends StatefulWidget {
  const CodeInkApp({super.key});

  @override
  State<CodeInkApp> createState() => _CodeInkAppState();
}

class _CodeInkAppState extends State<CodeInkApp> {
  final _navigatorKey = GlobalKey<NavigatorState>();
  ThemeMode _themeMode = ThemeMode.dark;

  @override
  void initState() {
    super.initState();
    ApiClient.onUnauthorized = () {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _navigatorKey.currentState?.pushNamedAndRemoveUntil('/', (_) => false);
      });
    };
  }

  @override
  void dispose() {
    ApiClient.onUnauthorized = null;
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ThemeModeController(
    themeMode: _themeMode,
    onChanged: (mode) => setState(() => _themeMode = mode),
    child: MaterialApp(
      navigatorKey: _navigatorKey,
      debugShowCheckedModeBanner: false,
      title: 'CodeInk',
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: _themeMode,
      initialRoute: '/',
      routes: {
        '/': (_) => const SessionGate(),
        '/login': (_) => const LoginScreen(),
        '/register': (_) => const RegisterScreen(),
        '/home': (_) => const HomeScreen(),
        '/portfolio': (_) => const PortfolioScreen(),
        '/booking': (_) => const BookingScreen(),
        '/tattooer': (_) => const TattooerDashboardScreen(),
      },
    ),
  );
}

class SessionGate extends StatefulWidget {
  const SessionGate({super.key});

  @override
  State<SessionGate> createState() => _SessionGateState();
}

class _SessionGateState extends State<SessionGate> {
  late Future<UserModel?> _session;

  @override
  void initState() {
    super.initState();
    _session = _restore();
  }

  Future<UserModel?> _restore() async {
    final user = await AuthService.restoreSession();
    if (user?.role == 'ADMIN') {
      await AuthService.logout();
      return null;
    }
    return user;
  }

  void _retry() => setState(() => _session = _restore());

  @override
  Widget build(BuildContext context) => FutureBuilder<UserModel?>(
    future: _session,
    builder: (context, snapshot) {
      if (snapshot.connectionState != ConnectionState.done) {
        return const Scaffold(body: Center(child: CircularProgressIndicator()));
      }
      if (snapshot.hasError) {
        return Scaffold(
          body: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.cloud_off_outlined, size: 48),
                  const SizedBox(height: 16),
                  const Text(
                    'Não foi possível validar a sessão salva.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: _retry,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Tentar novamente'),
                  ),
                  TextButton(
                    onPressed: () async {
                      await AuthService.logout();
                      if (mounted) _retry();
                    },
                    child: const Text('Entrar com outra conta'),
                  ),
                ],
              ),
            ),
          ),
        );
      }
      final user = snapshot.data;
      if (user == null) return const LoginScreen();
      return user.role == 'TATUADOR'
          ? const TattooerDashboardScreen()
          : const HomeScreen();
    },
  );
}
