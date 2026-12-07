import 'package:aira_flutter_handoff/main.dart';
// Keep the SDK export so the module can also be imported into older hosts.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('recommendations remain after a reply at narrow phone width', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(const AiraPreviewApp());
    await tester.pumpAndSettle();
    expect(find.text('Hi, 我是 AIRA'), findsOneWidget);
    expect(find.text('今天还有什么事情要处理？'), findsOneWidget);
    await tester.tap(find.text('换一批'));
    await tester.pumpAndSettle();
    expect(find.text('帮我看看明天的课表'), findsOneWidget);
    await tester.tap(find.text('帮我看看明天的课表'));
    await tester.pump();
    expect(find.text('正在思考...'), findsOneWidget);
    expect(find.text('今天我们可以聊一聊'), findsOneWidget);
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(find.text('我可以帮你查看课表、整理待办，也可以带你去给学员点名。你想先看哪一项？'), findsOneWidget);
    expect(find.text('今天我们可以聊一聊'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('expanding and reopening preserves the draft', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(const AiraPreviewApp());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), '保留这条草稿');
    await tester.tap(find.byTooltip('展开对话'));
    await tester.pumpAndSettle();
    expect(find.byTooltip('切回弹层'), findsOneWidget);
    expect(find.text('保留这条草稿'), findsOneWidget);
    await tester.tap(find.byTooltip('返回'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('打开 AIRA'));
    await tester.pumpAndSettle();
    expect(find.text('保留这条草稿'), findsOneWidget);
  });
}
