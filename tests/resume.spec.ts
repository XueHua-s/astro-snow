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

  it('shows both employers and keeps section navigation in sync', () => {
    expect(resumeData.experiences.map(({ company }) => company)).toEqual([
      '武汉市智识无根科技有限公司',
      '苏州奔雷云信息科技有限公司',
    ]);
    expect(resumeData.experiences.map(({ role }) => role)).toEqual([
      'C 端开发负责人 · 后端开发 · Web 客户端开发 · 桌面客户端开发',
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

  it('identifies the Doc2X development lead role consistently', () => {
    const webProject = resumeData.featuredProjects.find(
      ({ id }) => id === 'project-doc2x-web',
    );
    for (const text of [
      resumeData.profile.positioning,
      resumeData.profile.description,
      webProject?.role,
    ]) {
      expect(text).toContain('C 端开发负责人');
    }
    expect(JSON.stringify(resumeData)).not.toMatch(
      /产品(设计|规划|经理|(?:技术)?负责人)/,
    );
  });

  it('describes Doc2X feature development and what users can do', () => {
    const doc2x = resumeData.experiences.find(({ id }) => id === 'exp-doc2x');
    expect(doc2x?.summary).toContain('用户');
    expect(doc2x?.summary).toMatch(/论文|文档/);
    expect(doc2x?.summary).not.toMatch(
      /\b(Go|Gin|Rust|Actix|React|Electron|RAG|Docker|Agent|PPTX?|PDF)\b|微服务|分布式网关/i,
    );
  });

  it('shows the scope of Doc2X Agent backend work in both the profile and the project', () => {
    const project = resumeData.featuredProjects.find(
      ({ id }) => id === 'project-doc2x-web',
    );
    for (const text of [
      resumeData.profile.positioning,
      resumeData.profile.description,
      project?.summary,
    ]) {
      for (const term of [
        'AI Agent 后端',
        '文档问答',
        'PPT 生成',
        '魔法消除',
      ]) {
        expect(text).toContain(term);
      }
    }
    const detail = (feature: string) =>
      project?.highlights.find(({ title }) => title.includes(feature))
        ?.description;
    expect(detail('问答')).toMatch(/Go.*Gin/);
    expect(detail('PPT')).toContain('后端');
    expect(detail('魔法消除')).toMatch(/Rust.*Actix Web/);
  });

  it('distinguishes the React Web client from the earlier Vue 3 project', () => {
    const web = resumeData.featuredProjects.find(
      ({ id }) => id === 'project-doc2x-web',
    );
    expect(web?.summary).toContain('React');
    expect(web?.summary).toContain('TypeScript');
    expect(JSON.stringify(web)).not.toMatch(/\bVue\b/i);
    const construction = resumeData.enterprisePortfolio.cases.find(
      ({ title }) => title.includes('建材'),
    );
    expect(construction?.description).toContain('Vue 3');
  });

  it('describes the backend work in its actual projects', () => {
    expect(resumeData.profile.role).toContain('全栈工程师');
    const doc2x = resumeData.featuredProjects.find(
      (project) => project.id === 'project-doc2x-web',
    );
    const doc2xWork = doc2x?.highlights
      .map((item) => item.description)
      .join(' ');
    for (const term of [
      'Go',
      'Gin',
      'RAG',
      'Docker',
      'Cloudflare',
      '分布式网关',
      'Puppeteer',
      'PPT',
      '图像修复',
      'Actix Web',
    ]) {
      expect(doc2xWork).toContain(term);
    }
    const rendering = doc2x?.highlights.find(({ description }) =>
      description.includes('公式渲染'),
    );
    expect(rendering?.description).toContain('Web Worker');
    expect(JSON.stringify(rendering)).not.toMatch(/[%％]|[0-9]倍/);
    const desktop = resumeData.featuredProjects.find(
      (project) => project.id === 'project-doc2x-desktop',
    );
    expect(desktop?.stack).toEqual(
      expect.arrayContaining(['Rust', 'N-API', 'WebAssembly']),
    );
    const cases = resumeData.enterprisePortfolio.cases;
    expect(
      cases.some(
        ({ stack }) => stack.includes('NestJS') && stack.includes('TCP'),
      ),
    ).toBe(true);
  });

  it('attributes the custom Agent Harness to the Telegram bot', () => {
    const bot = resumeData.personalProjects.find(
      ({ id }) => id === 'project-raidenshinboot',
    );
    const details = JSON.stringify(bot?.highlights);
    for (const term of [
      'Agent Harness',
      '工具',
      '权限',
      'pgvector',
      'BullMQ',
    ]) {
      expect(details).toContain(term);
    }
    expect(JSON.stringify(resumeData)).not.toMatch(
      /project-agent-harness|本地 Agent 运行框架|本机权限|子 Agent|server-status-panel/i,
    );
  });

  it('keeps the resume sections, headings, and external links intact', () => {
    expect(resumeData.skills).toHaveLength(4);
    expect(resumeData.experiences).toHaveLength(2);
    expect(resumeData.featuredProjects).toHaveLength(2);
    expect(resumeData.enterprisePortfolio.cases).toHaveLength(4);
    expect(
      resumeData.upstreamContributions.map(({ project }) => project),
    ).toEqual(
      expect.arrayContaining([
        'Cherry Studio',
        'office-open-xml-viewer',
        'Naive UI',
        'moe-copy-ai',
        'node-unzipper',
      ]),
    );
    expect(resumeData.personalProjects.map(({ id }) => id)).toEqual([
      'project-raidenshinboot',
    ]);
    expect(resumeData.education).toHaveLength(2);

    const h2Slugs = resumeData.headings
      .filter((heading) => heading.depth === 2)
      .map((heading) => heading.slug);
    expect(h2Slugs).toEqual([
      'experience',
      'skills',
      'projects',
      'personal-projects',
      'open-source',
      'education',
    ]);

    const h3Headings = resumeData.headings
      .filter((heading) => heading.depth === 3)
      .map(({ slug, text }) => ({ slug, text }));
    expect(h3Headings).toEqual([
      ...resumeData.experiences.map((item) => ({
        slug: item.id,
        text: item.company,
      })),
      ...resumeData.featuredProjects.map((project) => ({
        slug: project.id,
        text: project.title,
      })),
      {
        slug: resumeData.enterprisePortfolio.id,
        text: resumeData.enterprisePortfolio.title,
      },
      ...resumeData.personalProjects.map((project) => ({
        slug: project.id,
        text: project.name,
      })),
      {
        slug: resumeData.featuredOpenSource.id,
        text: resumeData.featuredOpenSource.name,
      },
      { slug: 'oss-upstream-prs', text: '已合并的开源贡献' },
    ]);

    const allUrls = [
      resumeData.profile.contact.githubUrl,
      resumeData.featuredOpenSource.repoUrl,
      ...resumeData.featuredOpenSource.highlights.flatMap((item) =>
        item.link ? [item.link.href] : [],
      ),
      ...resumeData.featuredProjects.flatMap((project) => [
        ...project.links.map((link) => link.href),
        ...(project.prLinks ?? []).map((pr) => pr.href),
      ]),
      ...resumeData.upstreamContributions.flatMap((item) =>
        item.prs.map((pr) => pr.href),
      ),
      ...resumeData.personalProjects.flatMap(({ repo }) =>
        repo ? [repo.href] : [],
      ),
    ];

    for (const url of allUrls) {
      expect(url).toMatch(/^https:\/\//);
    }
  });
});
