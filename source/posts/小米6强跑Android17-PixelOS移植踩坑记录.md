---
title: 让快十年的小米 6 跑上 Android 17，顺便把 Agent 干到触发风控
date: 2026-12-22 03:50:00
tags:
  - PixelOS
  - 小米6
  - Android 17
  - Linux内核
  - AI Agent
categories: 折腾记录
---

12 月中旬开始断断续续折腾了一周，给手里那台 2017 年的小米 6（`sagit`，骁龙 835，Linux 4.4.302 内核）硬生生移植了 Android 17 的 PixelOS。

从最早点不亮屏的 `R1` 一路磨到 `R8`，发版后又沿着 `v17.0.1` 修到 `v17.0.6`，前前后后攒了 65 份内核和系统补丁，最后连手机端 GitHub 在线 OTA 都跑通了。代码和补丁都放在了 [PixelOS-17-Xiaomi-Mi6-sagit](https://github.com/XueHua-s/PixelOS-17-Xiaomi-Mi6-sagit)。

说实话，真让我自己纯手搓，看到 4.4 老内核对 Android 17 的那一堆报错早就劝退了。这次基本是把 AI Agent 当主力去啃 AOSP 和内核源码，我负责定方向、拿真机刷包抓日志，顺带半夜睡觉或者用台式机打游戏的时候挂着它慢慢编。

![小米 6 跑上 Android 17 的系统更新页，已经更到 v17.0.6](/img/pixelos-mi6-a17/ota-v17-0-6.webp)
![下拉栏里自己塞进去的极客面板和左上角实时性能浮窗](/img/pixelos-mi6-a17/geek-panel-hud.webp)

## 一开始其实没想刷 PixelOS

最开始我只是想给小米 6 折腾一套自带 GMS、顺带做点游戏和续航优化的 LineageOS 24（Android 17）。结果第一步就撞了环境墙：手里主力机是 Apple Silicon Mac，Google 从 Android 12 就砍了 macOS 编译 AOSP 的支持，预编译工具链全是 `linux-x86_64`，APFS 还大小写不敏感。

中间一度心痒过要不要干脆移植 OPPO ColorOS，甚至刷到一半还闪过歪念头，想把底层伪装成澎湃 OS 顺带改串码。跟 Agent 聊了三句自己先清醒了：“那算了，你还是正常开发 PixelOS，当我上面两句话没说。”

最后拍板选 PixelOS 17 很务实：原生自带谷歌服务，设备树又能复用 LineageOS 生态，而且既然都折腾了，就一定要跑最新的 Android 17。机器分工也简单，Mac 负责写代码、跑静态检查和插 USB 刷机，家里另一台 Windows x64 台式机跑 WSL2 Ubuntu 24.04 负责干编译的苦力活。

## Linux 4.4 强撑 Android 17，光开机就踩了一串雷

老机子跑最新安卓，最折磨人的不是编不过，而是编出来、签好名、刷进手机，然后一步一卡死。光是为了稳定点亮进桌面，我就从 `R1` 一路刷到了 `R8`。

```mermaid
flowchart TD
  R1["R1 进 Recovery 秒退：补 MADV_WIPEONFORK"] --> R2["R2 加载 sepolicy 踢回 Fastboot：补 v30 策略与 NLMSG"]
  R2 --> R4["R4 卡 MI Logo 22 分钟：展开 BPF 循环压进 20 KiB"]
  R4 --> R6["R6 激活向导无限重启：拆 EROFS 里的 GMS APEX"]
  R6 --> R7["R7 开谷歌应用闪退：memfd 补 F_SEAL_FUTURE_WRITE"]
  R7 --> R8["R8 稳定进桌面，位图测试 10/10"]
```

`R1` 刷完进 Recovery 直接秒退回原系统。查出来是 Android 17 的 Bionic libc 起 `init` 时就会调 `madvise(..., MADV_WIPEONFORK)`，防止子进程继承父进程的随机数状态；4.4.302 压根没这个分支，直接返回 `EINVAL`，PID 1 当场 `Kernel panic`。只能从上游 Linux 把 `MADV_WIPEONFORK` 反向移植回来。

过了这关，`R2` 加载 `/sepolicy` 又直接把我踢回 Fastboot。Android 17 用的是新版 SELinux 策略格式，4.4 老解析器误判成旧版兼容格式，遇到 `NLMSG` 子类型少读了 1 个字节，后面整张策略表全错位，报 `avtab: invalid type or class`。补上 v30 策略格式和 16 位 netlink 扩展权限，总算能进菜单了。

`R4` 更离谱，刷完卡在 MI Logo 超过 22 分钟。从 `pstore` 扒日志，看到 `vendorBpfLoader` 加载 `/vendor/etc/bpf/filterPowerSupplyEvents.o` 失败（退出码 `121`）。

原版程序里带了个向后跳转的循环，4.4 的 BPF 校验器死活不认有环控制流，偏偏 `init` 又死等 `bpf.progs_loaded=1` 才肯拉起 `zygote`，整台机子就这么干瞪眼。最后把循环手动展开成纯前向跳转——第一版展开出 3606 条指令还捅穿了 20 KiB 套接字上限，再压成 2152 条（17216 B）才放行。

熬到 `R6` 好不容易进了激活向导，结果开始无限重启。挂着诊断内核一口气抓出三条并发暗雷：`kswapd0` 内存回收触发内核断言、`AntService` 注册广播没写导出标志直接抛 `SecurityException` 把 `system_server` 干崩，还有最扎心的 EROFS 问题。

谷歌服务 `com.google.android.gms` 装在 `prodvic.apex` 的 EROFS 镜像里，而 4.4 内核压根不认 EROFS，开机直接找不到 Play 服务。最后只能在构建时把原签名 GMS APK 从 APEX 里拆出来独立预装，顺带保留 136 项权限。

`R7` 终于能稳稳进桌面了，结果打开 Google 或 YouTube 就崩。原因是 Android 17 跨进程传超过 12 KiB 的大位图（Bitmap）会给 `memfd` 加 `F_SEAL_FUTURE_WRITE` 封条，4.4 内核又不支持。把这组封条反向移植进去后，位图往返测试从 4/10 拉满到 10/10，到 `R8` 才算真正通关。

## 进桌面只是开始，真用起来才叫精彩

能进桌面离能正常用还差得远。后面自己当主力机测，再加上把包发到酷安之后机友陆续帮着挑刺，从 `v17.0.1` 一路修到 `v17.0.6`，踩出来的全是实打实的真机 Bug。

### 浏览器一开就黑屏

首版优化包刚编完准备发出去，我随手一试发现 Edge 打开全黑、Chrome 网页预览也加载不出来，偏偏 B 站又能正常看。

扒堆栈才知道，Android 17 换成了 Rust 写的 `zygote_next` 来孵化浏览器隔离沙箱子进程。它会从 `0` 到 `40` 逐个检查并收回 Linux Capability，但小米 6 的 4.4.302 内核只认识 `0..37`（`cap_max_bits() == 38`）。查到 `38..40` 时内核回了个 `EINVAL`，Rust 代码直接把它当致命错误 `panic`（`SIGABRT`），把渲染子进程全干死了。

改 `system/zygote/zygote/src/child_process.rs`，运行时先查 `cap_max_bits()`，只忽略超出内核上限编号的 `EINVAL`。`0..37` 照常收回，SELinux 和 Seccomp 沙箱一点没放水，刷完浏览器立马就亮了。

### 打《原神》整机卡死，LMKD 醒了两千次一个不杀

测《原神》和《番茄小说》时动不动整机卡死，我一开始直觉怀疑是从 Pixel 2 移植来的 Adreno 540 v490 驱动或者 ZRAM 拖了后腿。结果拉日志一看，GPU 稳得很，0 次 native crash、0 次 KGSL hang。

真正把系统拖死的元凶其实是 LMKD 失明了。Android 17 的 `lmkd` 靠读 `/proc/<pid>/status` 里的 `RssAnon:` 来算每个进程占了多少匿名内存，但 `RssAnon` 是 Linux 4.5 才加的字段，4.4.302 里根本没有这一行。

于是 `lmkd` 以为所有进程的匿名内存都是 0——PSI 内存压力爆表把它唤醒了 2000 多次，它一个后台都没杀，硬生生把机器拖到疯狂换页和 UFS 抖动卡死。把 `RssAnon`、`RssFile`、`RssShmem` 反向移植回 4.4 再抬高水位线，它终于肯干活了。

顺手也治了另一个老毛病：小米原厂加密的 `vendor.thermal-engine` 太保守，主板 `xo_therm` 才 42 到 45°C 就拔大核、把 GPU 压到 414 MHz。开机直接禁用它，换上自己写的开源 C++ 服务 `sagit-thermal` 接管，95°C 以下全频放开，只留 95/100/105°C 阶梯限频、115°C 硬件断电红线和电池温度限流防鼓包。这两刀下去，整机流畅度像换了台机器。

### 热点连环坑，和《QQ 飞车》二次启动变哑巴

个人热点一开就秒关，而且是两层坑叠在一起，修完第一个才会露出第二个。

第一层是 Android 17 的 `Tethering` 用 `posix_spawn` 拉起 `dnsmasq` 时，底层调了 Linux 5.9 新增的 `close_range(2)`（系统调用号 `436`），4.4 返回 `-ENOSYS`，`dnsmasq` 还没 `execve` 就退出了。给 arm64 和 compat arm32 反向移植完 `close_range`，热点总算能亮了。

结果连续开关两次又直接报 `-ENOSPC` 打不开。继续往高通 `qcacld-3.0` Wi-Fi 驱动里挖，才发现开热点时驱动分配了一个硬件派生 MAC 槽位，随后用户态随机 MAC 把 `adapter->macAddressCurrent` 改掉了；关热点时驱动拿着改后的随机 MAC 去释放，当然找不到，槽位就这么永久漏光了。在结构体里多留一份初始 `macAddressAllocated`，统一清理完 8 处释放路径才算根治。

游戏声音的坑也挺离谱：好多游戏刚装完第一次启动有声音，退了重开就全哑巴，听歌却完全正常。睡前把症状丢给 Agent，查出来是上游 `msm8998-common` 在 `audio_policy_configuration.xml` 里虚报了小米 6 混音表压根不存在的 AAudio MMAP 通道，游戏音频引擎连上去就死循环报 `-899` 断连静默。关掉 `aaudio.mmap_policy`、删掉 `mmap_no_irq_out/in` 路由，让它回落到好用的低延迟 FastMixer，第二天睡醒刷完一进《QQ 飞车》，终于“出声了”。

### 发酷安后收到的几个真机怪坑

后面我顺手补上了 GitHub 在线一键 OTA——走 4.4.302 的 `F2FS uncrypt` 进 PixelOS Recovery 无损刷入，彻底绕开老旧 TWRP 解密不了 Android 17 FBE `/data` 的死结，又把免 Root 的充电上限、游戏旁路供电和耳机开盖弹窗塞进了系统。发到酷安之后，机友很快帮我揪出了几个藏得很深的坑。

最容易漏的是全面屏侧滑返回没反应。设置里明明开了手势导航，但设备树 `device/xiaomi/sagit` 忘了把 `config_showNavigationBar` 覆写成 `true`，Android 17 的 `DisplayPolicy` 一看没有导航栏，直接不挂 `EdgeBackGestureHandler`。补上这个开关，顺带保留小米 6 下巴的实体电容键，一下就好了。

最硬核的是游戏旁路供电拔线后卡死在“假充电”。进游戏通过 `USER_VOTER` 关闭充电走旁路供电时，如果物理拔掉充电线，高通 PMI8998 充电芯片会触发反向升压（reverse-boost），电池反过来把 `USBIN` 拉高，硬件以为线还插着，压根不发拔出中断。

同时 AICL 电流会跌到硬件下限 `25 mA`，偏偏高通原厂的 `BOOST_BACK_WA` 只在每秒爆发多次 `SWITCH_POWER_OK` 中断风暴时才救场，关充旁路态下不会触发。结果退游戏恢复充电标志后，状态机拿着假的 `USBIN_PLUGIN=1` 锁死了——手机明明在以 `-1921 mA` 狂掉电，右上角还一直显示“充电中”，再插真充电器也充不进电。

最后是在内核 `qpnp-smb2` 里盯住“关充/放电且 AICL 跌至 `<= 25 mA`”的条件，用独立锁 `bb_lock` 安全拉起原厂 750 ms 瞬态 `BOOST_BACK_VOTER` 打断锁存，让 VBUS 归零走回原生拔线流程。同时让 `sagit-thermal` 常态从 sysfs 读回真实状态，别让假状态一直挂着，这才把这颗硬件雷拆掉。

还有 AirPods 4 开盖不弹窗，抓蓝牙栈日志连扒出四层原因：旧 RSSI 阈值 `-70 dBm` 对小米 6 的 WCN3990 太苛刻，放桌上常在 `-71 ~ -80 dBm` 直接被丢弃；Android 17 对长时低功耗 BLE 扫描满 10 分钟还会强制降级，日志里明晃晃标了 `(Forced)`。

再往下翻，WCN3990 硬件过滤槽扣完 GMS 只剩 7 个且不支持 LE Coded PHY，加上 AirPods 4 会发非明文 `0x07` 帧和刚唤醒的全 `0xF` 电量帧。最后切成 `SCAN_MODE_BALANCED`、固定 `PHY_LE_1M`、硬件过滤收紧到 5 条、每 8 分钟静默续期，再补上 `0x01` 明文前缀和唤醒帧的解析，弹窗总算稳了。

![免 Root 的充电上限保护和游戏自动旁路供电开关](/img/pixelos-mi6-a17/bypass-charging.webp)
![修完 BLE 扫描坑之后的蓝牙耳机开盖弹窗设置页](/img/pixelos-mi6-a17/earbuds-popup.webp)

## 顺带摸出来的几条 Agent 协作经验

这趟折腾下来，除了把老手机救活，跟 AI Agent 磨合出来的几个片段其实挺有意思。

**千万别在半夜上头开“无数多的 swarm”。** 卡在 `R5` 和 `R6` 循环重启那晚，我凌晨被折腾得有点崩溃，先吐槽了一句“一定非要这么慢慢调试吗？不能够一次性修复完毕吗？”，过会儿一咬牙直接放话：“使用 swarm，无数多的 swarm，仔细检查，我不缺 tokens。”

结果六分钟不到，Codex 直接弹出 OpenAI 的网络安全风控拦截，让去申请 Daybreak。想想也怪不得人家：深更半夜拉一堆并发 Agent 狂翻内核源码、改 SELinux 策略、写 BPF 补丁，从风控视角看确实像在搞安全攻防。赶紧紧急叫停把子 Agent 上限锁回最多 3 个，后面就再没撞过墙。

再一个就是把“编译、刷机、抓日志”做成半异步来跑。编一次完整 AOSP 动辄一两小时，干守在屏幕前纯属煎熬。后面我基本是睡前把 `logcat` 或 `pstore` 丢给 Agent，留一句“我接着睡了，你慢慢打包”（有天凌晨五点迷迷糊糊敲成了“你慢慢打爆”，五秒后赶紧改了回来），醒来直接拿编好的包刷机验证。

另一头 Windows 编译机平时还得兼职打游戏，全程都在跟 Agent 玩资源拉锯：我要开游戏了，就让它把 WSL2 限在 `-j2`、`CPUQuota=240%`、`MemoryMax=6G`、`IOSchedulingClass=idle`；不玩了就喊一句“放开性能编译”，倒也互不耽误。

还有个特别管用的土办法：吃了几次返工的亏以后，我专门让 Agent 把项目规矩和小米 6 踩过的坑直接写进仓库的 `AGENTS.md` 和 Skills 里，并且定了个规矩——改完代码不许直接开编，先拉审查 Agent 过一遍。“你太着急编译了”，这句话在改内核时太值钱了，提前五分钟多审一眼，能省掉后面两小时的编包加排查。

## 后面

折腾完这一轮，这台快十年的小米 6 算是彻底复活了。能跑 Android 17，日常亮屏、开热点、打游戏、连 AirPods 4 都正常，后续更新也不用再插电脑，手机里点一下就能在线 OTA。

对我来说更实在的收获，是桌面上白捡了一台随便折腾也不心疼的 Android 17 真机测试机。有了这台现成的靶机，正好拿它去测后面紧接着折腾的一个 Android 调试工具，那边的坑下篇再单独记。
