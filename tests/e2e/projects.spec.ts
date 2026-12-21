import { expect, test, type Locator, type Page } from '@playwright/test';
import { setupRuntimeErrorCollector } from './helpers/runtime-errors';

// FIXED: Headless Chromium on macOS/CI disables WebGL2 unless ANGLE SwiftShader
// is opted in. Keep it scoped to this spec so the real 3D diorama lifecycle is
// exercised without altering other suites.
test.use({
  colorScheme: 'light',
  launchOptions: {
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  },
});

async function fixtureMusicPlayer(page: Page) {
  await page.route(
    (url) =>
      url.hostname === 'music.163.com' && url.pathname === '/outchain/player',
    async (route) => {
      const request = route.request();
      if (
        request.resourceType() === 'document' &&
        request.frame().parentFrame() !== null
      ) {
        await route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><html><body data-projects-music-fixture></body></html>',
        });
      } else {
        await route.fallback();
      }
    },
  );
}

async function waitForHeaderHydrated(page: Page) {
  await expect
    .poll(() =>
      page
        .locator('#site-header')
        .evaluate(
          (element) => !element.closest('astro-island')?.hasAttribute('ssr'),
        ),
    )
    .toBe(true);
}

async function waitForClientSwap(page: Page, action: () => Promise<void>) {
  await page.evaluate(() => {
    delete document.documentElement.dataset.projectsClientSwapped;
    document.addEventListener(
      'astro:after-swap',
      () => {
        document.documentElement.dataset.projectsClientSwapped = 'true';
      },
      { once: true },
    );
  });
  await action();
  await expect(page.locator('html')).toHaveAttribute(
    'data-projects-client-swapped',
    'true',
  );
}

async function waitForAnimationFrames(page: Page, count = 4) {
  await page.evaluate(
    (frames) =>
      new Promise<void>((resolve) => {
        let remaining = frames;
        const tick = () => {
          remaining -= 1;
          if (remaining <= 0) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    count,
  );
}

async function expectForegroundInk(locator: Locator) {
  const colors = await locator.evaluate((element) => {
    const probe = document.createElement('span');
    probe.style.color = 'hsl(var(--foreground))';
    element.appendChild(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    return {
      actual: getComputedStyle(element).color,
      expected,
    };
  });
  expect(colors.actual).toBe(colors.expected);
}

test.beforeEach(async ({ page }) => {
  await fixtureMusicPlayer(page);
});

test.describe('Projects 3D showcase (/blog/projects)', () => {
  test('navigates from /blog via 项目 tab with solid header at scrollY=0 and zero runtime errors', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);
    await expect(page.locator('#site-header')).not.toHaveClass(
      /with-background/,
    );

    const projectsNavLink = page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '项目' });
    await expect(projectsNavLink).toBeVisible();

    await waitForClientSwap(page, () => projectsNavLink.click());
    await expect(page).toHaveURL(/\/blog\/projects\/?$/);
    await waitForHeaderHydrated(page);

    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const header = page.locator('#site-header');
    await expect(header).toHaveClass(/with-background/);
    await expect(header).toHaveAttribute('data-solid-header', 'true');
    await expect(page.locator('.site-header-bg')).toHaveCSS('opacity', '1');
    await expect(
      page.locator('#site-header [data-header-route="/blog/projects"]'),
    ).toHaveAttribute('aria-current', 'page');
    await expectForegroundInk(page.locator('#search-trigger'));

    await expect(
      page.getByRole('heading', { name: '开源工坊 · 3D 项目展台', level: 1 }),
    ).toBeVisible();
    await expect(
      page.locator('section[aria-label="交互式 3D 项目晶体展台"] canvas'),
    ).toBeVisible({ timeout: 20000 });
    const hintPill = page.getByText('拖拽旋转 · 滚轮缩放 · 点击展品查看详情');
    const stageDock = page.getByRole('navigation', {
      name: '展台项目快速跳转',
    });
    await expect(hintPill).toBeVisible();
    await expect(stageDock).toBeVisible();
    const [hintBox, dockBox] = await Promise.all([
      hintPill.boundingBox(),
      stageDock.boundingBox(),
    ]);
    expect(hintBox).not.toBeNull();
    expect(dockBox).not.toBeNull();
    expect(hintBox!.y + hintBox!.height).toBeLessThan(dockBox!.y);
    await expect(
      page.getByRole('heading', { name: '精选开源展品', level: 2 }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: '开源社区贡献', level: 2 }),
    ).toBeVisible();

    await waitForAnimationFrames(page, 6);
    runtime.assertClean();
  });

  test('survives ClientRouter round-trip /blog -> /blog/projects -> /blog -> /blog/projects cleanly', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);
    await expect(page.locator('#site-header')).not.toHaveClass(
      /with-background/,
    );

    const mainNav = page.getByRole('navigation', { name: '主导航' });

    // Trip 1: /blog -> /blog/projects
    await waitForClientSwap(page, () =>
      mainNav.getByRole('link', { name: '项目' }).click(),
    );
    await expect(page).toHaveURL(/\/blog\/projects\/?$/);
    await waitForHeaderHydrated(page);
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await expect(
      page.locator('section[aria-label="交互式 3D 项目晶体展台"] canvas'),
    ).toBeVisible({ timeout: 20000 });
    await waitForAnimationFrames(page, 6);

    // Trip 2: /blog/projects -> /blog
    await waitForClientSwap(page, () =>
      mainNav.getByRole('link', { name: '首页' }).click(),
    );
    await expect(page).toHaveURL(/\/blog\/?$/);
    await waitForHeaderHydrated(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('#site-header')).not.toHaveClass(
      /with-background/,
    );
    await expect(page.locator('#site-header')).not.toHaveAttribute(
      'data-solid-header',
      'true',
    );
    await expect(
      page.locator('a[aria-label="post-link"]').first(),
    ).toBeVisible();

    // Trip 3: /blog -> /blog/projects remount
    await waitForClientSwap(page, () =>
      mainNav.getByRole('link', { name: '项目' }).click(),
    );
    await expect(page).toHaveURL(/\/blog\/projects\/?$/);
    await waitForHeaderHydrated(page);
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await expect(
      page.getByRole('heading', { name: '开源工坊 · 3D 项目展台', level: 1 }),
    ).toBeVisible();
    const canvas = page.locator(
      'section[aria-label="交互式 3D 项目晶体展台"] canvas',
    );
    await expect(canvas).toBeVisible({ timeout: 20000 });
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox?.width ?? 0).toBeGreaterThan(200);
    expect(canvasBox?.height ?? 0).toBeGreaterThan(200);

    await waitForAnimationFrames(page, 6);
    runtime.assertClean();
  });

  test('/projects redirects cleanly to /blog/projects', async ({ page }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/projects', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/blog\/projects\/?$/);
    await waitForHeaderHydrated(page);
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await expect(
      page.getByRole('heading', { name: '开源工坊 · 3D 项目展台', level: 1 }),
    ).toBeVisible();

    runtime.assertClean();
  });

  test('filters by domain and opens/closes ProjectInspector with summary, language bar, and links', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const filterGroup = page.getByRole('group', { name: '按技术领域筛选项目' });
    const wasmFilter = filterGroup.getByRole('button', { name: /WASM 性能/ });
    const aiFilter = filterGroup.getByRole('button', { name: /AI 与 Agent/ });
    const allFilter = filterGroup.getByRole('button', { name: /全部/ });

    // Filter to WASM 性能 (fast-md5-web, svg2lottie)
    await wasmFilter.click();
    await expect(wasmFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 2 项 · WASM 性能')).toBeVisible();
    await expect(
      page.getByRole('button', { name: '查看 svg2lottie 项目详情' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '查看 DroidXRay 项目详情' }),
    ).toHaveCount(0);

    // Open svg2lottie inspector and inspect z-30, focus, summary, language bar, GitHub, Demo, Blog Post links
    const svgOpener = page.getByRole('button', {
      name: '查看 svg2lottie 项目详情',
    });
    await svgOpener.click();
    const svgInspector = page.getByRole('dialog', {
      name: 'svg2lottie 项目详情',
    });
    await expect(svgInspector).toBeVisible();
    await expect(svgInspector).toHaveCSS('z-index', '30');
    await expect(
      svgInspector.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();
    await expect(svgInspector).toContainText('Rust + WASM');
    await expect(
      svgInspector.locator('[aria-label="项目语言比例"]'),
    ).toBeVisible();
    await expect(
      svgInspector.getByRole('link', { name: 'GitHub 仓库' }),
    ).toHaveAttribute('href', 'https://github.com/XueHua-s/svg2lottie');
    await expect(
      svgInspector.getByRole('link', { name: '在线 Demo' }),
    ).toHaveAttribute('href', 'https://svg2lottie.pages.dev/');
    await expect(
      svgInspector.getByRole('link', { name: '阅读项目文章' }),
    ).toHaveAttribute('href', '/blog/post/50');

    // Escape closes inspector and restores opener focus
    await page.keyboard.press('Escape');
    await expect(svgInspector).toHaveCount(0);
    await expect(svgOpener).toBeFocused();

    // Filter to AI 与 Agent and inspect DroidXRay
    await aiFilter.click();
    await expect(aiFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 3 项 · AI 与 Agent')).toBeVisible();
    await expect(
      page.getByRole('button', { name: '查看 svg2lottie 项目详情' }),
    ).toHaveCount(0);

    await page.getByRole('button', { name: '查看 DroidXRay 项目详情' }).click();
    const droidInspector = page.getByRole('dialog', {
      name: 'DroidXRay 项目详情',
    });
    await expect(droidInspector).toBeVisible();
    await expect(droidInspector).toHaveCSS('z-index', '30');
    await expect(droidInspector).toContainText('Android 进程内调试微内核');
    await expect(
      droidInspector.locator('[aria-label="项目语言比例"]'),
    ).toBeVisible();
    await expect(
      droidInspector.getByRole('link', { name: 'GitHub 仓库' }),
    ).toHaveAttribute('href', 'https://github.com/XueHua-s/DroidXRay');
    await expect(
      droidInspector.getByRole('link', { name: '阅读项目文章' }),
    ).toHaveAttribute('href', '/blog/post/52');

    await page.keyboard.press('Escape');
    await expect(droidInspector).toHaveCount(0);

    // Reset filter to 全部
    await allFilter.click();
    await expect(allFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 10 项')).toBeVisible();

    runtime.assertClean();
  });

  test('toggles smoothly between 3D stage and 2D 轻量视图 hiding WebGL canvas in Lite mode', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    const canvas = stage.locator('canvas');
    await expect(stage).toBeVisible();
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await waitForAnimationFrames(page, 6);

    // Switch to 2D Lite mode
    const toLiteButton = page.getByRole('button', {
      name: '切换为 2D 轻量视图',
    });
    await expect(toLiteButton).toContainText('2D 轻量视图');
    await expect(toLiteButton).toHaveAttribute('aria-pressed', 'false');
    await toLiteButton.click();

    await expect(stage).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
    const to3dButton = page.getByRole('button', { name: '切换为 3D 展台视图' });
    await expect(to3dButton).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('button', { name: '查看 fast-md5-web 项目详情' }),
    ).toBeVisible();

    // Switch back to 3D mode
    await to3dButton.click();
    await expect(stage).toBeVisible();
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await waitForAnimationFrames(page, 6);

    runtime.assertClean();
  });

  test('ThemeToggle switches between Light and Dark mode cleanly with zero console errors', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);
    await expect(
      page.locator('section[aria-label="交互式 3D 项目晶体展台"] canvas'),
    ).toBeVisible({ timeout: 20000 });
    await waitForAnimationFrames(page, 6);

    const root = page.locator('html');
    const toggle = page.getByRole('button', { name: 'toggle theme' });
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(root).not.toHaveClass(/\bdark\b/);

    // Light -> Dark
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(root).toHaveClass(/\bdark\b/);
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await waitForAnimationFrames(page, 8);

    // Dark -> Light
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(root).not.toHaveClass(/\bdark\b/);
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await waitForAnimationFrames(page, 8);

    runtime.assertClean();
  });

  test('prefers-reduced-motion: reduce defaults gracefully to 2D Lite mode without crashing', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    await expect(
      page.locator('section[aria-label="交互式 3D 项目晶体展台"]'),
    ).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.getByText('已遵循减弱动态偏好')).toBeVisible();
    await expect(
      page.getByRole('button', { name: '切换为 3D 展台视图' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('button', { name: '查看 fast-md5-web 项目详情' }),
    ).toBeVisible();

    // Inspector still works cleanly in reduced-motion Lite mode
    await page
      .getByRole('button', { name: '查看 fast-md5-web 项目详情' })
      .click();
    const inspector = page.getByRole('dialog', {
      name: 'fast-md5-web 项目详情',
    });
    await expect(inspector).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(inspector).toHaveCount(0);

    runtime.assertClean();
  });

  test('mobile viewport (390x844): readable header, bounded 3D stage height, scrollable footer, bottom-sheet inspector', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const header = page.locator('#site-header');
    await expect(header).toHaveClass(/with-background/);
    await expect(page.locator('.site-header-bg')).toHaveCSS('opacity', '1');
    await expectForegroundInk(page.locator('#search-trigger'));

    // StageHudHeader stays clear below the 72px mobile header
    const [headerBox, hudBox] = await Promise.all([
      header.boundingBox(),
      page.locator('.projects-page-shell header').first().boundingBox(),
    ]);
    expect(headerBox).not.toBeNull();
    expect(hudBox).not.toBeNull();
    expect(hudBox!.y).toBeGreaterThanOrEqual(72);
    expect(hudBox!.y).toBeGreaterThanOrEqual(
      headerBox!.y + headerBox!.height - 1,
    );

    // 3D stage height bounded <= 480px so vertical scroll easily reaches catalog & footer
    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    await expect(stage).toBeVisible();
    await expect(stage.locator('canvas')).toBeVisible({ timeout: 20000 });
    const stageBox = await stage.boundingBox();
    expect(stageBox).not.toBeNull();
    expect(stageBox!.height).toBeGreaterThan(240);
    expect(stageBox!.height).toBeLessThanOrEqual(480);

    // Featured Bento and Upstream grids collapse to single full-width column on 390px mobile
    const mobileGridColumns = await page
      .locator('.projects-grid-bento, .projects-grid-three')
      .evaluateAll((elements) =>
        elements.map(
          (el) =>
            getComputedStyle(el)
              .gridTemplateColumns.trim()
              .split(/\s+/)
              .filter(Boolean).length,
        ),
      );
    expect(mobileGridColumns.length).toBeGreaterThanOrEqual(2);
    for (const columnCount of mobileGridColumns) {
      expect(columnCount).toBe(1);
    }
    const firstCardBox = await page
      .locator('.projects-bento-card')
      .first()
      .boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(firstCardBox!.width).toBeGreaterThan(300);

    // Vertical page scroll reaches footer
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    const footerScrollY = await page.evaluate(() => window.scrollY);
    expect(footerScrollY).toBeGreaterThan(400);

    // Open mobile bottom-sheet inspector from a project card
    const cardButton = page.getByRole('button', {
      name: '查看 svg2lottie 项目详情',
    });
    await cardButton.scrollIntoViewIfNeeded();
    await cardButton.click();

    const inspector = page.getByRole('dialog', {
      name: 'svg2lottie 项目详情',
    });
    const floatingNav = page.locator('#floating-nav');
    await expect(inspector).toBeVisible();
    await expect(inspector).toHaveAttribute('aria-modal', 'true');
    await expect(
      inspector.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();
    await expect(
      page.getByRole('button', { name: '关闭项目详情遮罩' }),
    ).toBeVisible();
    await expect(floatingNav).toHaveCSS('opacity', '0');
    await expect(floatingNav).toHaveAttribute('inert', '');

    const sheetBox = await inspector.boundingBox();
    expect(sheetBox).not.toBeNull();
    // Bottom-sheet spans mobile width and anchors to bottom edge
    expect(sheetBox!.width).toBeGreaterThan(340);
    expect(sheetBox!.y + sheetBox!.height).toBeGreaterThan(800);

    // Close bottom sheet and verify floating nav, focus, and body scroll recover
    await inspector.getByRole('button', { name: '关闭项目详情' }).click();
    await expect(inspector).toHaveCount(0);
    await expect(cardButton).toBeFocused();
    await expect(floatingNav).toHaveCSS('opacity', '1');
    await expect(floatingNav).not.toHaveAttribute('inert');

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.evaluate(() =>
      window.scrollTo({ top: 600, behavior: 'instant' }),
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(400);

    runtime.assertClean();
  });
});
