---
title: 把 Hermes Agent 接到 Telegram 上用了一周，比之前的 OpenClaw 靠谱多了
date: 2026-12-06 19:30:00
tags:
  - Hermes Agent
  - OpenClaw
  - Telegram Bot
  - Armbian
  - AI Agent
categories: 折腾记录
---

这几天把 Hermes Agent 接到了 Telegram 上，用下来最大的感受就是省心。

之前在 RK3528 上折腾过一阵子 OpenClaw，还专门写了篇 [在 RK3528 ARM 开发板上部署 OpenClaw + Telegram Bot 全记录](/blog/post/rk3528开发板部署openclaw-telegram-bot全记录)。那会儿折腾完我给它的评价挺直白的：不能开箱即用，改个小需求烧了我 3 刀 Gemini，当个玩具玩玩还行。

换成 Hermes 之后，同样是接 Telegram 远程指挥干活，差距一下就拉开了。

## 现在的机器

跑服务的板子从之前的 RK3528 换成了网心云 OES，简单列一下配置：

| 项目 | 配置                                                     |
| ---- | -------------------------------------------------------- |
| SoC  | Amlogic A311D（6 核：4×Cortex-A73 + 2×Cortex-A53）       |
| 内存 | 4GB                                                      |
| 系统 | Armbian (Debian 12 Bookworm)                             |
| 硬盘 | 8GB eMMC（系统盘）+ 2×240GB SATA SSD 组 RAID 1（`/srv`） |

因为板载 eMMC 只有 8GB，容器、代码和数据我都统一放在 `/srv` 的 RAID 1 里。Hermes 本体跑在 Docker 容器中，通过宿主机 SSH 通道直接执行维护命令，平时不用担心把宿主机环境弄乱。

## 一次晚上躺着修 Bug 的经历

前几天晚上十一点多，人已经不在电脑前了，宿主机上的 `status-dashboard` 需要把 `src/telemetry.ts` 回退掉，顺带把 Bun 升个级。

我直接在 Telegram 里把需求发给了 Hermes。它先看完现状列了修复步骤，动手前停下来问了一句：“是否按这个方案直接执行？（执行过程中需要你点一次确认重启/覆盖权限）”。

我只回了一句“可以，确保没有遗漏的修复”。接下来大概 6 分钟，聊天界面一直在刷新进度，没有发出去就石沉大海的感觉。跑完之后它直接把结果逐条交了差：

- 把 `src/telemetry.ts` 还原回原版的 `statfsSync` + `statSync`（按文件系统 `dev` 去重，清掉之前引入的 `df -P` 和签名报错）
- 把 Bun 升级到 1.4.5，下载完先过 SHA256 校验，再原子替换 `/srv/opt/bun/bin/bun`，顺手确认了 `/usr/local/bin/bun` 软链接和版本号都正常
- 完整跑了一遍 `bun run check`，包括 `prettier`、`oxlint`、`tsc --noEmit`，以及 5 个测试文件共 13 个用例全部通过，然后重新 `build` 产出 `dist/` 下的前后端文件，最后重启服务做完验证

这套活自己连 SSH 敲也不算难，但真要一步步校验哈希、替换二进制、跑全套检查再重启验证，大晚上实在懒得开电脑。它最让我意外的是没偷懒，说要验证就真的把检查和单测全跑了一遍，没出现那种“嘴上说修好了、实际服务根本没起来”的情况。

## 和之前用 OpenClaw 比，差在哪

主要是省事和听话。

之前搭 OpenClaw 的时候，光是为了让 Telegram Bot 正常跑起来就踩了六个坑：旧版 Google SDK 废弃、初始化接口变更、出口 IP 被地区限制得自己套 Cloudflare Worker、Telegram 的 Markdown 稍微没闭合就报 400 得写纯文本降级，再加上模型参数不兼容。大部分时间全耗在修胶水代码上。Hermes 这边开箱就把 Telegram 接入、进度提示、命令菜单和危险操作确认都做好了，不用自己再糊一层。

再一个就是执行很稳。以前用 OpenClaw，任务稍微长一点就容易跑偏，改着改着把别的地方弄坏，或者原地兜圈子白烧额度。Hermes 这几天用下来，只要把目标和边界交代清楚，它基本能按说好的方案一步步做完，几乎不出偏差。

## 后面

以前觉得手机上用 Telegram 管服务器也就是图个新鲜，现在 Hermes 确实成了日常工具。查一下内存和磁盘、修个小 Bug、拉代码看仓库，发几条消息就能搞定，少开了不少次电脑。后面打算把博客发布和日常巡检也慢慢接进去。
