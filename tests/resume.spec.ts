import { describe, expect, it } from 'vitest';
import { resumeData } from '../src/config/resume';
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

  it('keeps all V5.0 sections, headings, metrics, and external links intact', () => {
    expect(resumeData.metrics).toHaveLength(4);
    expect(resumeData.strengths).toHaveLength(3);
    expect(resumeData.skills).toHaveLength(4);
    expect(resumeData.experiences).toHaveLength(2);
    expect(resumeData.featuredProjects).toHaveLength(2);
    expect(resumeData.enterprisePortfolio.cases).toHaveLength(4);
    expect(resumeData.upstreamContributions.length).toBeGreaterThanOrEqual(4);
    expect(resumeData.personalProjects).toHaveLength(1);
    expect(resumeData.education).toHaveLength(2);

    const h2Slugs = resumeData.headings
      .filter((heading) => heading.depth === 2)
      .map((heading) => heading.slug);
    expect(h2Slugs).toEqual([
      'skills',
      'experience',
      'projects',
      'open-source',
      'personal-projects',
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
      {
        slug: resumeData.featuredOpenSource.id,
        text: resumeData.featuredOpenSource.name,
      },
      { slug: 'oss-upstream-prs', text: '已合并外部 PR' },
      ...resumeData.personalProjects.map((project) => ({
        slug: project.id,
        text: project.name,
      })),
    ]);

    const allUrls = [
      resumeData.profile.contact.githubUrl,
      resumeData.featuredOpenSource.repoUrl,
      ...resumeData.featuredProjects.flatMap((project) => [
        ...project.links.map((link) => link.href),
        ...(project.prLinks ?? []).map((pr) => pr.href),
      ]),
      ...resumeData.upstreamContributions.flatMap((item) =>
        item.prs.map((pr) => pr.href),
      ),
      ...resumeData.personalProjects.map((project) => project.repoUrl),
    ];

    for (const url of allUrls) {
      expect(url).toMatch(/^https:\/\//);
    }
  });
});
