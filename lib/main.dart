import 'dart:io';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  runApp(const BaemLabsApp());
}

class BaemLabsApp extends StatelessWidget {
  const BaemLabsApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF050505),
        fontFamily: 'sans-serif',
      ),
      home: const RackShell(),
    );
  }
}

class RackShell extends StatefulWidget {
  const RackShell({super.key});
  @override
  State<RackShell> createState() => _RackShellState();
}

class _RackShellState extends State<RackShell> {
  int _index = 0;
  late final List<WebViewController> _controllers;
  final List<int> _progress = [0, 0, 0];

  final _urls = const [
    'https://www.tiktok.com',
    'https://web.whatsapp.com',
    'https://www.tiktok.com/studio',
  ];

  @override
  void initState() {
    super.initState();
    _controllers = List.generate(_urls.length, (i) {
      return WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(const Color(0xFF050505))
        ..setUserAgent('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36')
        ..setNavigationDelegate(
          NavigationDelegate(
            onProgress: (int progress) {
              setState(() => _progress[i] = progress);
            },
          ),
        )
        ..loadRequest(Uri.parse(_urls[i]));
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      extendBody: true,
      body: Stack(
        children: [
          // BACKGROUND ANIME (Ganti file di assets/anime_bg.jpg)
          Positioned.fill(
            child: Image.asset(
              'assets/anime_bg.jpg',
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF0F0C29), Color(0xFF302B63), Color(0xFF24243E)],
                  ),
                ),
              ),
            ),
          ),
          Positioned.fill(child: Container(color: Colors.black.withOpacity(0.75))),
          
          // WEBVIEW LAYER
          SafeArea(
            child: IndexedStack(
              index: _index,
              children: _controllers.map((c) => WebViewWidget(controller: c)).toList(),
            ),
          ),

          // LOADING BAR (Biar gak dikira hang)
          if (_progress[_index] < 100)
            Positioned(
              top: 0, left: 0, right: 0,
              child: LinearProgressIndicator(
                value: _progress[_index] / 100,
                backgroundColor: Colors.transparent,
                valueColor: const AlwaysStoppedAnimation<Color>(Colors.purpleAccent),
                minHeight: 3,
              ),
            ),
        ],
      ),
      
      // NAVBAR CYBER GLASS
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(28),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 25, sigmaY: 25),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: Colors.white.withOpacity(0.15), width: 1.5),
                boxShadow: [
                  BoxShadow(color: Colors.purpleAccent.withOpacity(0.1), blurRadius: 20, spreadRadius: 2),
                ],
              ),
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  _navItem(Icons.music_note, 'TikTok', 0),
                  _navItem(Icons.chat, 'WA', 1),
                  _navItem(Icons.upload, 'Studio', 2),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _navItem(IconData icon, String label, int idx) {
    final active = _index == idx;
    return GestureDetector(
      onTap: () => setState(() => _index = idx),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
        decoration: BoxDecoration(
          color: active ? Colors.purpleAccent.withOpacity(0.2) : Colors.transparent,
          borderRadius: BorderRadius.circular(20),
          border: active ? Border.all(color: Colors.purpleAccent.withOpacity(0.5), width: 1) : null,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: active ? Colors.purpleAccent : Colors.white54, size: 22),
            const SizedBox(height: 4),
            Text(label, style: TextStyle(
              color: active ? Colors.purpleAccent : Colors.white54, 
              fontSize: 11, 
              fontWeight: FontWeight.w600,
            )),
          ],
        ),
      ),
    );
  }
}
