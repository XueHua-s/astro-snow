import { expect, test, type Page } from '@playwright/test';
import { resumeData } from '../../src/config/resume';
import { findResumePrivacyViolations } from '../../src/lib/resume-privacy';
import { setupRuntimeErrorCollector } from './helpers/runtime-errors';

/**
 * Root horizontal overflow in CSS px. FIXED: Chromium reserves the stable 8px
 * scrollbar gutter even when headless `--hide-scrollbars` hides the bar, so the
 * root lays out at viewport - 8 while clientWidth/innerWidth report the full
 * viewport. Comparing against the root's own border box is gutter-agnostic.
 */
const measureRootOverflow = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return {
      overflow: root.scrollWidth - root.offsetWidth,
      rootWidth: root.offsetWidth,
    };
  });

test('resume page exposes full-stack experience, sanitized contacts, and interactive controls', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const runtime = setupRuntimeErrorCollector(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/resume/', { waitUntil: 'networkidle' });

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page.locator('.resume-hero-role')).toHaveText(
    'AI 应用全栈工程师 · Go / Rust / TypeScript · React / Electron / Gin',
  );
  await expect(page.locator('article.resume-article h2')).toHaveText(
    resumeData.headings
      .filter((heading) => heading.depth === 2)
      .map((heading) => heading.text),
  );

  await expect(page.locator('#exp-doc2x')).toBeInViewport();
  await expect(
    page.getByRole('link', { name: '查看基准测试' }),
  ).toHaveAttribute('href', /fast-md5-web.*\.png$/);

  const bodyText = await page.locator('.resume-shell').innerText();
  expect(findResumePrivacyViolations(bodyText)).toEqual([]);
  const jobs = page.locator('.resume-job-info');
  await expect(jobs).toContainText(
    resumeData.experiences.map(({ role }) => role),
  );
  const doc2xJob = page.locator('.resume-timeline-item').filter({
    has: page.locator('#exp-doc2x'),
  });
  await expect(doc2xJob).toContainText('Doc2X / NoEdgeAI');
  await expect(doc2xJob).not.toContainText(/\b(Go|Rust|RAG|Electron|React)\b/);
  const doc2xWeb = page.locator('.resume-project-card').filter({
    has: page.locator('#project-doc2x-web'),
  });
  await expect(doc2xWeb.locator('.resume-callout')).toContainText('React');
  await expect(
    page.locator('#project-agent-harness, a[href="#project-agent-harness"]'),
  ).toHaveCount(0);
  const bot = page.locator('.resume-card').filter({
    has: page.locator('#project-raidenshinboot'),
  });
  await expect(bot).toContainText('Agent Harness');
  await expect(bot.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/XueHua-s/RaidenShinBoot',
  );
  expect(bodyText).not.toContain('Server-Status-Panel');
  expect(bodyText).not.toContain('前端开发工程师');
  expect(bodyText).toContain(resumeData.profile.contact.email);
  expect(bodyText).toContain(resumeData.profile.contact.githubHandle);

  // Copy email primary path
  const copyButton = page.getByRole('button', { name: '复制邮箱地址' });
  await copyButton.click();
  await expect(
    page.getByRole('button', { name: '邮箱已复制到剪贴板' }),
  ).toBeVisible();
  await expect(
    page.locator('.resume-hero-actions [aria-live="polite"]'),
  ).toHaveText('邮箱地址已复制到剪贴板');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    resumeData.profile.contact.email,
  );

  // Print action invokes window.print()
  await page.evaluate(() => {
    (window as Window & { __resumePrintCount?: number }).__resumePrintCount = 0;
    window.print = () => {
      const win = window as Window & { __resumePrintCount?: number };
      win.__resumePrintCount = (win.__resumePrintCount ?? 0) + 1;
    };
  });
  await page.getByRole('button', { name: '打印或导出 PDF 简历' }).click();
  expect(
    await page.evaluate(
      () =>
        (window as Window & { __resumePrintCount?: number })
          .__resumePrintCount ?? 0,
    ),
  ).toBe(1);

  // Desktop TOC uses resume aria-label and expands matching H3 titles
  const tocNav = page.getByRole('navigation', { name: '简历目录导航' });
  await expect(tocNav).toBeVisible();
  await tocNav.getByRole('link', { name: '核心商业项目' }).click();
  await expect(
    tocNav.getByRole('link', {
      name: resumeData.featuredProjects[0].title,
    }),
  ).toBeVisible();

  expect((await measureRootOverflow(page)).overflow).toBe(0);

  runtime.assertClean();
});

test('resume copy-email surfaces failure feedback when clipboard access fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error('denied')),
      },
    });
    document.execCommand = () => false;
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/resume/', { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: '复制邮箱地址' }).click();
  await expect(
    page.getByRole('button', { name: '邮箱复制失败，请手动复制' }),
  ).toBeVisible();
  await expect(
    page.locator('.resume-hero-actions [aria-live="polite"]'),
  ).toHaveText('邮箱复制失败，请手动复制或点击邮件链接');
});

test('resume print styles normalize dark mode and mobile jump pills stay wrapped in bounds', async ({
  page,
}) => {
  const runtime = setupRuntimeErrorCollector(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/resume/', { waitUntil: 'networkidle' });

  const jumpBar = page.getByRole('navigation', { name: '简历章节快速跳转' });
  await expect(jumpBar).toBeVisible();
  const jumpLinks = jumpBar.locator('a');
  await expect(jumpLinks).toHaveCount(6);

  const allWithinViewport = await page.evaluate(() => {
    const bar = document.querySelector('.resume-jump-bar');
    const rootRight = document.documentElement.getBoundingClientRect().right;
    return Array.from(bar?.querySelectorAll('a') ?? []).every(
      (link) => link.getBoundingClientRect().right <= rootRight + 1,
    );
  });
  expect((await measureRootOverflow(page)).overflow).toBe(0);
  expect(allWithinViewport).toBe(true);

  await expect(page.locator('#experience')).toBeInViewport();
  await expect(page.locator('#floating-nav')).toBeHidden();
  const returnLink = page.getByRole('link', { name: '返回简历开头' });
  await returnLink.click();
  await expect(page.locator('#resume-profile')).toBeInViewport();

  // Dark mode + print media normalization
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await page.emulateMedia({ media: 'print' });

  const printStyles = await page.evaluate(() => {
    const panel = document.querySelector('.resume-panel');
    const name = document.querySelector('.resume-hero-name');
    const header = document.querySelector('#site-header');
    const cover = document.querySelector('.blog-cover');
    const sider = document.querySelector('.page-home-sider');
    const printBtn = document.querySelector('.resume-print-btn');
    const copyBtn = document.querySelector('.resume-copy-btn');
    const section = document.querySelector('.resume-section');

    return {
      bodyBg: getComputedStyle(document.body).backgroundColor,
      panelBg: panel ? getComputedStyle(panel).backgroundColor : null,
      panelDisplay: panel ? getComputedStyle(panel).display : null,
      sectionDisplay: section ? getComputedStyle(section).display : null,
      nameColor: name ? getComputedStyle(name).color : null,
      headerDisplay: header ? getComputedStyle(header).display : null,
      coverDisplay: cover ? getComputedStyle(cover).display : null,
      siderDisplay: sider ? getComputedStyle(sider).display : null,
      printBtnDisplay: printBtn ? getComputedStyle(printBtn).display : null,
      copyBtnDisplay: copyBtn ? getComputedStyle(copyBtn).display : null,
    };
  });

  expect(printStyles).toEqual({
    bodyBg: 'rgb(255, 255, 255)',
    panelBg: 'rgb(255, 255, 255)',
    panelDisplay: 'block',
    sectionDisplay: 'block',
    nameColor: 'rgb(17, 24, 39)',
    headerDisplay: 'none',
    coverDisplay: 'none',
    siderDisplay: 'none',
    printBtnDisplay: 'none',
    copyBtnDisplay: 'none',
  });

  runtime.assertClean();
});

test('company, section and project icons render on mobile and in print without external images', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return route.request().resourceType() === 'image' &&
      url.origin !== new URL(page.url()).origin
      ? route.abort()
      : route.continue();
  });
  await page.goto('/resume/', { waitUntil: 'networkidle' });
  await expect(page.locator('.resume-jump-pill .resume-mark')).toHaveCount(6);
  for (const { id, company } of resumeData.experiences) {
    await expect(page.locator('#' + id)).toContainText(company);
  }

  const labels = page.locator(
    '.resume-article :is(h2, h3, .resume-label, .resume-icon-chip)',
  );
  await expect(labels).toHaveCount(
    resumeData.headings.length +
      resumeData.skills.length +
      resumeData.enterprisePortfolio.cases.length +
      resumeData.upstreamContributions.length +
      resumeData.education.length,
  );
  for (const media of ['screen', 'print'] as const) {
    await page.emulateMedia({ media });
    const broken = await labels.evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          const icon = node.querySelector('.resume-mark');
          if (
            !icon ||
            icon.getAttribute('aria-hidden') !== 'true' ||
            icon.getBoundingClientRect().width < 10
          )
            return true;
          if (icon instanceof HTMLImageElement)
            return !icon.complete || icon.naturalWidth === 0;
          return !(icon instanceof SVGSVGElement) || icon.getBBox().width === 0;
        })
        .map((node) => node.textContent?.trim()),
    );
    expect(broken).toEqual([]);
  }

  await page.emulateMedia({ media: 'screen' });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 740 });
    const wrapped = await page
      .locator(
        '.resume-index-badge, .resume-job-brand, .resume-job-name h3, .resume-hero-role > span',
      )
      .evaluateAll((nodes) =>
        nodes.some(
          (node) =>
            node.getBoundingClientRect().height >
            parseFloat(getComputedStyle(node).lineHeight) + 1,
        ),
      );
    expect(wrapped).toBe(false);
    const roles = page.locator('.resume-job-role').first();
    await expect(roles).toHaveText(resumeData.experiences[0].role);
    const roleLines = await roles.evaluate((node) =>
      Math.round(
        node.clientHeight / parseFloat(getComputedStyle(node).lineHeight),
      ),
    );
    expect(roleLines).toBe(2);
    const { overflow, rootWidth } = await measureRootOverflow(page);
    expect(overflow).toBe(0);
    expect(rootWidth).toBeLessThanOrEqual(width);
  }
});
