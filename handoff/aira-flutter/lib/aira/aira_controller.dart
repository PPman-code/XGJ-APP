import 'dart:async';

import 'package:flutter/foundation.dart';

import 'prompt_groups.dart';

enum AiraRating { like, dislike }

class AiraMessage {
  AiraMessage(this.text, {required this.fromUser}) : sentAt = DateTime.now();

  final String text;
  final bool fromUser;
  final DateTime sentAt;
  AiraRating? rating;
}

/// The host can replace this port with a test environment service.
abstract interface class AiraReplyService {
  Future<String> replyTo(String question);
  void cancel();
}

class DemoAiraReplyService implements AiraReplyService {
  Timer? _timer;
  Completer<String>? _reply;

  @override
  Future<String> replyTo(String question) {
    final result = _reply = Completer<String>();
    _timer = Timer(const Duration(seconds: 3), () {
      _reply = null;
      result.complete(
        RegExp(r'^(你好|您好)[！!。？?]*$').hasMatch(question)
            ? '你好啊，有什么可以帮助你？'
            : '我可以帮你查看课表、整理待办，也可以带你去给学员点名。你想先看哪一项？',
      );
    });
    return result.future;
  }

  @override
  void cancel() {
    _timer?.cancel();
    _reply?.completeError(const _CancelledReply());
    _reply = null;
  }
}

class _CancelledReply implements Exception {
  const _CancelledReply();
}

class AiraController extends ChangeNotifier {
  AiraController(this._service);

  final AiraReplyService _service;
  final List<AiraMessage> _messages = [];
  int _request = 0;
  String? _failedQuestion;

  int promptGroup = 0;
  bool responding = false;
  String draft = '';

  List<AiraMessage> get messages => List.unmodifiable(_messages);
  List<String> get prompts => airaPromptGroups[promptGroup];
  bool get canRetry => _failedQuestion != null;

  void refreshPrompts() {
    promptGroup = (promptGroup + 1) % airaPromptGroups.length;
    notifyListeners();
  }

  Future<void> send(String text) async {
    final question = text.trim();
    if (question.isEmpty || responding) return;
    _messages.add(AiraMessage(question, fromUser: true));
    await _requestReply(question);
  }

  Future<void> retry() async {
    final question = _failedQuestion;
    if (question != null && !responding) await _requestReply(question);
  }

  Future<void> _requestReply(String question) async {
    final request = ++_request;
    _failedQuestion = null;
    responding = true;
    notifyListeners();
    try {
      final answer = await _service.replyTo(question);
      if (request != _request) return;
      _messages.add(AiraMessage(answer, fromUser: false));
    } catch (_) {
      if (request != _request) return;
      _failedQuestion = question;
    } finally {
      if (request == _request) {
        responding = false;
        notifyListeners();
      }
    }
  }

  void stop() {
    if (!responding) return;
    _request++;
    responding = false;
    _service.cancel();
    notifyListeners();
  }

  void rate(AiraMessage message, AiraRating rating) {
    message.rating = message.rating == rating ? null : rating;
    notifyListeners();
  }

  @override
  void dispose() {
    _request++;
    _service.cancel();
    super.dispose();
  }
}
