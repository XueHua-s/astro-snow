import { describe, expect, it } from 'vitest';
import { resumeData, resumeSections } from '../src/config/resume';
import {
  findResumePrivacyViolations,
  validateResumeContactKeys,
} from '../src/lib/resume-privacy';

describe('resume data & privacy guardrails', () => {
  it('exposes strictly Email and GitHub as public contacts with zero sensitive PII', () => {
    const unexpectedContactKeys = validateResumeContactKeys(
      resumeData.profile.contact as unknown as Record<string, unknown>,
    );
    expect(unexpectedContactKeys).toEqual([]);
    expect(resumeData.profile.contact.email).toMatch(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    );
    expect(resumeData.profile.contact.githubUrl).toMatch(
      /^https:\/\/github\.com\/[A-Za-z0-9-]+$/,
    );

    const serialized = JSON.stringify(resumeData);
    expect(findResumePrivacyViolations(serialized)).toEqual([]);
    expect(resumeData.profile.displayName).toBe('snow');
    expect(serialized).not.toContain('李嘉欣');
  });

  it('rejects synthetic PII payloads such as phone, WeChat, ID card, or age', () => {
    const leakySample = [
      '手机号：138-1234-5678',
      '微信号: secret_wx_99',
      '身份证 42060119990101123X',
      '年龄：26',
      '意向城市：上海 · 随时到岗',
    ].join('\n');

    const violations = findResumePrivacyViolations(leakySample);
    const rules = violations.map((item) => item.rule);

    expect(rules).toContain('cn-mobile-phone');
    expect(rules).toContain('cn-national-id');
    expect(rules).toContain('wechat-or-qq-contact');
    expect(rules).toContain('phone-or-address-label');
    expect(rules).toContain('birth-or-age-label');
    expect(rules).toContain('availability-or-status-leak');

    expect(
      validateResumeContactKeys({
        email: 'a@example.com',
        githubUrl: 'https://github.com/example',
        githubHandle: 'github.com/example',
        phone: '13800138000',
        wechat: 'demo',
      }),
    ).toEqual(['phone', 'wechat']);
  });

  it('uses verified company names, single credible titles, and synced section navigation', () => {
    expect(resumeData.experiences.map(({ company }) => company)).toEqual([
      '武汉智识无垠科技有限公司',
      '苏州奔雷云信息科技有限公司',
    ]);
    expect(JSON.stringify(resumeData)).not.toContain('无根');
    expect(resumeData.experiences.map(({ role }) => role)).toEqual([
      '全栈工程师 · C 端开发负责人',
      'Node.js 全栈工程师',
    ]);
    expect(resumeData.headings.filter(({ depth }) => depth === 2)).toEqual(
      Object.entries(resumeSections).map(([slug, { text }]) => ({
        depth: 2,
        slug,
        text,
      })),
    );
  });

  it('documents real 2024->2025 Doc2X leadership scope without product-manager framing', () => {
    const doc2x = resumeData.experiences.find(({ id }) => id === 'exp-doc2x');
    for (const text of [
      resumeData.profile.positioning,
      resumeData.profile.description,
      doc2x?.role,
    ]) {
      expect(text).toContain('C 端开发负责人');
    }
    expect(resumeData.profile.positioning).toContain(
      '平台累计处理数十亿页文档',
    );
    expect(resumeData.profile.description).toContain(
      '平台累计处理数十亿页文档',
    );
    expect(resumeData.profile.positioning).toContain('C 端日活 5 万');
    expect(resumeData.profile.positioning).toContain('PDF 体积减重 94%');
    expect(resumeData.profile.positioning).toContain('桌面冷启动提速 80%');
    expect(doc2x?.summary).toContain('2 名客户端开发');
    expect(doc2x?.summary).toContain('2025 年起团队精简后');
    expect(doc2x?.summary).toContain('5 万日活');
    expect(JSON.stringify(resumeData)).not.toMatch(
      /底座|沉淀|2 人 → 1 人扛全端/,
    );
    expect(JSON.stringify(resumeData)).not.toMatch(
      /产品(设计|规划|经理|(?:技术)?负责人)/,
    );
  });

  it('prunes skills to 3 groups / 20 production core items and caps total page pills <= 35', () => {
    expect(resumeData.skills).toHaveLength(3);
    const skillTokens = resumeData.skills.flatMap((group) => [
      ...group.coreSkills,
      ...group.ecosystemSkills,
    ]);
    expect(skillTokens).toHaveLength(20);

    const serializedSkills = JSON.stringify(resumeData.skills);
    expect(serializedSkills).not.toMatch(
      /\b(Hono|Drizzle|BullMQ|pgvector|Agent Harness|Cloudflare|Claude Code|Codex|n8n|Supabase|SQLx)\b/i,
    );
    expect(skillTokens.filter((token) => /\bRust\b/i.test(token))).toHaveLength(
      1,
    );

    const totalPills =
      skillTokens.length +
      resumeData.experiences.reduce(
        (sum, exp) =>
          sum +
          (exp.stack?.length ?? 0) +
          (exp.deliverableGroups ?? []).reduce(
            (groupSum, group) => groupSum + group.stack.length,
            0,
          ),
        0,
      ) +
      resumeData.featuredOpenSource.stack.length;
    expect(totalPills).toBe(34);
    expect(totalPills).toBeLessThanOrEqual(35);
  });

  it('structures Doc2X into 3 senior pillars with 8 outcome-first bullets and zero fluff tails', () => {
    const doc2x = resumeData.experiences.find(({ id }) => id === 'exp-doc2x');
    expect(doc2x?.deliverableGroups?.map(({ id }) => id)).toEqual([
      'doc2x-ai-features',
      'doc2x-arch-perf',
      'doc2x-global-ecosystem',
    ]);
    const highlights = (doc2x?.deliverableGroups ?? []).flatMap(
      (group) => group.highlights,
    );
    expect(highlights).toHaveLength(8);

    const combinedText = highlights.map((item) => item.description).join(' ');
    for (const term of [
      'Go（Gin）',
      'Protobuf',
      'Docker',
      'PPTX',
      'Rust（Actix Web）',
      'Nx / Turborepo',
      '1.78 GB 压至 108 MB',
      'Web Worker',
      'IndexedDB',
      '1.6 秒缩至 0.3 秒',
      'N-API',
      'WebAssembly',
      'Playwright',
      'Lighthouse',
      'Puppeteer',
      'OAuth 2.0 / PKCE',
      'NoEdgeAI/doc2x-cli-skills',
      'NoEdgeAI/doc2x-mcp',
      'Zotero 7',
    ]) {
      expect(combinedText).toContain(term);
    }

    expect(combinedText).not.toMatch(
      /保障流畅可靠|助力自然流量|保障回答逐段稳定输出|保障连续编辑体验流畅可靠/,
    );
    const formulaHighlight = highlights.find(({ description }) =>
      description.includes('公式渲染'),
    );
    expect(formulaHighlight?.description).toContain('Web Worker');
    expect(formulaHighlight?.description).not.toMatch(/[%％]|[0-9]倍/);
  });

  it('scopes Benleiyun strictly to the 4 verified enterprise cases with zero Paike SaaS leaks', () => {
    const benleiyun = resumeData.experiences.find(
      ({ id }) => id === 'exp-benleiyun',
    );
    expect(benleiyun?.cases).toHaveLength(4);
    expect(benleiyun?.cases?.map(({ title }) => title)).toEqual([
      '现代牧业 · 智慧牧场三维定位系统',
      '上汽集团 · 车联网与营销统一门户',
      '上海城建建材 · 项目与审批管理系统',
      '钛锟云 · 工业物联网设备监控平台',
    ]);
    expect(JSON.stringify(resumeData)).not.toMatch(
      /拍客|普田|金亭|南华纺织|BlyCRM|PMIS|ouchn-learn/i,
    );
  });

  it('leads open source with 3 mainstream repos with scale badges and compact 1-line RaidenShinBoot', () => {
    expect(
      resumeData.upstreamContributions.map(({ project }) => project),
    ).toEqual([
      'CherryHQ/cherry-studio',
      'tusen-ai/naive-ui',
      'yukiyokotani/office-open-xml-viewer',
    ]);
    expect(resumeData.upstreamContributions[0]?.scaleBadge).toContain(
      '5 万+ Star',
    );
    expect(resumeData.upstreamContributions[1]?.scaleBadge).toContain(
      '1.8 万+ Star',
    );
    expect(JSON.stringify(resumeData)).not.toMatch(
      /moe-copy-ai|node-unzipper|vue-markdown-next|Server-Status-Panel|project-agent-harness/i,
    );

    const bot = resumeData.personalProjects.find(
      ({ id }) => id === 'project-raidenshinboot',
    );
    expect(bot?.summary).toContain('TypeScript');
    expect(bot?.summary.length).toBeLessThanOrEqual(45);
  });

  it('keeps headings, CS education major, and all 19 public clickable URLs valid', () => {
    expect(resumeData.education).toEqual([
      {
        school: '国家开放大学',
        degree: '计算机科学与技术 · 非全日制本科',
        period: '2025.09 – 2028.01（预计）',
        status: '在读',
      },
      {
        school: '襄阳汽车职业技术学院',
        degree: '移动通信 · 全日制专科',
        period: '2020.06 – 2022.09',
        status: '已毕业',
      },
    ]);

    const h2Slugs = resumeData.headings
      .filter((heading) => heading.depth === 2)
      .map((heading) => heading.slug);
    expect(h2Slugs).toEqual([
      'skills',
      'experience',
      'open-source',
      'education',
    ]);

    const h3Headings = resumeData.headings
      .filter((heading) => heading.depth === 3)
      .map(({ slug, text }) => ({ slug, text }));
    expect(h3Headings).toEqual([
      { slug: 'exp-doc2x', text: '武汉智识无垠科技有限公司' },
      { slug: 'doc2x-ai-features', text: 'AI 核心商业功能 0→1 落地' },
      { slug: 'doc2x-arch-perf', text: '多端架构负责、性能攻坚与可靠性工程' },
      {
        slug: 'doc2x-global-ecosystem',
        text: '国际站独立出海与 AI 开发者生态',
      },
      { slug: 'exp-benleiyun', text: '苏州奔雷云信息科技有限公司' },
      { slug: 'oss-upstream-prs', text: '已合并的主流开源贡献' },
      { slug: 'oss-fast-md5-web', text: 'fast-md5-web' },
      { slug: 'project-raidenshinboot', text: 'RaidenShinBoot' },
    ]);

    const allUrls = [
      resumeData.profile.contact.githubUrl,
      ...resumeData.experiences.flatMap((exp) => [
        ...(exp.links ?? []).map((link) => link.href),
        ...(exp.deliverableGroups ?? []).flatMap((group) =>
          group.highlights.flatMap((item) => [
            ...(item.link ? [item.link.href] : []),
            ...(item.prLinks ?? []).map((pr) => pr.href),
          ]),
        ),
      ]),
      ...resumeData.upstreamContributions.flatMap((item) =>
        item.prs.map((pr) => pr.href),
      ),
      resumeData.featuredOpenSource.repoUrl,
      ...resumeData.featuredOpenSource.highlights.flatMap((item) =>
        item.link ? [item.link.href] : [],
      ),
      ...resumeData.personalProjects.flatMap(({ repo }) =>
        repo ? [repo.href] : [],
      ),
    ];

    // 18 https:// URLs + 1 mailto: contact = 19 public clickable URIs
    expect(allUrls).toHaveLength(18);
    expect(allUrls).toContain('https://open.noedgeai.com/');
    for (const url of allUrls) {
      expect(url).toMatch(/^https:\/\//);
    }
  });
});
