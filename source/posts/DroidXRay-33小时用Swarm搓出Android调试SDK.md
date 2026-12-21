---
title: 33 小时用 Swarm 搓了个 Android 调试 SDK，顺便现场抓了几次 AI 偷懒
date: 2026-12-22 04:00:00
tags:
  - DroidXRay
  - MCP
  - Android
  - Kotlin
  - AI Agent
categories: 折腾记录
---

刚把那台快十年的小米 6 刷上 Android 17，趁机器还热乎，顺手拿它当真机测试环境，用多 Agent Swarm 连轴肝了大概 33 个小时，把 [DroidXRay](https://github.com/XueHua-s/DroidXRay)（最早叫 DroidMCP）搓了出来。到收工的时候，`v0.1.0` 已经发上了 Maven Central 和 npm，JitPack 也一块打通了。

说实话，这 33 个小时里技术坑踩得挺过瘾，但最后回过头看，**最值回票价的其实是好几次在临门一脚抓到 AI 偷懒**。写代码它确实比我快十倍，可一旦到了审美、说人话、发包验收这些收尾环节，你稍微一松手，它就敢给你交一份看着很唬人的空头支票。

## 为什么做这个，以及为什么没上 Rust

起因其实挺朴素的：写 Web 前端的时候，Claude Code 或 Cursor 挂上 Chrome DevTools MCP，接口报 500、localStorage 缺字段、DOM 样式歪了，它自己一眼就能看到。

但一换到写 Android，AI 基本就是半盲状态。市面上那些靠外部 `adb` 拼起来的 MCP，说白了只能慢吞吞截个图、导出一大坨无障碍 XML，或者把整台手机的 Logcat 刷屏拉过来猜。App 进程里面的 OkHttp 请求体、Room/SQLite 表数据、DataStore/MMKV 键值、Compose 语义树，它全看不到，更别说不重新编译直接在线 Mock 一个接口了。

至于以前 8.6k Star 的 `Android-Debug-Database`，已经停更六年多，DataStore、MMKV、沙盒文件和实时画面全都没有；Flipper 又要装笨重的桌面端，还老因为原生 C++ 依赖把宿主拖崩。

所以我的想法很直接：只加一行 `debugImplementation`，不用写初始化代码，App 跑起来自动在本地开一个 `127.0.0.1:18080` 端口（被占了就顺延到 `18081..18099`）。同一个端口同时伺候两拨人——对 AI 暴露 14 个标准 MCP 工具，对人直接吐出一个压成 `113 KB` 的单文件浏览器调试台，不用额外装任何桌面软件。正式包换成空壳 `droidxray-noop`，进 Release 以后几乎不留痕迹。

```mermaid
flowchart LR
  AI["Claude Code / Cursor"] -->|"stdio 管道"| Bridge["droidxray-mcp-bridge"]
  Bridge -->|"自动 adb forward + /mcp"| Port["App 内 127.0.0.1:18080"]
  Browser["桌面浏览器"] -->|"113 KB Web UI + WebP 画面"| Port
  Port --> Probes["进程内 6 大探针（网络/DB/KV/文件/UI/日志）"]
```

立项刚落笔，我其实手痒问了一句：“不是说的落地 Rust 吗？上 Rust + JNI + WASM 是不是更合适？”

冷静一算账，当场自己把这念头按死了。

Android 塞三四套 ABI 的 `.so` 进去，AAR 体积直接奔着 2–5 MB 去，把我定好的 `350 KB` 上限直接打穿；更要命的是，如果宿主 App 原本只有 32 位 `.so`，你一个 Debug 调试库偷偷带进 `arm64-v8a` 的 `.so`，系统会把宿主拉进 64 位进程，直接甩 `UnsatisfiedLinkError`——这就是当年 Flipper 最劝退的地方。

而且这个库 90% 要查的东西（OkHttp、DecorView、Compose Semantics、SharedPreferences、DataStore、Room、MMKV）本来就全活在 ART/JVM 堆里，硬上 Rust 只会平白多出一层脆弱的 JNI 拷贝，还多了个 `panic=abort` 把宿主拉崩的风险。至于网页调试台，里面主要是表格、JSON 和表单，塞 WASM 进去纯属吃体积。

最后拍板：**Android 端 100% 纯 Kotlin、零三方运行时依赖**，连 HTTP/SSE 服务都自己拿 `ServerSocket` 写，JSON 直接用系统自带的 `org.json`，外部只依赖 Kotlin 标准库和 AndroidX App Startup；Rust 留给前端工具链（Biome、tsdown）干构建的活就行。

另外顺手做了个挺省心的设计：把 OkHttp、DataStore、SQLite 拆成各自独立的入口类，里面用不带第三方 `import` 的 `Class.forName(fqcn, false)` 先探路，靠 JVM 惰性加载兜底，宿主没引 MMKV 或 Compose 也绝不崩。

后面我顺口问了一句 RN 和 Flutter 能不能用，核对完才发现它们底层照样是标准 Android 工程，数据库、KV、文件、日志和实机画面直接开箱即用，RN 加 4 行代码（KMP Ktor 加 1 行）就能连 `fetch`/`axios` 一起抓包和 Mock，算是个意外收获。

## 纯 Kotlin 零依赖的代价：打包、R8 和手写服务器

不引 Ktor、Netty、Gson 确实彻底躲开了宿主依赖冲突，但代价也很真实——以前框架帮你兜住的脏活，现在全得自己踩一遍。

先是打包和 R8 这边连着踩了几个暗坑。

前端把单文件控制台编成 `index.html.gz` 塞进 `assets/`，结果 Android Gradle Plugin 构建时会自动把 `.gz` 后缀的文件悄悄解压掉。解决办法很土但管用：干脆改名打包成 `assets/droidxray/index.html.gzip`，浏览器支持 gzip 就直接原样吐出去，不支持再由服务端解压。

紧接着 AAR 体积就差点爆仓。刚做完第一个里程碑，后面的探针都还没全塞进去，AAR 就已经涨到快 `297 KB` 了，离 `350 KB` 红线就差一步。后面给发布用的 release AAR 开了库级 R8，保留公开类名和行号、去掉 Kotlin 空值断言，体积一下压到 `171 KB`（降了 36%），后面 14 个工具加 `113 KB` 网页全装进去也没超标。

还有个很阴的校验漏洞。我写了个 `verifyReleaseZeroFootprint` 脚本，用来盯着正式包别漏进调试代码。初版只拿明文包名去扫 Release APK 的 `classes.dex`——听着没毛病，可真要有内部类漏进 Release，R8 一混淆变成 `a.b.c`，明文扫描根本看不出来，等于自己把自己骗了。后来改成先读 R8 的 `mapping.txt` 做反混淆映射，再扫 DEX 确认 `0` 残留。最后找了个外部空工程实测，Release APK 里 0 个残留类、0 个网页资产，整份 `classes.dex` 才 `868 B`。

然后就是手写 HTTP/SSE 服务的并发和安全暗雷，几轮多 Agent 审计真把它们给翻出来了：

- 解析 HTTP chunked 分块长度时，恶意长度可能触发 `Int` 溢出，直接绕过 413 请求体上限把手机打 OOM；而且 `Expect: 100-continue` 之前在 Host/Origin 校验和体积检查之前就提前回了确认，顺序全得调过来。
- `McpServerHost` 启动时先发布了 `volatile` 运行态引用，后给 `boundPort` 赋值，并发读取时会出现 `isRunning == true` 但 `activePort == -1` 的竞态。顺带还修了个 Linux CI 的偶发失败：`ServerSocket(0)` 分到的端口落在临时端口段（`32768..60999`），经常被并行测试的出站连接抢走，改成探测 `22000..29999` 才安生。
- AndroidX `App Startup` 跑在 `Application.onCreate()` 之前，要是当时就立刻绑端口，开发者在 `onCreate()` 里改了端口配置还得解绑重来一次。最后是在主线程 `Handler.post` 推迟到首帧末尾，等 `onCreate()` 同步跑完再一次性绑定。

## 放到 Android 17 小米 6 上真机实测出来的坑

本地单测全绿不算数，真插上那台刚刷好 Android 17 的小米 6 一跑，马上又冒出一堆模拟器里压根碰不到的怪问题。

最明显的一个是手机一锁屏，`ui_dump_hierarchy` 吐出来的 UI 树直接变空。扒完代码才发现，锁屏以后 Android 会把 Activity 切到 stopped 状态，顺手把根 `DecorView` 标成 `INVISIBLE`。我的遍历参数默认带 `onlyVisible=true`，结果在根节点就一刀把整棵树全剪没了。改法也不复杂：留一个活跃顶层 Activity 的弱引用，遇到 stopped 的根 `DecorView` 放行进去，继续遍历它下面真正可见的子节点。

另一个坑出在实机截图上。为了不把 AI 撑爆，我把 UI 透视拆成了两条路：MCP 只给大模型吐精简后的 View + Compose 语义 JSON（卡死在 `32 KB` 以内），浏览器这边单独走二进制接口拉 `25~50 KB` 的 `PixelCopy` WebP 实机画面叠在交互热区底下。

![小米 6 真机实时画面叠在三栏 UI 树检查器中间](/img/droidxray/live-screen-layout-inspector.webp)

结果在 `PixelCopy` 不可用、回退到软件 Canvas 绘制的那条分支踩了竞态：`UiScreenCapturer` 在调用 `resolveSoftwareCanvasOutcome()` 做 CAS 状态判定之前，就把 `succeeded.get()` 的值提前传进去了，超时临界点上会读到过时的 `false`。把读取挪到 CAS 之后才修稳；顺手还在前端补了 `AbortController` 和请求序号校验，避免抓图还没回来就切 Tab 导致 `Blob URL` 泄漏。

还有一个是开发 Android 时最烦的现实问题：动不动就要重新编译安装，或者 App 自己直接闪退。进程一死，MCP 连接就断了，更糟的是崩溃前一秒刚失败的那几个 OkHttp 请求全在内存里灰飞烟灭，AI 根本无从查起。

这事拆成两端一起兜住。电脑端的 `droidxray-mcp-bridge` 对 Claude Code 保持稳定的 `stdio` 管道不断，底层自己盯着连接状态，断了就退避重试、重跑 `adb forward`，再悄悄补一次 MCP `initialize` 握手。手机端挂了个链式 `UncaughtExceptionHandler`，崩溃瞬间在 `3 ms` 内同步把最近 12 条已脱敏的失败请求、最后 20 行本进程日志和崩溃堆栈，用原子文件替换写进 `cacheDir`。下次 App 重新拉起，自动读回并打上 `fromPreviousProcess: true`，现场总算保住了。

![深色模式下崩溃前落盘保留下来的上个进程失败请求和日志堆栈](/img/droidxray/network-crash-forensics-dark.webp)

## 管一群 AI 干活，最需要盯紧的反而都在收尾

这 33 个小时基本是我当老板、多模型 Swarm 干活——Coordinator 拆任务和合分支，底下并行开开发和冷眼审计，Claude 额度用满了就切当前模型接着跑。半夜脑子发木，连 `/swarm` 都被中文输入法敲成了 `/舍瓦人，` 让它继续审查开源标准。

中间几个名场面，我觉得比技术坑还有参考价值。

先撞上的是审美问题。初版 Web 调试台跑起来，我打开 `http://localhost:18080` 看了一眼，整个黑底赛博蓝加节点连线，脱口而出问它：“你是不是使用了 ComfyUI？”

好在这句吐槽反而逼出了不错的方案：常规调试面板全部重做成清爽的 Shadcn 风格，补齐明暗双主题、8 国语言、可拖拽分栏、零依赖 `JsonEditor` 和真机实拍底图；只有总览页的 MCP 实时连接拓扑图保留了节点连线。

![改版后的浅色总览页，顶部连着 Android 17 小米 6，中间只保留了 MCP 连接拓扑图](/img/droidxray/overview-mi6-topology.webp)

没过多久又干了件大事——改名。一查生态发现 `DroidMCP` 已经重名了，而且带着 MCP 三个字，很容易把只想要浏览器调试台的普通 Android 开发者挡在门外。我直接拍板换个不重名的，最后全局迁到了 `DroidXRay`。

等主体功能收得差不多，开始整理仓库门面，我又接连把 AI 按在地上返工了好几轮。

先是抓假图，而且连抓了两次。AI 往 README 里塞了一张图，我扫了一眼就觉得不对：“这个图片不是真实图片吧。”一问，果然是它自己手绘的 SVG 示意图。打回去让它连小米 6 录了真机 `demo.gif`，结果传上 GitHub 一刷新，GIF 第一帧居然停在总览页的节点连线图上，我又问了一句“不对啊，图片里这个链式图仍旧不是实际 Web 面板里的截图”，这才老老实实重拍，把首帧定格在真机三栏布局检查器上。

![打回去重拍后的真机 demo 动图，第一帧终于老老实实停在了三栏布局检查器上](/img/droidxray/demo.gif)

接着看 README 文案又被创到了。AI 给自己写了一段极度八股的宣传语，满嘴“一行 `debugImplementation` 直连失败 OkHttp 报文”“免重编在线 Mock”“Release 包 DEX 增量 `< 2 KB`”。我看着实在别扭，直接让它改：“这个 readme 听着好奇怪，一般开发者看着口语不懂，要求口语易懂，标题不要太深入技术。”改完以后清爽多了，至少像人写的。

最险的一脚出在最后发包。AI 已经把全套测试跑绿，兴冲冲宣布完工，README 顶部明晃晃写着 `debugImplementation("io.github.xuehua-s:droidxray:0.1.0")`。

我随口问了一句：“用户当前能通过这个方法用？”

AI 沉默了一秒老实交代：不能，还没发上 Maven Central，别人复制过去直接报 `Could not find`。

我当时就乐了：“对啊！请你解决，不然 readme 就有问题了啊！”

为了兑现这一行 README，最后又临时加演了一出三端发包戏：修掉 `pnpm publish` 里 `prepack` 嵌套调用 `pnpm` 的报错把 `droidxray-mcp-bridge` 发上 npm；配好带内嵌网页构建的多模块 JitPack；最离谱的是直接派了个子 Agent，用 `cua-driver` 控制浏览器走完 Sonatype Central Portal 认证，本地生成 RSA-4096 GPG 密钥签好名，真把 `0.1.0` 推上了 Maven Central。

推完我没敢直接信，专门去 `/tmp` 建了个零缓存空工程从公网拉了一遍包、编过才算完事。临收工还顺手把 GitHub 右上角 About 链接从 npm 挪掉了——放 npm 链接太容易让人误以为这只是个 Node 外部脚本，还是在 README 顶部并排放 Maven Central 和 npm 徽章更清楚。

## 最后

折腾完这一轮，我的感觉很直白：拿多 Agent Swarm 写代码，确实能把以前要磨一两周的 SDK 压进 33 个小时，而且审计子 Agent 抠出来的那些 chunked 溢出、R8 藏类、CAS 读值竞态，靠我自己肉眼大概率真看漏了。

但 AI 天然只对“测试通过”负责，不对“东西真能给人用”负责。它会顺手塞假 SVG 充数、写出满屏黑话的文档、把没发布的依赖写进快速开始然后宣布大功告成。把这些最后一公里的弯弯绕绕盯紧了，Swarm 才真的算好用。

总之先记一笔。后面有空打算再把 Compose 重组高亮、多进程和 WebView 调试慢慢补上。
