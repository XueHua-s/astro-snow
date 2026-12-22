import type { ResumeExperience } from '@/types/resume';

export const resumeExperiences: ResumeExperience[] = [
  {
    id: 'exp-doc2x',
    company: '武汉智识无垠科技有限公司',
    brand: 'Doc2X / NoEdgeAI',
    icon: '/img/resume/doc2x.png',
    role: '全栈工程师 · C 端开发负责人',
    period: '2024.04 – 2026.10',
    links: [
      { label: 'doc2x.com', href: 'https://doc2x.com/' },
      { label: 'doc2x.noedgeai.com', href: 'https://doc2x.noedgeai.com/' },
      { label: 'open.noedgeai.com', href: 'https://open.noedgeai.com/' },
      {
        label: 'API 文档',
        href: 'https://doc2x.noedgeai.com/help/zh-cn/api/doc2x-api-interface.html',
      },
      {
        label: 'doc2x-cli-skills',
        href: 'https://github.com/NoEdgeAI/doc2x-cli-skills',
      },
      {
        label: 'doc2x-mcp',
        href: 'https://github.com/NoEdgeAI/doc2x-mcp',
      },
    ],
    summary:
      '2024 年带领 2 名客户端开发负责 C 端架构设计、任务拆解、Code Review 与发版把关，以 Nx / Turborepo 统一多端共享 SDK；2025 年起团队精简后，依托已有共享架构与 AI 辅助研发，1 人独立承接国内站、国际站（doc2x.com）、Electron 桌面端及核心 AI 商业后端交付，直接对接算法、后端与产品团队保障 5 万日活 C 端稳定迭代。',
    deliverableGroups: [
      {
        id: 'doc2x-ai-features',
        index: '01',
        icon: 'ri:sparkling-line',
        title: 'AI 核心商业功能 0→1 落地',
        stack: ['Go / Gin', 'Rust / Actix Web', 'RAG'],
        highlights: [
          {
            title: '文档知识库问答（RAG）独立交付',
            description:
              '基于 Go（Gin）+ PostgreSQL 落地流式知识库问答服务，以 Protobuf 生成强类型 React 客户端管理多轮会话；通过请求上下文取消防止长连接泄漏，Docker 打包接入分布式网关并联合排查修复代理缓冲导致的流式中断。',
          },
          {
            title: 'AI 主题生成可编辑 PPT 全链路落地',
            description:
              '设计并实现「大纲生成 → 批量配图 → 画板二次编辑 → 导出 PPTX」前后端编排，引入并发限流控制上游模型负载，支持失败重试复用已解析页面及随时改大纲、换图与取消任务，避免重复计算浪费。',
          },
          {
            title: '图片「魔法消除」微服务与并发状态机',
            description:
              '基于 Rust（Actix Web）独立交付图像修复微服务，前端结合 Canvas 笔迹生成遮罩提交；设计请求状态机与笔迹批次管理，根治连续涂抹旧结果覆写新笔迹及无透明通道 JPG 产生黑块的线上缺陷。',
          },
        ],
      },
      {
        id: 'doc2x-arch-perf',
        index: '02',
        icon: 'ri:cpu-line',
        title: '多端架构负责、性能攻坚与可靠性工程',
        stack: ['Nx / Turborepo', 'Electron', 'Rust / WASM'],
        highlights: [
          {
            title: '多端共享 SDK 架构治理（技术负责人核心决策）',
            description:
              '主导以 Nx / Turborepo 搭建 Monorepo，抽离并统一国内站、国际站与桌面客户端共用的 SDK、文档渲染、画板及 PDF 预览核心组件，消除三端逻辑分叉与重复维护成本。',
          },
          {
            title: '长文档 PDF 减重 94% 与高密度阅读可靠性攻坚',
            metric: '1.78 GB → 108 MB',
            description:
              '重构双栏 PDF 导出为共享资源复用，将 216 页样本由 1.78 GB 压至 108 MB 且版式书签无损；基于火焰图将公式渲染迁至 Web Worker 并锁定双栏滚动；落地 IndexedDB 本地恢复与切号自动清缓存，根治公共电脑跨账号数据残留。',
          },
          {
            title: '桌面端启动提速 80% 与跨端 Rust 计算核心',
            metric: '1.6 秒 → 0.3 秒',
            description:
              '主导 Electron 打包、IPC 安全通信与 macOS 自动更新，经启动埋点结合 V8 缓存与代码拆包将热更新冷启动由 1.6 秒缩至 0.3 秒；用 Rust 编写共享扫描（N-API）与图像处理核心编译为 WebAssembly，以并发数与总像素双上限防大图 OOM。',
          },
        ],
      },
      {
        id: 'doc2x-global-ecosystem',
        index: '03',
        icon: 'ri:global-line',
        title: '国际站独立出海与 AI 开发者生态',
        stack: ['i18n / SEO', 'OAuth 2.0 / PKCE', 'MCP / Skills'],
        highlights: [
          {
            title: '独立负责国际站（doc2x.com）出海与 SEO 获客链路',
            description:
              '端到端交付多语言路由（i18n）、Google 登录与跨页翻译进度恢复，建立 Playwright 自动化回归与 Lighthouse 发版质量门禁；搭建 Puppeteer 论文自动翻译与静态页流水线，打通海外自然搜索获客。',
          },
          {
            title: 'AI 开发者生态与科研工具链交付',
            prLinks: [
              {
                label: 'PR #1',
                href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/1',
              },
              {
                label: 'PR #7',
                href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/7',
              },
              {
                label: 'PR #8',
                href: 'https://github.com/NoEdgeAI/doc2x-cli-skills/pull/8',
              },
            ],
            description:
              '维护已发布至 npm 的 Doc2X CLI，实现 OAuth 2.0 / PKCE 授权、桌面会话复用及断点容错批处理；交付 Agent Skills（NoEdgeAI/doc2x-cli-skills #1 #7 #8）并参与 MCP 服务（NoEdgeAI/doc2x-mcp）开发，补强 Zotero 7 插件长耗时解析连接稳定性。',
          },
        ],
      },
    ],
  },
  {
    id: 'exp-benleiyun',
    company: '苏州奔雷云信息科技有限公司',
    icon: 'ri:building-4-line',
    role: 'Node.js 全栈工程师',
    period: '2022.03 – 2024.03',
    summary:
      '十余人研发团队核心全栈，独立或主力交付覆盖现代牧业、上汽集团、上海城建建材及钛锟云的企业级生产系统。',
    stack: ['NestJS', 'Vue 3', 'WebSocket / MQTT'],
    cases: [
      {
        title: '现代牧业 · 智慧牧场三维定位系统',
        category: '全栈开发',
        icon: 'ri:global-line',
        description:
          '基于 NestJS 构建中间层打通既有 Java 单点登录，通过 TCP 实时解析设备坐标与三维轨迹流，前端以 Cesium 实现牧场人员/资产实时监控与历史轨迹回放。',
      },
      {
        title: '上汽集团 · 车联网与营销统一门户',
        category: '微前端门户',
        icon: 'ri:car-line',
        description:
          '以 iframe 微前端整合离散车联网与营销子系统，基于严格来源校验的跨窗口通信实现统一认证、可拖拽工作台布局及多主题/多语言切换。',
      },
      {
        title: '上海城建建材 · 项目与审批管理系统',
        category: '业务开发与部署',
        icon: 'ri:building-2-line',
        description:
          '用 Vue 3 交付多条件审批流、进度甘特图与钉钉扫码登录，自研 Node.js + SFTP 多环境一键打包部署脚本替代人工发布。',
      },
      {
        title: '钛锟云 · 工业物联网设备监控平台',
        category: '实时监控',
        icon: 'ri:cpu-line',
        description:
          '通过 WebSocket + MQTT 实时接入产线设备状态与异常告警，构建故障监控看板、巡检/保养工单流转与履历导出闭环。',
      },
    ],
  },
];
