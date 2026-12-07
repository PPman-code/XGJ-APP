// Keep the SDK export so the module can also be imported into older hosts.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'aira/aira.dart';

void main() => runApp(const AiraPreviewApp());

class AiraPreviewApp extends StatelessWidget {
  const AiraPreviewApp({super.key, this.openOnLaunch = true});

  final bool openOnLaunch;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AIRA · 教师端交付预览',
      debugShowCheckedModeBanner: false,
      themeMode: Uri.base.queryParameters['theme'] == 'dark'
          ? ThemeMode.dark
          : ThemeMode.light,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF1671C5),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        colorSchemeSeed: const Color(0xFF1671C5),
      ),
      home: _PreviewHost(openOnLaunch: openOnLaunch),
    );
  }
}

class _PreviewHost extends StatefulWidget {
  const _PreviewHost({required this.openOnLaunch});

  final bool openOnLaunch;

  @override
  State<_PreviewHost> createState() => _PreviewHostState();
}

class _PreviewHostState extends State<_PreviewHost> {
  final AiraController _controller = AiraController(DemoAiraReplyService());

  @override
  void initState() {
    super.initState();
    if (widget.openOnLaunch) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _open();
      });
    }
  }

  Future<void> _open() =>
      showAiraConversation(context, controller: _controller);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('教师端首页')),
    body: SafeArea(
      child: Align(
        alignment: Alignment.topLeft,
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            'Hi 上午好，李老师',
            style: Theme.of(context).textTheme.titleLarge,
          ),
        ),
      ),
    ),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _open,
      icon: const Icon(Icons.auto_awesome_outlined),
      label: const Text('打开 AIRA'),
    ),
  );
}
