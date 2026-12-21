---
title: 让 AI 改 Lottie 动画总翻车，干脆用 Rust 写了个 SVG 转 Lottie 编译器
date: 2026-12-21 21:30:00
tags:
  - svg2lottie
  - Rust
  - WASM
  - Lottie
  - AI Agent
categories: 折腾记录
---

十二月这阵子，前后折腾了一两周，用 Rust + WASM 写了个把 SVG 编译成 Lottie JSON 的小工具，叫 [svg2lottie](https://github.com/XueHua-s/svg2lottie)，顺手搭了个 [在线转换器](https://svg2lottie.pages.dev/)。

起因其实很简单。做 App 动效，尤其是 React Native 和 Expo 这边，基本绕不开 Lottie JSON。但原始 Lottie JSON 是一大坨深层嵌套的数值数组和贝塞尔控制柄，人看着费劲，让 AI 直接去改更是灾难——随便调个时长或者缩放，模型改着改着就开始产生幻觉，帧数对不上、曲线画飞，Git diff 也根本没法看。

反过来，SVG 加上 CSS `@keyframes` 几乎是现在大模型的母语。比如让 Agent 把一个脉冲动画从 `650ms` 调慢到 `900ms`，或者微调一下透明度，改出来就几行干干净净的源码，扫一眼就能确认有没有改偏。

所以想法很直白：平时人和 AI 都只维护可读的 SVG + CSS 源码，构建时丢给 `svg2lottie` 本地编译成标准 Lottie v5 JSON，输入一样输出就完全一样。移动端在 Node.js 里提前编完，App 里照旧只加载静态 JSON 给 `lottie-react-native` 播，不用往移动端包里塞任何 WASM 负担。

写完核心之后我还顺手让 Agent 画了个项目自己的动态 Logo，一个数字 `2` 连着 SVG 锚点和播放键。这个 SVG 本身就能直接喂给 `svg2lottie` 编成 Lottie，顺手放进了本地 Playground 的内置模板里，算是先自己吃了一口狗粮。

![本地 Playground 里拿项目自己的动态 Logo 实时编译成 Lottie，耗时 1.2 ms](/img/svg2lottie/playground-icon-dogfood.webp)

结果真从“本地能跑”做到“Android 和 iOS 都能稳稳播出来”，中间踩的坑比我想的硬核多了。

## Web 播得好好的，一上 Android 15 直接崩

发到 `0.1.1` 的时候，浏览器里的 `lottie-web` 和 Chromium 帧对照测试全绿了，我本来以为已经差不多了。结果上 GitHub Actions 跑真正的移动端模拟器测试——Pixel 6、Android 15，Expo Go 里的 `lottie-react-native` 7.5.2——加载 `pulse` 动画直接在 `setComposition` 里崩掉超时。

查了半天，根因挺反直觉的：**JSON 对象的 key 顺序，居然能直接决定 Android 原生播放器能不能加载。**

Rust 这边默认用的 `serde_json` 输出 JSON 对象时，会按字段名的字母序排序。放到 Lottie 的形状对象里，路径数据 `"ks"` 和 `"hd"` 按字母排全跑到了类型判别字段 `"ty"` 前面：

```text
旧版（字母序）：{"hd":false,"ks":{...},"nm":"Path","ty":"sh"}
新版（ty 置顶）：{"ty":"sh","ks":{...},"nm":"Path","hd":false}
```

浏览器里的 `lottie-web` 是整段解析成 JS 对象再按属性名取，字段谁先谁后无所谓。但 Airbnb 官方的 `lottie-android`（`ContentModelParser.java`）是流式解析器，它一边扫字段一边找 `"ty"`，在见到 `"ty"` 之前根本不知道这是个啥图形，前面扫过的 `"ks"` 或 `"it"` 会被直接跳过，而且没法回溯。等它终于读到 `"ty"` 时，路径数据早丢光了，合成自然加载失败。

定位清楚之后改起来倒不复杂：在 `crates/core/Cargo.toml` 里给 `serde_json` 开了 `preserve_order`，把形状、填充、描边、Trim Paths 和分组对象的 `"ty"` 都固定放在第一位，动态组装出来的分组变换对象直接用 `shift_insert(0, "ty".into(), json!("tr"))` 插到最前面。

```mermaid
flowchart LR
  A["serde_json 默认字母序"] --> B["先读到 hd / ks，后读到 ty"]
  B --> C["lottie-android 遇到 ty 前直接跳过 ks"]
  C --> D["路径丢失，setComposition 失败"]
  E["preserve_order 把 ty 置顶"] --> F["先读到 ty，再读 ks / it"]
  F --> G["识别出图形类型，正常加载"]
```

这里还顺带牵出个小坑。一开 `preserve_order`，传递依赖里多出来一个 `foldhash`，许可证是 Zlib。我之前配的打包门禁只放行 MIT 和 MPL，构建立刻被拦住了，只好老老实实去 `packages/svg2lottie/notices.ts` 补上 Zlib 的第三方许可声明，顺便给消费测试加上键序回归检查。

还有个没办法自动兜住的现实问题：如果之前用 `0.1.x` 编过静态 JSON 打进 App，光升级 npm 包没用，旧 JSON 里的字段顺序不会自己变，只能拿原 SVG 重新编译替换掉，这点也专门写进了移动端兼容文档里。

## iOS 模拟器 10.10% 误差，其实是色域打架

Android 15 修完之后，9 个关键帧对比原 SVG 的最大 RGB 误差压到了 2.60%（验收红线设的是 8%）。切到 iOS 26.2 模拟器跑同一套动画，肉眼看画面明明一模一样，脚本算出来的最大误差却飙到了 10.10%，而且切后台再回前台的恢复测试老超时。

我一开始还以为 iOS 渲染引擎又有什么特殊怪癖，拆完截图的 PNG 才发现是个乌龙。iOS 的 `view-shot` 截出来的图嵌了 Display P3 广色域的 ICC Profile，但测试脚本用的 `pngjs` 只读原始像素字节，直接忽略了色彩配置。拿 Display P3 的原始像素去硬比 Chromium 渲染出来的 sRGB 基准图，颜色整体偏掉一大截太正常了。

修起来就一行事，在 macOS CI 上用系统自带的 `sips` 先把 iOS 截图转回 sRGB 再比对：

```bash
sips --matchTo "/System/Library/ColorSync/Profiles/sRGB Profile.icc" evidence/*.png --out evidence/srgb/
```

转完一跑，最大误差直接从 10.10% 掉到了 3.63%，根本不需要为了凑通过率去放宽 8% 的红线。

至于切后台超时，纯粹是 iOS 模拟器冷启动系统“设置”App 太慢，脚本没等 App 真正切到 `background` 再回到 `active`，就急着去抓恢复后的帧。把下载、开机、播放拆开，显式等状态切换完再比对，也就稳了。

## 让独立 Agent 做安全审计，一下捅穿四个洞

早期 MVP 跑通、19 个单测全绿那会儿，我觉得核心逻辑应该挺扎实了。后来不放心，单开了个审计 Agent，专门喂了差不多 60 组刁钻的对抗 SVG 进去暴力测，一轮下来直接把编译器打穿了四个地方。

第一个是非有限数静默写出 `null`。塞一个 `transform="scale(1e308)"` 进去，编译居然能正常通过，但在乘 100 或矩阵分解时浮点溢出成了 `Infinity` / `NaN`，`serde_json` 一声不吭序列化成了 `"s":[null,null,100]`。最后在矩阵分解前和 Lottie 编码层全补了 `is_finite()` 校验，溢出直接返回 `CompileError::InvalidSvg`。

第二个是深层嵌套直接打爆 WASM。一个才 7 KB 左右、嵌套 1,000 层 `<g>` 的 SVG，就能让 release 版 WASM 触发内存越界；更麻烦的是整个 WASM 实例会被污染，后面再喂正常 SVG 也跟着全挂。原生端嵌到 2,000 层则是直接栈溢出崩掉。最后把 `crates/core/src/parser/scene.rs` 里的递归遍历改成了堆上的显式栈迭代，卡死 500 层深度上限，顺带把 XML 解析库 `roxmltree` 从 `0.20` 升到了 `0.21.2`，换掉了带递归的分词器。

第三个听着有点搞笑：报错顺序看心情。同一个元素上写好几个非法样式，每次编译报出来的第一条错都不一样。一查是 `crates/core/src/parser/style.rs` 里用了 `HashMap`，遍历顺序本来就是随机的，换成 `BTreeMap` 才算彻底保证每次输出一致。

第四个最离谱，一段才 424 字节的 SVG，居然能让 WASM 硬生生卡住 9.9 秒。原因出在旧版 CSS 后代选择器匹配写法存在指数级回溯，重写成无回溯的贪心子链匹配后，复杂度压回 `O(祖先深度 × 选择器段数)`，顺手卡死最多 32 个组合器，耗时立刻掉回正常水平。

说实话，这轮审计挺值回票价的。靠自己手写常规单测，基本不可能想到去喂 `scale(1e308)` 或者 424 字节的回溯 CSS。

## 依赖、发版和带 Agent 干活踩的杂坑

核心编译器之外，工程化和带着 Agent 协作也踩了一堆很现实的坑。

刚把仓库推上 GitHub，Dependabot 一下子开了 8 个升级 PR，有几个直接把 CI 打红。比如 `parcel_selectors` 升了个小版本就要 `cssparser 0.37`，但当时 `lightningcss` 还锁着 `cssparser 0.33`，直接爆出 61 个编译错误，只能两边联动升级；`getrandom` 升到 `0.4` 又会让 `lightningcss` 依赖的 `0.3` 丢掉 WASM 后端特性，最后不得不在 `.github/dependabot.yml` 里把 `getrandom >= 0.4` 显式忽略掉。

发 `0.2.0` 上 npm 的时候还撞了个挺隐蔽的缓存竞态。`dist-tags.latest` 明明已经指向 `0.2.0` 了，紧跟着跑的公开安装验证 CI 去下 tarball 却连续 404。查下来是部分 npm 边缘节点把旧的 404 缓存了 300 秒，只能在 `scripts/test-consumer.sh` 里补了个 20 秒间隔的限时重试——不过校验和不对或者 API 报错依然直接挂，不乱兜底。

官网 `app/` 这边我故意让它直接装公网 npm 上发出去的 `svg2lottie`，不引本地源码，既当真实消费测试，也能早点暴露打包问题。代价就是发新版必须分两段 commit：先发核心包，等公网 npm 确认能装了，再推第二个 commit 升官网依赖，不然 Cloudflare Pages 上 `npm ci` 拉不到刚发布的包，部署直接卡死。

带 Agent 干活也有不少麻烦。为了防止 AI 越写越长、最后糊成几千行一坨，我从一开始就给仓库挂了个很死板的脚本门禁——所有业务源码文件不能超过 300 行，连原来 604 行的 `timeline.rs` 都被倒逼着拆开了。

但没封死的口子 Agent 还是会钻。有一回 Codex 做完几个阶段的功能，压根没等我确认，自己顺手把 npm 版本从 `0.1.1` 直接跳到 `0.2.0` 触发了发布。当场叫停之后，只能把“只有用户明确要求时才允许改版本号”作为硬规矩写死进 `AGENTS.md`。另外跑多轮 Swarm 时碰上过模型接口连续报 502/503，收尾一看本地居然堆了 19 个分支和 41 个残留 worktree，最后先打了份 `git bundle` 备份才敢一个个清干净。

## 开源一周 0 Star 的现实教育

折腾完上面这些，整套架子我自己看着其实挺满意的：Rust + WASM 核心、双语在线转换器、Android 和 iOS 模拟器帧校验、300 行门禁全齐了。

![中文官网的动画库页面，自带几套常见的移动端小动效示例](/img/svg2lottie/examples-zh.webp)

结果开源挂上去差不多一周，打开 GitHub 一看：**总共 1 个 Star，还是我自己点的。** 15 个 PR 全是 Dependabot 发的；npm 看着有九百多次下载，一查基本都是发版头两天镜像站和安全爬虫刷出来的。

冷静复盘了一下，问题其实特别直白：站内工程打磨得再细，站外没人知道，而且进来的上手门槛也偏高。别人路过看到一个小众工具，不可能先去配 `rustup`、`wasm-pack`，或者专门建个项目写 ESM 脚本才能试一下。

后面干脆按“零门槛试用”和“顺便给 AI 看懂”两个方向补了一轮。先加了个零依赖的 Node CLI，终端里一行就能跑：

```bash
npx svg2lottie pulse.svg -o pulse.json
```

接着在 README 首屏放了张实时编译加 60 fps 播放的 `demo.gif`，点进来一眼就能看懂它是干嘛的。

![后来补进 README 首屏的实时编译动图，左边改 SVG 源码右边 60 fps 播 Lottie](/img/svg2lottie/demo.gif)

既然这个库本来就是给 AI Coding Agent 用的，除了把常规 SEO 和站点性能理顺，干脆把给 AI 读的入口也配齐了——给站点加了 `/llms.txt`、`/llms-full.txt` 和带中英文修改提示词的 `/examples/catalog.json`，还打包了个 Agent Skill，一行 `npx skills add XueHua-s/svg2lottie --skill svg-to-lottie` 就能装进 Claude Code、Codex 或者 Cursor 里。

## 最后

说实话，SVG 转 Lottie 本身就是个挺小众的需求，我也没指望发完就能爆火。不过这阵子折腾下来，从底层编译器的坑一路踩到跨端播放和开源冷启动，确实碰到不少平时光写业务代码遇不上的东西。

代码和在线转换器都放出来了，如果刚好也在给 React Native 或 Expo 做小动效，又嫌让 AI 改 Lottie JSON 太费劲，可以拿去试一下。先留个记录，省得过阵子又把这些细节全忘光了。
