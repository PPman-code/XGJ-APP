# 智校 · 移动端设计工作区

用于移动端 H5 设计、交互预览与开发交付。React + TypeScript + Vite + Base UI，基础设计规范继承智校 PC，移动端独立维护。

## 启动

```sh
nvm use
pnpm install --frozen-lockfile
pnpm dev:lan
```

运行时 Node 22.17.0；pnpm 11.25.0（packageManager 已锁定）。
电脑访问 http://localhost:5178/ 。首页点击「手机预览」，扫码或复制局域网链接到手机。
手机与电脑连接同一 Wi-Fi，电脑保持运行；项目改动自动热更新。无二维码时检查网络连接，端口、防火墙和访客网络隔离可能影响访问。

## 页面

本项目只维护教师端 App 页面与从页面沉淀的通用交互示例，H5 业务页面已于 2026-12-04 移除。

- /#/：设计工作区，iframe 真实 viewport，支持 360/375/390/430px 和 Light/Dark。
- /#/?page=teacher-app：教师端 App，工作台支持 v1–v4 版本切换。
- /#/?page=samples：交互示例（筛选面板、加减积分、规格与选座），均为本地模拟数据。
- /#/mobile：独立手机组件预览，可按导航与操作、表单与选择、信息展示、弹层与菜单、状态与反馈筛选。
- Design Token 三层（侧栏「Design Token」分组）：
  - /#/palette：展示 palette.json 中的全部基础色阶与黑白透明度工具色，提供 JSON 源文件链接。
  - /#/roles：第二层公共角色，默认查看品牌、功能、链接、中性，工具色角色按需展开。
  - /#/tokens：第三层语义色表格，按通用 Token、组件 Token 查看各自源文件的颜色定义、亮暗角色引用和当前色值。
- /#/palette/modules：侧栏「模块配色」分组入口，按模块查看角色和语义用途，切到「物理色阶」可逐项查看 palette-module.json。
- /#/handoff：基础尺寸、自动生成的颜色 token、组件索引与来源。

浏览器 hash 路由支持静态托管；未发布到公网。二维码属于局域网地址，不代表公网部署。

## 验证

```sh
pnpm check
pnpm build
pnpm test:e2e
```

测试使用本机 Chrome（见 playwright.config.ts）。没有 Chrome 时可安装 Chrome，或改为 Playwright Chromium 并执行 pnpm exec playwright install chromium。
构建产物位于 dist/；pnpm preview 可在本地验证生产构建。
真机键盘、安全区和微信 WebView 尚需设备验收，不能由桌面模拟替代。

## 规范与目录

先读 DESIGN.md，详细规范在 design-system/。
颜色链路：palette.json + palette-module.json → roles.json + roles-module.json → tokens.json + tokens-specialized.json → CSS → 本地组件。
修改 token 后运行 pnpm generate:tokens；pnpm check:generated 验证生成文件同步。
PC 来源及哈希见 design-system/tokens/sources/，构建不依赖 PC 项目目录。
src/components/ui/ 封装基础交互；src/pages/ 放页面；业务版本遵循 design-system/page-versioning.md。

初始化包含工程入口和组件示例；没有账号、权限、真实接口或业务数据。后续从第一个真实业务页面逐步建立组件与页面库。

## 图标库

正式使用 ssx-design / 5242145，共 180 个图标；源 ZIP 位于 design-assets/iconfont/。

首个业务页面：教师端 App，工作区 `/#/?page=teacher-app`，独立路由 `/#/pages/teacher-app/v1`；Figma 来源、实现边界和验收范围见 docs/requirements/teacher-app.md。通用交互示例见 `/#/pages/samples/v1`。
pnpm generate:icons 生成本地 SVG、类型与下载包；pnpm generate 同步 token 和图标。
pnpm test:icons 验证归档和 SVG；交付页可以预览、检索与下载图标库。
