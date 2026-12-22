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

const EXPECTED_GLB_FILES = [
  'shrine-grounds.glb',
  'shrine-architecture.glb',
  'shrine-sakura-grove.glb',
  'stage-pedestal.glb',
  'icon-fast-md5-web.glb',
  'icon-svg2lottie.glb',
  'icon-droidxray.glb',
  'icon-dsh-bybit-ai-quant.glb',
  'icon-astro-snow.glb',
  'icon-pixelos-mi6-sagit.glb',
  'icon-cherry-studio.glb',
  'icon-naive-ui.glb',
  'icon-office-open-xml-viewer.glb',
] as const;

const OWNED_DOCK_LABELS = [
  'fast-md5-web',
  'svg2lottie',
  'DroidXRay',
  'bybit-quant',
  'astro-snow',
  'PixelOS 17',
] as const;

const UPSTREAM_DOCK_LABELS = [
  'Cherry Studio',
  'Naive UI',
  'OOXML Viewer',
] as const;

const PERSONAL_CARD_ICONS: ReadonlyArray<{
  displayName: string;
  iconSrc: string;
}> = [
  { displayName: 'DroidXRay', iconSrc: '/img/projects/icons/droidxray.svg' },
  {
    displayName: 'dsh-bybit-ai-quant',
    iconSrc: '/img/projects/icons/dsh-bybit-ai-quant.svg',
  },
  { displayName: 'svg2lottie', iconSrc: '/img/projects/icons/svg2lottie.svg' },
  { displayName: 'astro-snow', iconSrc: '/img/projects/icons/astro-snow.webp' },
  {
    displayName: 'PixelOS-17-Xiaomi-Mi6-sagit',
    iconSrc: '/img/projects/icons/pixelos-mi6-sagit.svg',
  },
  {
    displayName: 'fast-md5-web',
    iconSrc: '/img/projects/icons/fast-md5-web.svg',
  },
];

const GITHUB_OWNED_STUB = [
  { full_name: 'XueHua-s/fast-md5-web', stargazers_count: 98, forks_count: 6 },
  { full_name: 'XueHua-s/svg2lottie', stargazers_count: 4, forks_count: 1 },
  { full_name: 'XueHua-s/DroidXRay', stargazers_count: 3, forks_count: 0 },
  {
    full_name: 'XueHua-s/dsh-bybit-ai-quant',
    stargazers_count: 1,
    forks_count: 0,
  },
  { full_name: 'XueHua-s/astro-snow', stargazers_count: 5, forks_count: 1 },
  {
    full_name: 'XueHua-s/PixelOS-17-Xiaomi-Mi6-sagit',
    stargazers_count: 3,
    forks_count: 0,
  },
  {
    full_name: 'XueHua-s/RaidenShinBoot',
    stargazers_count: 2,
    forks_count: 0,
  },
  {
    full_name: 'XueHua-s/sfacgSaveForMarkdown',
    stargazers_count: 20,
    forks_count: 2,
  },
  {
    full_name: 'XueHua-s/sfCollectionHistory',
    stargazers_count: 12,
    forks_count: 1,
  },
  {
    full_name: 'XueHua-s/Server-Status-Panel',
    stargazers_count: 0,
    forks_count: 0,
  },
] as const;

const GITHUB_UPSTREAM_STUB: Readonly<
  Record<
    string,
    { full_name: string; stargazers_count: number; forks_count: number }
  >
> = {
  'cherryhq/cherry-studio': {
    full_name: 'CherryHQ/cherry-studio',
    stargazers_count: 54696,
    forks_count: 5300,
  },
  'tusen-ai/naive-ui': {
    full_name: 'tusen-ai/naive-ui',
    stargazers_count: 18650,
    forks_count: 2100,
  },
  'yukiyokotani/office-open-xml-viewer': {
    full_name: 'yukiyokotani/office-open-xml-viewer',
    stargazers_count: 922,
    forks_count: 112,
  },
};

interface GlbResponseTracker {
  loaded: Set<string>;
  failed: string[];
  requested: Set<string>;
}

function attachGlbResponseTracker(page: Page): GlbResponseTracker {
  const tracker: GlbResponseTracker = {
    loaded: new Set<string>(),
    failed: [],
    requested: new Set<string>(),
  };
  page.on('response', (response) => {
    const url = response.url();
    const match = url.match(/\/models\/projects\/([^/?#]+\.glb)(?:$|[?#])/);
    if (!match) return;
    const filename = match[1];
    tracker.requested.add(filename);
    if (response.status() === 200 || response.status() === 304) {
      tracker.loaded.add(filename);
    } else {
      tracker.failed.push(`${filename}:${response.status()}`);
    }
  });
  return tracker;
}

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

async function fixtureGitHubApi(page: Page) {
  await page.route('https://api.github.com/**', async (route) => {
    const parsed = new URL(route.request().url());
    const pathname = parsed.pathname.toLowerCase();

    if (pathname.startsWith('/users/') && pathname.endsWith('/repos')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(GITHUB_OWNED_STUB),
      });
      return;
    }

    if (pathname.startsWith('/repos/')) {
      const repoKey = pathname.slice('/repos/'.length).replace(/\/+$/, '');
      const match = GITHUB_UPSTREAM_STUB[repoKey];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          match ?? {
            full_name: repoKey,
            stargazers_count: 0,
            forks_count: 0,
          },
        ),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '{}',
    });
  });
}

async function waitForHeaderHydrated(page: Page) {
  await expect
    .poll(
      () =>
        page
          .locator('#site-header')
          .evaluate(
            (element) => !element.closest('astro-island')?.hasAttribute('ssr'),
          ),
      { timeout: 30000 },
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
    { timeout: 15000 },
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

async function waitForAllGlbModelsLoaded(
  page: Page,
  tracker: GlbResponseTracker,
) {
  const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
  await expect(stage.locator('canvas')).toBeVisible({ timeout: 25000 });
  await expect
    .poll(() => tracker.loaded.size, {
      timeout: 25000,
      message: 'Waiting for all 13 /models/projects/*.glb assets to return 200',
    })
    .toBe(EXPECTED_GLB_FILES.length);

  expect(tracker.failed).toEqual([]);
  for (const obsolete of [
    'stage-arch-pillar.glb',
    'stage-centerpiece.glb',
    'world-island.glb',
    'world-flora.glb',
  ]) {
    expect(tracker.requested.has(obsolete), `obsolete GLB ${obsolete}`).toBe(
      false,
    );
  }
  for (const filename of EXPECTED_GLB_FILES) {
    expect(tracker.loaded.has(filename), `missing GLB ${filename}`).toBe(true);
  }

  await expect(stage.locator('.projects-model-progress')).toHaveAttribute(
    'data-complete',
    'true',
    { timeout: 25000 },
  );
  await waitForAnimationFrames(page, 6);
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
  await fixtureGitHubApi(page);
});

test.describe('Projects 3D showcase (/blog/projects)', () => {
  test('loads all 13 GLB models cleanly, shows 9 curated exhibits in StageDock, and filters 3D scope', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    const glbTracker = attachGlbResponseTracker(page);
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
    await expect(page.getByText('9 件 3D 展品')).toBeVisible();
    await expect(page.locator('[data-stars-source]')).toHaveAttribute(
      'data-stars-source',
      /^(live|cache)$/,
    );

    await waitForAllGlbModelsLoaded(page, glbTracker);

    // Verify generous spacing between StageHudHeader and 3D stage frame (>= 24px desktop)
    const stageFrame = page.locator('.projects-stage-frame');
    const [hudRect, stageRect] = await Promise.all([
      page.locator('.projects-hud-header').boundingBox(),
      stageFrame.boundingBox(),
    ]);
    expect(hudRect).not.toBeNull();
    expect(stageRect).not.toBeNull();
    expect(
      stageRect!.y - (hudRect!.y + hudRect!.height),
    ).toBeGreaterThanOrEqual(24);

    // Verify prominent top-left camera controls (labeled 重置视角 + larger 放大/缩小 buttons)
    const cameraGroup = page.getByRole('group', { name: '3D 视角控制' });
    const resetBtn = cameraGroup.getByRole('button', { name: /重置视角/ });
    const zoomInBtn = cameraGroup.getByRole('button', { name: '放大视角' });
    const zoomOutBtn = cameraGroup.getByRole('button', { name: '缩小视角' });
    await expect(resetBtn).toBeVisible();
    await expect(resetBtn).toContainText('重置视角');
    await expect(zoomInBtn).toBeVisible();
    await expect(zoomOutBtn).toBeVisible();
    const [resetBox, zoomInBox, zoomOutBox] = await Promise.all([
      resetBtn.boundingBox(),
      zoomInBtn.boundingBox(),
      zoomOutBtn.boundingBox(),
    ]);
    expect(resetBox!.width).toBeGreaterThanOrEqual(72);
    expect(resetBox!.height).toBeGreaterThanOrEqual(30);
    expect(zoomInBox!.width).toBeGreaterThanOrEqual(30);
    expect(zoomInBox!.height).toBeGreaterThanOrEqual(30);
    expect(zoomOutBox!.width).toBeGreaterThanOrEqual(30);
    expect(zoomOutBox!.height).toBeGreaterThanOrEqual(30);

    const hintPill = page.getByText('拖拽旋转 · ⌘/Ctrl 滚轮缩放 · 点击展品');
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

    // Exercise top-left camera controls & #site-header scroll auto-collapse/reveal
    await zoomInBtn.click();
    await zoomOutBtn.click();
    await resetBtn.click();

    await page.evaluate(() =>
      window.scrollTo({ top: 480, behavior: 'instant' }),
    );
    await expect
      .poll(() =>
        header.evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(-20);
    await page.evaluate(() =>
      window.scrollTo({ top: 180, behavior: 'instant' }),
    );
    await expect
      .poll(() =>
        header.evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBe(0);
    await expect(header).toHaveClass(/with-background/);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    // Verify all 9 curated exhibits appear in StageDock (6 owned + separator + 3 upstream)
    const dockItems = stageDock.locator('button.projects-dock-item');
    await expect(dockItems).toHaveCount(9);
    await expect(stageDock.getByRole('separator')).toHaveCount(1);
    for (const label of [...OWNED_DOCK_LABELS, ...UPSTREAM_DOCK_LABELS]) {
      await expect(
        stageDock.getByRole('button', { name: label, exact: true }),
      ).toBeAttached();
    }

    // Verify 3D scope filter (全部 9 / 原创 6 / 贡献 3)
    const scopeGroup = page.getByRole('group', { name: '3D 展品来源筛选' });
    const allScopeBtn = scopeGroup.getByRole('button', { name: /全部\s*9/ });
    const ownedScopeBtn = scopeGroup.getByRole('button', { name: /原创\s*6/ });
    const upstreamScopeBtn = scopeGroup.getByRole('button', {
      name: /贡献\s*3/,
    });

    await expect(allScopeBtn).toHaveAttribute('aria-pressed', 'true');
    await ownedScopeBtn.click();
    await expect(ownedScopeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(dockItems).toHaveCount(6);
    await expect(stageDock.getByRole('separator')).toHaveCount(0);
    await expect(
      stageDock.getByRole('button', { name: 'Cherry Studio', exact: true }),
    ).toHaveCount(0);

    await upstreamScopeBtn.click();
    await expect(upstreamScopeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(dockItems).toHaveCount(3);
    await expect(stageDock.getByRole('separator')).toHaveCount(0);
    for (const label of UPSTREAM_DOCK_LABELS) {
      await expect(
        stageDock.getByRole('button', { name: label, exact: true }),
      ).toBeVisible();
    }

    await allScopeBtn.click();
    await expect(allScopeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(dockItems).toHaveCount(9);
    await expect(stageDock.getByRole('separator')).toHaveCount(1);

    runtime.assertClean();
  });

  test('P0-1 In-Stage Spatial Inspector stays contained inside stage, shows upstream PR badges, and supports keyboard stepping', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    const glbTracker = attachGlbResponseTracker(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);
    await waitForAllGlbModelsLoaded(page, glbTracker);

    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    const hudHeader = page.locator('.projects-hud-header');
    const stageDock = page.getByRole('navigation', {
      name: '展台项目快速跳转',
    });
    const floatingNav = page.locator('#floating-nav');

    // Open svg2lottie via StageDock -> Context A In-Stage Inspector
    const svgDockButton = stageDock.getByRole('button', {
      name: 'svg2lottie',
      exact: true,
    });
    await svgDockButton.click();

    const inStageInspector = stage.locator('.projects-stage-inspector');
    await expect(inStageInspector).toBeVisible();
    await expect(inStageInspector).toHaveAttribute(
      'data-inspector-mode',
      'in-stage',
    );
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'svg2lottie 项目详情',
    );
    await expect(inStageInspector).not.toHaveAttribute('aria-modal', 'true');
    await expect(
      inStageInspector.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();
    await expect(inStageInspector).toContainText('2/9');

    // Strict geometric containment inside .projects-stage-frame & above StageDock & below StageHudHeader
    const [stageBox, inspectorBox, dockBox, hudBox] = await Promise.all([
      stage.boundingBox(),
      inStageInspector.boundingBox(),
      stageDock.boundingBox(),
      hudHeader.boundingBox(),
    ]);
    expect(stageBox).not.toBeNull();
    expect(inspectorBox).not.toBeNull();
    expect(dockBox).not.toBeNull();
    expect(hudBox).not.toBeNull();

    expect(inspectorBox!.y).toBeGreaterThanOrEqual(stageBox!.y);
    expect(inspectorBox!.y).toBeGreaterThanOrEqual(
      hudBox!.y + hudBox!.height - 1,
    );
    expect(inspectorBox!.y + inspectorBox!.height).toBeLessThanOrEqual(
      dockBox!.y + 2,
    );
    expect(inspectorBox!.x).toBeGreaterThanOrEqual(stageBox!.x);
    expect(inspectorBox!.x + inspectorBox!.width).toBeLessThanOrEqual(
      stageBox!.x + stageBox!.width + 2,
    );

    // Must NOT hide #floating-nav and must NOT lock body scroll
    await expect(floatingNav).toHaveCSS('opacity', '1');
    await expect(floatingNav).not.toHaveAttribute('inert');
    await page.evaluate(() =>
      window.scrollTo({ top: 240, behavior: 'instant' }),
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    // Upstream PR Badges inside 3D In-Stage Inspector: Cherry Studio (#23831) & Naive UI (#5582)
    await stageDock
      .getByRole('button', { name: 'Cherry Studio', exact: true })
      .click();
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'Cherry Studio 项目详情',
    );
    const cherryPrSection = inStageInspector.getByRole('region', {
      name: '我的开源贡献 PR',
    });
    await expect(cherryPrSection).toBeVisible();
    await expect(
      cherryPrSection.getByRole('link', { name: '#23831' }),
    ).toHaveAttribute(
      'href',
      /github\.com\/CherryHQ\/cherry-studio\/pull\/23831/i,
    );

    await stageDock
      .getByRole('button', { name: 'Naive UI', exact: true })
      .click();
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'Naive UI 项目详情',
    );
    const naivePrSection = inStageInspector.getByRole('region', {
      name: '我的开源贡献 PR',
    });
    await expect(naivePrSection).toBeVisible();
    await expect(
      naivePrSection.getByRole('link', { name: '#5582' }),
    ).toHaveAttribute('href', /github\.com\/tusen-ai\/naive-ui\/pull\/5582/i);

    // Keyboard: Escape closes & restores focus; ArrowRight cycles exhibits
    await page.keyboard.press('Escape');
    await expect(inStageInspector).toHaveCount(0);

    const fastMd5DockButton = stageDock.getByRole('button', {
      name: 'fast-md5-web',
      exact: true,
    });
    await fastMd5DockButton.click();
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'fast-md5-web 项目详情',
    );
    await expect(inStageInspector).toContainText('1/9');

    await page.keyboard.press('ArrowRight');
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'svg2lottie 项目详情',
    );
    await expect(inStageInspector).toContainText('2/9');

    await page.keyboard.press('ArrowLeft');
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'fast-md5-web 项目详情',
    );

    await page.keyboard.press('Escape');
    await expect(inStageInspector).toHaveCount(0);
    await expect(fastMd5DockButton).toBeFocused();

    runtime.assertClean();
  });

  test('normal mouse wheel over 3D canvas scrolls the page vertically without scroll-hijack', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const canvas = page.locator(
      'section[aria-label="交互式 3D 项目晶体展台"] canvas',
    );
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await waitForAnimationFrames(page, 6);

    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.mouse.move(
      canvasBox!.x + canvasBox!.width / 2,
      canvasBox!.y + canvasBox!.height / 2,
    );
    await page.mouse.wheel(0, 400);

    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(50);

    runtime.assertClean();
  });

  test('个人作品全览 displays real icons, 6 domain chips, Context B modal, and 在 3D 展台查看 handoff', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    await expect(stage.locator('canvas')).toBeVisible({ timeout: 20000 });

    await expect(
      page.getByRole('heading', { name: '个人作品全览', level: 2 }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: '开源社区贡献', level: 2 }),
    ).toBeVisible();

    // Verify all 6 domain filter chips exist
    const filterGroup = page.getByRole('group', { name: '按技术领域筛选项目' });
    await expect(filterGroup.getByRole('button')).toHaveCount(6);
    for (const label of [
      '全部',
      'WASM 性能',
      'AI 与 Agent',
      'ACG 与 Web',
      '系统底层',
      '工具链',
    ]) {
      await expect(
        filterGroup.getByRole('button', { name: new RegExp(label) }),
      ).toBeVisible();
    }

    // Verify real project icon <img> elements load cleanly (naturalWidth > 0)
    for (const { displayName, iconSrc } of PERSONAL_CARD_ICONS) {
      const card = page
        .locator('article.projects-bento-card')
        .filter({
          has: page.getByRole('button', {
            name: `查看 ${displayName} 项目详情`,
          }),
        })
        .first();
      await card.scrollIntoViewIfNeeded();
      const iconImg = card.locator(`img[src="${iconSrc}"]`);
      await expect(iconImg).toBeVisible();
      await expect
        .poll(() =>
          iconImg.evaluate(
            (img) =>
              img instanceof HTMLImageElement &&
              img.complete &&
              img.naturalWidth > 0,
          ),
        )
        .toBe(true);
    }

    // Verify domain filtering works
    const wasmFilter = filterGroup.getByRole('button', { name: /WASM 性能/ });
    const aiFilter = filterGroup.getByRole('button', { name: /AI 与 Agent/ });
    const allFilter = filterGroup.getByRole('button', { name: /全部/ });

    await wasmFilter.click();
    await expect(wasmFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 2 项 · WASM 性能')).toBeVisible();
    await expect(
      page.getByRole('button', { name: '查看 svg2lottie 项目详情' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '查看 DroidXRay 项目详情' }),
    ).toHaveCount(0);

    await aiFilter.click();
    await expect(aiFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 3 项 · AI 与 Agent')).toBeVisible();

    await allFilter.click();
    await expect(allFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('当前展示 10 项')).toBeVisible();

    // Open Context B centered modal from 个人作品全览 card
    const svgCardOpener = page.getByRole('button', {
      name: '查看 svg2lottie 项目详情',
    });
    await svgCardOpener.scrollIntoViewIfNeeded();
    await svgCardOpener.click();

    const modal = page.getByRole('dialog', { name: 'svg2lottie 项目详情' });
    const floatingNav = page.locator('#floating-nav');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-inspector-mode', 'modal');
    await expect(modal).toHaveAttribute('aria-modal', 'true');
    await expect(
      modal.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();
    await expect(floatingNav).toHaveCSS('opacity', '0');
    await expect(floatingNav).toHaveAttribute('inert', '');
    await expect(modal).toContainText('Rust + WASM');
    await expect(modal.locator('[aria-label="项目语言比例"]')).toBeVisible();
    await expect(
      modal.getByRole('link', { name: 'GitHub 仓库' }),
    ).toHaveAttribute('href', 'https://github.com/XueHua-s/svg2lottie');
    await expect(
      modal.getByRole('link', { name: '在线 Demo' }),
    ).toHaveAttribute('href', 'https://svg2lottie.pages.dev/');
    await expect(
      modal.getByRole('link', { name: '阅读项目文章' }),
    ).toHaveAttribute('href', '/blog/post/50');

    const jumpTo3dButton = modal.getByRole('button', {
      name: '在 3D 展台查看',
    });
    await expect(jumpTo3dButton).toBeVisible();

    // Escape closes Context B modal and restores opener focus + #floating-nav
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(svgCardOpener).toBeFocused();
    await expect(floatingNav).toHaveCSS('opacity', '1');
    await expect(floatingNav).not.toHaveAttribute('inert');

    // Re-open modal and click 在 3D 展台查看 -> transitions to Context A In-Stage Inspector
    await svgCardOpener.click();
    await expect(modal).toHaveAttribute('data-inspector-mode', 'modal');
    await modal.getByRole('button', { name: '在 3D 展台查看' }).click();

    const inStageInspector = stage.locator('.projects-stage-inspector');
    await expect(inStageInspector).toBeVisible();
    await expect(inStageInspector).toHaveAttribute(
      'data-inspector-mode',
      'in-stage',
    );
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'svg2lottie 项目详情',
    );
    await expect(inStageInspector).not.toHaveAttribute('aria-modal', 'true');
    await expect(floatingNav).toHaveCSS('opacity', '1');
    await expect(floatingNav).not.toHaveAttribute('inert');

    runtime.assertClean();
  });

  test('toggles cleanly via [ 3D 展台 | 2D 视图 ] segment switch unmounting and remounting WebGL canvas', async ({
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

    const modeGroup = page.getByRole('group', { name: '视图模式切换' });
    const to3dButton = modeGroup.getByRole('button', {
      name: '切换为 3D 展台视图',
    });
    const to2dButton = modeGroup.getByRole('button', {
      name: '切换为 2D 视图',
    });

    await expect(to3dButton).toHaveAttribute('aria-pressed', 'true');
    await expect(to2dButton).toHaveAttribute('aria-pressed', 'false');

    // Switch to 2D view
    await to2dButton.click();
    await expect(stage).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(to2dButton).toHaveAttribute('aria-pressed', 'true');
    await expect(to3dButton).toHaveAttribute('aria-pressed', 'false');
    await expect(
      page.getByRole('button', { name: '查看 fast-md5-web 项目详情' }),
    ).toBeVisible();

    // Switch back to 3D stage
    await to3dButton.click();
    await expect(stage).toBeVisible();
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await expect(to3dButton).toHaveAttribute('aria-pressed', 'true');
    await expect(to2dButton).toHaveAttribute('aria-pressed', 'false');
    await waitForAnimationFrames(page, 6);

    runtime.assertClean();
  });

  test('ThemeToggle switches between Light and Dark mode cleanly with zero runtime errors', async ({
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

    // Light -> Dark (allow SwiftShader software WebGL2 ViewTransition headroom)
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'dark', {
      timeout: 15000,
    });
    await expect(root).toHaveClass(/\bdark\b/);
    await expect(root).not.toHaveClass(/\btheme-transition\b/, {
      timeout: 15000,
    });
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await waitForAnimationFrames(page, 4);

    // Dark -> Light
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'light', {
      timeout: 15000,
    });
    await expect(root).not.toHaveClass(/\bdark\b/);
    await expect(root).not.toHaveClass(/\btheme-transition\b/, {
      timeout: 15000,
    });
    await expect(page.locator('#site-header')).toHaveClass(/with-background/);
    await waitForAnimationFrames(page, 4);

    runtime.assertClean();
  });

  test('survives ClientRouter round-trip /blog -> /blog/projects -> /blog -> /blog/projects cleanly', async ({
    page,
  }) => {
    // FIXED: Dual full WebGL2 GLB + shadow-map loads need extra SwiftShader budget.
    test.slow();
    const runtime = setupRuntimeErrorCollector(page);
    const lostContextWarnings: string[] = [];
    page.on('console', (msg) => {
      if (/loseContext|context already lost/i.test(msg.text())) {
        lostContextWarnings.push(msg.text());
      }
    });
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
    expect(lostContextWarnings).toEqual([]);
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

  test('prefers-reduced-motion: reduce defaults gracefully to 2D mode without crashing', async ({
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
      page.getByRole('button', { name: '切换为 2D 视图' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('button', { name: '切换为 3D 展台视图' }),
    ).toHaveAttribute('aria-pressed', 'false');
    await expect(
      page.getByRole('button', { name: '查看 fast-md5-web 项目详情' }),
    ).toBeVisible();

    // Context B modal still works cleanly in reduced-motion 2D mode
    await page
      .getByRole('button', { name: '查看 fast-md5-web 项目详情' })
      .click();
    const inspector = page.getByRole('dialog', {
      name: 'fast-md5-web 项目详情',
    });
    await expect(inspector).toBeVisible();
    await expect(inspector).toHaveAttribute('aria-modal', 'true');
    await page.keyboard.press('Escape');
    await expect(inspector).toHaveCount(0);

    runtime.assertClean();
  });

  test('mobile viewport (390x844): compact header below 72px, bounded stage <= 440px, single-column cards, bottom-sheet inspector', async ({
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

    // Compact StageHudHeader stays cleanly below the 72px mobile fixed header
    const [headerBox, hudBox] = await Promise.all([
      header.boundingBox(),
      page.locator('.projects-hud-header').boundingBox(),
    ]);
    expect(headerBox).not.toBeNull();
    expect(hudBox).not.toBeNull();
    expect(hudBox!.y).toBeGreaterThanOrEqual(72);
    expect(hudBox!.y).toBeGreaterThanOrEqual(
      headerBox!.y + headerBox!.height - 1,
    );

    // 3D stage height bounded <= 440px on 390x844 + generous HUD-to-stage spacing (>= 16px)
    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    await expect(stage).toBeVisible();
    await expect(stage.locator('canvas')).toBeVisible({ timeout: 20000 });
    const stageBox = await stage.boundingBox();
    expect(stageBox).not.toBeNull();
    expect(stageBox!.y - (hudBox!.y + hudBox!.height)).toBeGreaterThanOrEqual(
      16,
    );
    expect(stageBox!.height).toBeGreaterThan(240);
    expect(stageBox!.height).toBeLessThanOrEqual(440);

    // Personal gallery & upstream grids collapse to single full-width column (> 300px)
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

    // Vertical scroll reaches footer
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    const footerScrollY = await page.evaluate(() => window.scrollY);
    expect(footerScrollY).toBeGreaterThan(400);

    // Open mobile bottom-sheet inspector from a personal project card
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
    await expect(inspector).toHaveAttribute('data-inspector-mode', 'sheet');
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
    expect(sheetBox!.width).toBeGreaterThan(340);
    expect(sheetBox!.y + sheetBox!.height).toBeGreaterThan(800);

    // Close bottom sheet and verify focus, floating nav, and body scroll recover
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

  test('reducedMotion: reduce manual 3D switch distributes all 9 projected pins inside stage without collapsing to (1, 1)', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    const glbTracker = attachGlbResponseTracker(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    // Manually switch into 3D stage under prefers-reduced-motion: reduce
    await page.getByRole('button', { name: '切换为 3D 展台视图' }).click();
    await waitForAllGlbModelsLoaded(page, glbTracker);

    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    const pinButtons = stage.locator('[aria-label="3D 展台项目标签"] button');
    await expect(pinButtons).toHaveCount(9);

    const pinMetrics = await expect
      .poll(
        async () => {
          const stageBox = await stage.boundingBox();
          if (!stageBox) return null;
          const items = await pinButtons.evaluateAll(
            (buttons, box) =>
              buttons.map((el) => {
                const style = getComputedStyle(el);
                const rect = el.getBoundingClientRect();
                return {
                  visibility: style.visibility,
                  transform: style.transform,
                  relX: rect.left - box.x,
                  relY: rect.top - box.y,
                  width: rect.width,
                  height: rect.height,
                };
              }),
            stageBox,
          );
          if (items.some((item) => item.visibility !== 'visible')) return null;
          return { stageBox, items };
        },
        { timeout: 15000 },
      )
      .not.toBeNull()
      .then(async () => {
        const stageBox = (await stage.boundingBox())!;
        const items = await pinButtons.evaluateAll(
          (buttons, box) =>
            buttons.map((el) => {
              const style = getComputedStyle(el);
              const rect = el.getBoundingClientRect();
              return {
                transform: style.transform,
                relX: rect.left - box.x,
                relY: rect.top - box.y,
                right: rect.right - box.x,
                bottom: rect.bottom - box.y,
              };
            }),
          stageBox,
        );
        return { stageBox, items };
      });

    for (const pin of pinMetrics.items) {
      expect(pin.transform).not.toBe('none');
      expect(pin.relX).toBeGreaterThanOrEqual(0);
      expect(pin.right).toBeLessThanOrEqual(pinMetrics.stageBox.width + 2);
      expect(pin.relY).toBeGreaterThanOrEqual(0);
      expect(pin.bottom).toBeLessThanOrEqual(pinMetrics.stageBox.height + 2);
    }

    const xs = pinMetrics.items.map((p) => p.relX);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(300);

    runtime.assertClean();
  });

  test('clicking a projected 3D pin clears hover state so ArrowRight stepping leaves zero stale data-hovered in StageDock', async ({
    page,
  }) => {
    const runtime = setupRuntimeErrorCollector(page);
    const glbTracker = attachGlbResponseTracker(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);
    await waitForAllGlbModelsLoaded(page, glbTracker);

    const stage = page.locator('section[aria-label="交互式 3D 项目晶体展台"]');
    const stageDock = page.getByRole('navigation', {
      name: '展台项目快速跳转',
    });
    const svgPin = stage
      .locator('[aria-label="3D 展台项目标签"] button')
      .filter({ hasText: 'svg2lottie' })
      .first();

    await expect(svgPin).toBeVisible({ timeout: 15000 });
    await svgPin.hover();
    await expect(
      stageDock.getByRole('button', { name: 'svg2lottie', exact: true }),
    ).toHaveAttribute('data-hovered', 'true');

    await svgPin.click();

    const inStageInspector = stage.locator('.projects-stage-inspector');
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'svg2lottie 项目详情',
    );

    await page.keyboard.press('ArrowRight');
    await expect(inStageInspector).toHaveAttribute(
      'aria-label',
      'DroidXRay 项目详情',
    );
    await expect(
      stageDock.getByRole('button', { name: 'DroidXRay', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(stageDock.locator('[data-hovered="true"]')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(inStageInspector).toHaveCount(0);
    await expect(stageDock.locator('[data-hovered="true"]')).toHaveCount(0);

    runtime.assertClean();
  });

  test('traps Tab/Shift+Tab focus inside desktop modal and mobile bottom sheet while marking background inert', async ({
    page,
  }) => {
    // FIXED: Dual desktop + mobile WebGL2 loads need extra SwiftShader budget.
    test.slow();
    const runtime = setupRuntimeErrorCollector(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const assertFocusTrapped = async (
      dialog: Locator,
      tabPressCount: number,
    ) => {
      // Background header must be inert while modal/sheet is open
      await expect
        .poll(() =>
          page
            .locator('#site-header')
            .evaluate((el) => Boolean(el.closest('[inert]'))),
        )
        .toBe(true);

      // Shift+Tab from initial focus wraps inside dialog instead of escaping
      await page.keyboard.press('Shift+Tab');
      await expect
        .poll(() =>
          dialog.evaluate((el) => el.contains(document.activeElement)),
        )
        .toBe(true);

      // Repeated Tab cycles stay strictly inside dialog
      for (let i = 0; i < tabPressCount; i += 1) {
        await page.keyboard.press('Tab');
        await expect
          .poll(() =>
            dialog.evaluate((el) => el.contains(document.activeElement)),
          )
          .toBe(true);
      }
    };

    // 1. Desktop modal focus trap + SearchDialog overlay focus preservation
    const svgCardOpener = page.getByRole('button', {
      name: '查看 svg2lottie 项目详情',
    });
    await svgCardOpener.scrollIntoViewIfNeeded();
    await svgCardOpener.click();

    const modal = page.getByRole('dialog', { name: 'svg2lottie 项目详情' });
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('data-inspector-mode', 'modal');
    await expect(
      modal.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();

    await assertFocusTrapped(modal, 10);

    // Open SearchDialog over modal, close SearchDialog, then close modal:
    // original card opener must still receive focus (not lost to hidden search input).
    await page.keyboard.press('Control+k');
    await expect(page.locator('#search-dialog')).toHaveAttribute(
      'data-state',
      'open',
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('#search-dialog')).toHaveAttribute(
      'data-state',
      'closed',
    );
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(svgCardOpener).toBeFocused();
    await expect
      .poll(() =>
        page
          .locator('#site-header')
          .evaluate((el) => Boolean(el.closest('[inert]'))),
      )
      .toBe(false);

    // 2. Mobile 390x844 bottom-sheet focus trap
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/blog/projects', { waitUntil: 'domcontentloaded' });
    await waitForHeaderHydrated(page);

    const mobileCardOpener = page.getByRole('button', {
      name: '查看 svg2lottie 项目详情',
    });
    await mobileCardOpener.scrollIntoViewIfNeeded();
    await mobileCardOpener.click();

    const sheet = page.getByRole('dialog', { name: 'svg2lottie 项目详情' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute('data-inspector-mode', 'sheet');
    await expect(
      sheet.getByRole('button', { name: '关闭项目详情' }),
    ).toBeFocused();

    await assertFocusTrapped(sheet, 10);

    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(mobileCardOpener).toBeFocused();
    await expect
      .poll(() =>
        page
          .locator('#site-header')
          .evaluate((el) => Boolean(el.closest('[inert]'))),
      )
      .toBe(false);

    runtime.assertClean();
  });
});
