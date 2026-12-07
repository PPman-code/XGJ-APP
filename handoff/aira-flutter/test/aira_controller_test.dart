import 'dart:async';

import 'package:aira_flutter_handoff/aira/aira.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeReplies implements AiraReplyService {
  var pending = Completer<String>();

  @override
  Future<String> replyTo(String question) {
    pending = Completer<String>();
    return pending.future;
  }

  @override
  void cancel() {}
}

void main() {
  test('late replies are ignored after stopping', () async {
    final service = _FakeReplies();
    final controller = AiraController(service);
    addTearDown(controller.dispose);
    final sending = controller.send('你好');
    controller.stop();
    service.pending.complete('不应出现的回复');
    await sending;
    expect(controller.responding, isFalse);
    expect(controller.messages.single.text, '你好');
  });

  test(
    'retry reuses the original question without duplicating its bubble',
    () async {
      final service = _FakeReplies();
      final controller = AiraController(service);
      addTearDown(controller.dispose);
      final sending = controller.send('你好');
      service.pending.completeError(StateError('模拟失败'));
      await sending;
      expect(controller.canRetry, isTrue);
      final retrying = controller.retry();
      service.pending.complete('你好，有什么可以帮你？');
      await retrying;
      expect(controller.messages.map((message) => message.fromUser), [
        true,
        false,
      ]);
      expect(controller.canRetry, isFalse);
    },
  );
}
