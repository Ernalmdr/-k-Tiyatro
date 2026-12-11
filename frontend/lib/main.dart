import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'core/constants/app_theme.dart';
import 'core/services/api_service.dart';
import 'screens/auth/login_screen.dart';
import 'screens/member/member_home_screen.dart';
import 'screens/admin/admin_dashboard_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );

  // ApiService başlangıç ayarlarını yükle
  final apiService = ApiService();
  await apiService.init();

  runApp(const IkcuTiyatroApp());
}

class IkcuTiyatroApp extends StatelessWidget {
  const IkcuTiyatroApp({super.key});

  @override
  Widget build(BuildContext context) {
    final apiService = ApiService();
    Widget initialScreen;

    if (apiService.isAuthenticated) {
      if (apiService.currentUser?.isAdmin == true) {
        initialScreen = const AdminDashboardScreen();
      } else {
        initialScreen = const MemberHomeScreen();
      }
    } else {
      initialScreen = const LoginScreen();
    }

    return MaterialApp(
      title: 'İKÇÜ Tiyatro',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: initialScreen,
    );
  }
}
