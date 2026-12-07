import 'dart:async';

// Keep the SDK export so the module can also be imported into older hosts.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'aira_controller.dart';
import 'aira_style.dart';

/// Keep [controller] in the calling feature to preserve conversation and draft
/// across openings. Provide the host's own controller binding if needed.
Future<void> showAiraConversation(
  BuildContext context, {
  required AiraController controller,
}) async {
  final safeTop = MediaQuery.paddingOf(context).top;
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    enableDrag: false,
    backgroundColor: Colors.transparent,
    barrierColor: Colors.black54,
    constraints: const BoxConstraints(maxWidth: 560),
    builder: (context) {
      final keyboard = MediaQuery.viewInsetsOf(context).bottom;
      return Padding(
        padding: EdgeInsets.only(bottom: keyboard),
        child: _AiraSheet(controller: controller, safeTop: safeTop),
      );
    },
  );
  if (context.mounted) controller.stop();
}

class _AiraSheet extends StatefulWidget {
  const _AiraSheet({required this.controller, required this.safeTop});

  final AiraController controller;
  final double safeTop;

  @override
  State<_AiraSheet> createState() => _AiraSheetState();
}

class _AiraSheetState extends State<_AiraSheet> {
  late final TextEditingController _input;
  final _scroll = ScrollController();
  final _focus = FocusNode();
  final _messenger = GlobalKey<ScaffoldMessengerState>();
  double _dragDistance = 0;
  bool _expanded = false;
  bool _voiceMode = false;
  bool _holding = false;
  bool _followTail = true;

  AiraController get controller => widget.controller;

  @override
  void initState() {
    super.initState();
    _input = TextEditingController(text: controller.draft);
    _input.addListener(_saveDraft);
    controller.addListener(_update);
    if (controller.messages.isNotEmpty) _scrollToTail();
  }

  void _saveDraft() {
    controller.draft = _input.text;
    setState(() {});
  }

  void _update() {
    if (!mounted) return;
    setState(() {});
    if (_followTail && controller.messages.isNotEmpty) _scrollToTail();
  }

  void _scrollToTail() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scroll.hasClients || !_followTail) return;
      _scroll.jumpTo(_scroll.position.maxScrollExtent);
    });
  }

  void _send(String text, {bool clearDraft = false}) {
    if (text.trim().isEmpty || controller.responding) return;
    _followTail = true;
    if (clearDraft) _input.clear();
    unawaited(controller.send(text));
  }

  void _setExpanded(bool value) {
    _focus.unfocus();
    setState(() => _expanded = value);
  }

  void _showFeedback(String text) {
    final messenger = _messenger.currentState;
    if (messenger == null) return;
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  void dispose() {
    controller.removeListener(_update);
    _input.dispose();
    _focus.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = AiraColors.of(context);
    final keyboardVisible = MediaQuery.viewInsetsOf(context).bottom > 0;
    return FractionallySizedBox(
      alignment: Alignment.bottomCenter,
      heightFactor: _expanded || keyboardVisible ? 1 : .8,
      widthFactor: 1,
      child: Material(
        color: colors.panel,
        clipBehavior: Clip.antiAlias,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(_expanded ? 0 : AiraLayout.panelRadius),
        ),
        child: ScaffoldMessenger(
          key: _messenger,
          child: Scaffold(
            backgroundColor: Colors.transparent,
            resizeToAvoidBottomInset: false,
            body: DefaultTextStyle.merge(
              style: TextStyle(color: colors.text),
              child: Column(
                children: [
                  _header(colors),
                  Expanded(
                    child: NotificationListener<ScrollNotification>(
                      onNotification: (event) {
                        if (event is UserScrollNotification ||
                            (event is ScrollUpdateNotification &&
                                event.dragDetails != null)) {
                          _followTail = event.metrics.extentAfter < 32;
                        }
                        return false;
                      },
                      child: ListView(
                        controller: _scroll,
                        keyboardDismissBehavior:
                            ScrollViewKeyboardDismissBehavior.onDrag,
                        padding: const EdgeInsets.fromLTRB(
                          16,
                          12,
                          16,
                          AiraLayout.composerFade,
                        ),
                        children: [
                          _Welcome(
                            colors: colors,
                            prompts: controller.prompts,
                            responding: controller.responding,
                            onRefresh: controller.refreshPrompts,
                            onSend: _send,
                          ),
                          if (controller.messages.isNotEmpty)
                            const SizedBox(height: 12),
                          for (final message in controller.messages)
                            _message(message, colors),
                          if (controller.responding)
                            Semantics(
                              liveRegion: true,
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 8,
                                ),
                                child: Row(
                                  children: [
                                    _asset('aira-chat-thinking', 12),
                                    const SizedBox(width: 4),
                                    Text(
                                      '正在思考...',
                                      style: TextStyle(color: colors.subtle),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          if (controller.canRetry)
                            Align(
                              alignment: Alignment.centerLeft,
                              child: TextButton(
                                onPressed: () {
                                  _followTail = true;
                                  unawaited(controller.retry());
                                },
                                child: const Text('回复生成失败，重试'),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                  _footer(colors, keyboardVisible),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _header(AiraColors colors) {
    final brand = Semantics(
      image: true,
      label: 'AIRA',
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _asset('aira-chat-mark-flutter', 20),
          const SizedBox(width: 6),
          _asset('aira-chat-wordmark', 50, height: 12, tint: colors.text),
        ],
      ),
    );
    if (_expanded) {
      return Padding(
        padding: EdgeInsets.only(top: widget.safeTop),
        child: SizedBox(
          height: 44,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _iconButton(
                '返回',
                _asset('nav-left', 20, tint: colors.text),
                () => Navigator.pop(context),
              ),
              brand,
              _iconButton(
                '切回弹层',
                _asset('nav-shrink', 20, tint: colors.text),
                () => _setExpanded(false),
              ),
            ],
          ),
        ),
      );
    }
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      onVerticalDragStart: (_) => _dragDistance = 0,
      onVerticalDragUpdate: (event) => _dragDistance += event.primaryDelta ?? 0,
      onVerticalDragEnd: (event) {
        if (_dragDistance > 44 || (event.primaryVelocity ?? 0) > 600) {
          Navigator.pop(context);
        }
      },
      child: Stack(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 16, 4),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                brand,
                _iconButton(
                  '展开对话',
                  _asset('nav-expand', 20, tint: colors.text),
                  () => _setExpanded(true),
                ),
              ],
            ),
          ),
          Align(
            alignment: Alignment.topCenter,
            child: Semantics(
              button: true,
              label: '收起',
              child: InkWell(
                onTap: () => Navigator.pop(context),
                borderRadius: BorderRadius.circular(20),
                child: SizedBox(
                  width: 44,
                  height: 40,
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: Container(
                      margin: const EdgeInsets.only(top: 10),
                      width: 32,
                      height: 4,
                      decoration: BoxDecoration(
                        color: colors.handle,
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _footer(AiraColors colors, bool keyboardVisible) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned(
          top: -AiraLayout.composerFade,
          left: 0,
          right: 0,
          height: AiraLayout.composerFade,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [colors.panel.withValues(alpha: 0), colors.panel],
                ),
              ),
            ),
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            0,
            16,
            10 + (keyboardVisible ? 0 : MediaQuery.paddingOf(context).bottom),
          ),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: colors.surface.withValues(alpha: .88),
              borderRadius: BorderRadius.circular(AiraLayout.composerRadius),
              boxShadow: [
                BoxShadow(
                  color: colors.text.withValues(alpha: .12),
                  blurRadius: 40,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Padding(
              padding: EdgeInsets.fromLTRB(_voiceMode ? 50 : 20, 6, 6, 6),
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  minHeight: AiraLayout.composerHeight - 12,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: _voiceMode ? _voice(colors) : _textInput(colors),
                    ),
                    const SizedBox(width: 4),
                    if (controller.responding)
                      _iconButton(
                        '停止生成',
                        const Icon(
                          Icons.stop_rounded,
                          size: 18,
                          color: Colors.white,
                        ),
                        controller.stop,
                        background: AiraColors.userBubble,
                      )
                    else if (!_voiceMode && _input.text.trim().isNotEmpty)
                      _iconButton(
                        '发送',
                        _asset('aira-chat-send', 16, tint: Colors.white),
                        () => _send(_input.text, clearDraft: true),
                        background: AiraColors.send,
                      )
                    else
                      _iconButton(
                        _voiceMode ? '切换到键盘输入' : '切换到按住说话',
                        _asset(
                          _voiceMode ? 'aira-keyboard' : 'aira-chat-mic',
                          22,
                          tint: colors.text,
                        ),
                        () {
                          _focus.unfocus();
                          setState(() => _voiceMode = !_voiceMode);
                        },
                        background: colors.surface,
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _textInput(AiraColors colors) {
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.enter, control: true): () =>
            _send(_input.text, clearDraft: true),
        const SingleActivator(LogicalKeyboardKey.enter, meta: true): () =>
            _send(_input.text, clearDraft: true),
      },
      child: TextField(
        controller: _input,
        focusNode: _focus,
        keyboardType: TextInputType.multiline,
        textInputAction: TextInputAction.newline,
        minLines: 1,
        maxLines: 5,
        style: TextStyle(fontSize: 16, height: 1.5, color: colors.text),
        decoration: InputDecoration(
          hintText: '发消息或按住说话...',
          hintStyle: TextStyle(color: colors.muted),
          isDense: true,
          border: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(vertical: 8),
        ),
      ),
    );
  }

  Widget _voice(AiraColors colors) {
    return Semantics(
      button: true,
      label: '按住说话',
      onTap: () => _showFeedback('语音输入暂未接入'),
      child: GestureDetector(
        excludeFromSemantics: true,
        onTapDown: (_) => setState(() => _holding = true),
        onTapCancel: () => setState(() => _holding = false),
        onTapUp: (_) {
          setState(() => _holding = false);
          _showFeedback('语音输入暂未接入');
        },
        child: SizedBox(
          height: 40,
          child: Center(
            child: Text(
              _holding ? '松开结束' : '按住说话',
              style: TextStyle(fontSize: 16, color: colors.text),
            ),
          ),
        ),
      ),
    );
  }

  Widget _message(AiraMessage message, AiraColors colors) {
    final fromUser = message.fromUser;
    return Padding(
      padding: EdgeInsets.only(bottom: 8, left: fromUser ? 40 : 0),
      child: Column(
        crossAxisAlignment: fromUser
            ? CrossAxisAlignment.end
            : CrossAxisAlignment.start,
        children: [
          DecoratedBox(
            decoration: BoxDecoration(
              color: fromUser ? AiraColors.userBubble : colors.surface,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: SelectableText(
                message.text,
                style: TextStyle(
                  fontSize: 16,
                  height: 1.5,
                  color: fromUser ? Colors.white : colors.text,
                ),
              ),
            ),
          ),
          if (!fromUser)
            Row(
              children: [
                Text(
                  MaterialLocalizations.of(context).formatTimeOfDay(
                    TimeOfDay.fromDateTime(message.sentAt),
                    alwaysUse24HourFormat: true,
                  ),
                  style: TextStyle(color: colors.muted, fontSize: 12),
                ),
                _iconButton(
                  '复制回复',
                  _asset('aira-message-copy', 16, tint: colors.subtle),
                  () async {
                    try {
                      await Clipboard.setData(
                        ClipboardData(text: message.text),
                      );
                      if (mounted) _showFeedback('复制成功');
                    } on PlatformException {
                      if (mounted) _showFeedback('复制失败，请长按回复复制');
                    }
                  },
                ),
                for (final rating in AiraRating.values)
                  Semantics(
                    selected: message.rating == rating,
                    child: _iconButton(
                      rating == AiraRating.like ? '赞' : '踩',
                      _asset(
                        'aira-message-${rating.name}${message.rating == rating ? '-filled' : ''}',
                        16,
                        tint: colors.subtle,
                      ),
                      () {
                        controller.rate(message, rating);
                        if (message.rating != null)
                          _showFeedback('谢谢你的反馈，我们会继续努力');
                      },
                    ),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

Widget _asset(String name, double size, {double? height, Color? tint}) =>
    SvgPicture.asset(
      'assets/aira/$name.svg',
      width: size,
      height: height ?? size,
      colorFilter: tint == null
          ? null
          : ColorFilter.mode(tint, BlendMode.srcIn),
    );

Widget _iconButton(
  String label,
  Widget icon,
  VoidCallback onTap, {
  Color? background,
}) => SizedBox.square(
  dimension: AiraLayout.actionSize,
  child: IconButton(
    tooltip: label,
    onPressed: onTap,
    style: IconButton.styleFrom(
      backgroundColor: background,
      padding: EdgeInsets.zero,
      minimumSize: const Size.square(AiraLayout.actionSize),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
    ),
    icon: icon,
  ),
);

class _Welcome extends StatelessWidget {
  const _Welcome({
    required this.colors,
    required this.prompts,
    required this.responding,
    required this.onRefresh,
    required this.onSend,
  });

  final AiraColors colors;
  final List<String> prompts;
  final bool responding;
  final VoidCallback onRefresh;
  final ValueChanged<String> onSend;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8),
          child: Row(
            children: [
              SizedBox(
                width: 96,
                height: 106,
                child: ClipRect(
                  child: OverflowBox(
                    alignment: Alignment.topCenter,
                    minHeight: 0,
                    maxHeight: double.infinity,
                    child: Image.asset(
                      'assets/aira/guanzai.png',
                      width: 96,
                      excludeFromSemantics: true,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Padding(
                  padding: EdgeInsets.only(bottom: 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Hi, 我是 AIRA',
                        style: TextStyle(
                          fontSize: 22,
                          height: 28 / 22,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        '你的智校教学与教务 AI 伙伴',
                        style: TextStyle(fontSize: 14, height: 20 / 14),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: const BorderRadius.vertical(
              top: Radius.circular(AiraLayout.recommendationRadius),
            ),
            border: Border(
              top: BorderSide(color: colors.surface.withValues(alpha: .72)),
            ),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                colors.surface.withValues(alpha: .56),
                colors.surface.withValues(alpha: .28),
                colors.surface.withValues(alpha: 0),
              ],
              stops: const [0, .62, 1],
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '今天我们可以聊一聊',
                        style: TextStyle(fontSize: 12, color: colors.subtle),
                      ),
                    ),
                    TextButton.icon(
                      onPressed: onRefresh,
                      style: TextButton.styleFrom(
                        foregroundColor: colors.subtle,
                      ),
                      icon: _asset('nav-refresh', 14, tint: colors.subtle),
                      label: const Text('换一批'),
                    ),
                  ],
                ),
                for (var index = 0; index < prompts.length; index++) ...[
                  if (index > 0) const SizedBox(height: 10),
                  _prompt(prompts[index], featured: index == 0),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _prompt(String label, {required bool featured}) {
    final radius = BorderRadius.circular(featured ? 16 : 28);
    return Material(
      color: featured ? colors.surface : colors.surface.withValues(alpha: .92),
      borderRadius: radius,
      child: InkWell(
        borderRadius: radius,
        onTap: responding ? null : () => onSend(label),
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            featured ? 10 : 8,
            featured ? 10 : 14,
            featured ? 10 : 8,
          ),
          child: Row(
            mainAxisSize: featured ? MainAxisSize.max : MainAxisSize.min,
            mainAxisAlignment: featured
                ? MainAxisAlignment.spaceBetween
                : MainAxisAlignment.start,
            children: [
              Flexible(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: featured ? 15 : 14,
                    height: 1.55,
                    fontWeight: featured ? FontWeight.w600 : FontWeight.w400,
                  ),
                ),
              ),
              SizedBox(width: featured ? 12 : 8),
              if (featured)
                Container(
                  width: AiraLayout.actionSize,
                  height: AiraLayout.actionSize,
                  decoration: const BoxDecoration(
                    color: AiraColors.send,
                    shape: BoxShape.circle,
                  ),
                  alignment: Alignment.center,
                  child: _asset('aira-chat-send', 16, tint: Colors.white),
                )
              else
                const Icon(
                  Icons.subdirectory_arrow_right,
                  size: 14,
                  color: AiraColors.replyArrow,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
