# AIRA 对话 · Flutter + Dart 交付包

适用范围为教师端 App 首页 v4 打开的 AIRA 对话。包含独立可运行的 Flutter Web 预览、可嵌入的对话模块、局部视觉规格、原型资源和交互测试。预览首页只用于打开弹层。

## 运行

安装 Flutter SDK 后，从本目录运行：

```sh
flutter pub get
flutter run -d chrome
```

页面启动后自动打开 AIRA。浏览器地址追加 `?theme=dark` 可预览深色主题。关闭后，可通过「打开 AIRA」再次进入。生成静态站点使用 `flutter build web`，由静态服务器提供 `build/web`。预览用的示例首页不需要纳入正式工程。iOS 和 Android 可在开发的既有 Flutter 宿主里运行该模块。

## ZIP 内的预构建预览

解压后可使用 `python3 -m http.server 8080 --directory web-preview` 在本机提供预览，访问 `http://localhost:8080`。预构建文件通过本地 HTTP 服务打开。

## 接入正式 Flutter 工程

| 文件 | 职责 |
| --- | --- |
| `lib/aira/aira.dart` | 模块公开入口 |
| `lib/aira/aira_sheet.dart` | 弹层、推荐、消息列表、输入区和状态呈现 |
| `lib/aira/aira_controller.dart` | 会话状态、草稿、取消、重试和回复服务接口 |
| `lib/aira/aira_style.dart` | 浅色、深色与布局值，供映射到宿主主题 |
| `lib/aira/prompt_groups.dart` | 原型的三批初始推荐问句 |
| `assets/aira/` | 原型透明 PNG、原始 SVG 及 Flutter 兼容版品牌图形 |
| `docs/implementation.md` | 视觉规格、交互验收与联调边界 |

宿主在页面或功能模块生命周期内持有 `AiraController`，调用 `showAiraConversation(context, controller: controller)` 打开，离开模块时释放控制器。在宿主的 `pubspec.yaml` 声明 `assets/aira/` 和 `flutter_svg`。预览使用 ChangeNotifier，开发可把状态和服务契约接到已有的状态管理、设计系统和路由。

`DemoAiraReplyService` 仅在本地延迟生成演示回复。正式接口实现 `AiraReplyService`，处理取消与错误。接口示例返回完整文本，正式流式协议和语音需要与接口团队确认。

## 验证命令

交付版本使用 Flutter 3.50.1、Dart 3.14.0 验证。较早 SDK 接入时按宿主锁定的依赖重新解析，预览模块沿用 SDK 的 Material 导出以方便接入现有工程。

```sh
flutter analyze
flutter test
flutter build web
```

参考样式见 [AIRA 截图](docs/aira-reference.png)。[验收说明](docs/implementation.md)。
