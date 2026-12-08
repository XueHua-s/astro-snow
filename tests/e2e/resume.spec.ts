import { expect, test } from '@playwright/test';
import { resumeData } from '../../src/config/resume';
import { findResumePrivacyViolations } from '../../src/lib/resume-privacy';
import { setupRuntimeErrorCollector } from './helpers/runtime-errors';

test('resume page exposes V5.0 sections, sanitized contacts, and interactive controls', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const runtime = setupRuntimeErrorCollector(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/resume/', { waitUntil: 'networkidle' });

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page.locator('article.resume-article h2').first()).toBeVisible();

  const bodyText = await page.locator('.resume-shell').innerText();
  expect(findResumePrivacyViolations(bodyText)).toEqual([]);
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

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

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

  const mobileLayout = await page.evaluate(() => {
    const bar = document.querySelector('.resume-jump-bar');
    const links = Array.from(bar?.querySelectorAll('a') ?? []);
    return {
      overflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
      allWithinViewport: links.every(
        (link) => link.getBoundingClientRect().right <= window.innerWidth + 1,
      ),
    };
  });
  expect(mobileLayout.overflow).toBe(0);
  expect(mobileLayout.allWithinViewport).toBe(true);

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
