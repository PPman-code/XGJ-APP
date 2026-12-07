// Keep the SDK export so the module can also be imported into older hosts.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

/// Values derived from the current teacher App v4 preview, in logical pixels.
abstract final class AiraLayout {
  static const pageInset = 16.0;
  static const panelRadius = 16.0;
  static const recommendationRadius = 24.0;
  static const composerHeight = 52.0;
  static const composerRadius = 26.0;
  static const actionSize = 40.0;
  static const composerFade = 16.0;
}

class AiraColors {
  const AiraColors({
    required this.panel,
    required this.surface,
    required this.text,
    required this.subtle,
    required this.muted,
    required this.handle,
  });

  static AiraColors of(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark ? dark : light;

  static const light = AiraColors(
    panel: Color(0xFFEEF2FB),
    surface: Colors.white,
    text: Color(0xFF2D2F31),
    subtle: Color(0xFF5D6166),
    muted: Color(0xFF8B919C),
    handle: Color(0xFFBABFC8),
  );

  static const dark = AiraColors(
    panel: Color(0xFF101113),
    surface: Color(0xFF26282B),
    text: Color(0xFFF2F3F5),
    subtle: Color(0xFFBFC3CC),
    muted: Color(0xFFA2A9B6),
    handle: Color(0xFF686F7A),
  );

  static const send = Color(0xFF10CDF7);
  static const userBubble = Color(0xFF1671C5);
  static const replyArrow = Color(0xFF6D8FC5);

  final Color panel;
  final Color surface;
  final Color text;
  final Color subtle;
  final Color muted;
  final Color handle;
}
