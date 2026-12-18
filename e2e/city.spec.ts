import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SHOT_DIRS = [
  join(process.cwd(), 'docs', 'screenshots'),
  '/opt/cursor/artifacts',
];

function ensureDirs() {
  for (const d of SHOT_DIRS) mkdirSync(d, { recursive: true });
}

async function shot(page: import('@playwright/test').Page, name: string) {
  ensureDirs();
  for (const d of SHOT_DIRS) {
    await page.screenshot({ path: join(d, name), fullPage: true });
  }
}

test.describe('Bengaluru 2077 digital twin', () => {
  test.setTimeout(180_000);

  test('boots under Pages base path and renders modes', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('?nointro=1&mode=cyberpunk&time=0.8');
    await expect(page.locator('.brand-title')).toHaveText('BENGALURU 2077', { timeout: 90_000 });
    await expect(page.locator('#stBld')).not.toHaveText('—', { timeout: 90_000 });
    await page.waitForTimeout(2000);
    await shot(page, '01-cyberpunk.png');

    const modes = [
      { label: 'Reality', file: '02-reality.png' },
      { label: 'Hologram', file: '03-hologram.png' },
      { label: 'Metro', file: '04-metro.png' },
      { label: 'Blueprint', file: '05-blueprint.png' },
      { label: 'Density', file: '06-density.png' },
      { label: 'Green', file: '07-green.png' },
    ];
    for (const m of modes) {
      await page.getByRole('button', { name: m.label, exact: true }).first().click();
      await page.waitForTimeout(800);
      await shot(page, m.file);
    }

    const search = page.getByLabel('Search locations');
    await search.fill('Vidhana');
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /Vidhana/i }).first().click();
    await page.waitForTimeout(1500);
    await shot(page, '10-search-vidhana.png');

    await page.goto('?nointro=1&lat=12.9784&lon=77.6408&alt=1000&hdg=90&pitch=50&mode=metro&time=0.6');
    await expect(page.locator('.brand-title')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    await shot(page, '11-url-indiranagar-metro.png');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('?nointro=1&mode=holographic');
    await expect(page.locator('.brand-title')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    await shot(page, '12-mobile-holographic.png');

    const serious = errors.filter(
      (e) => !/favicon|fonts.googleapis|ResizeObserver|Failed to load resource/i.test(e),
    );
    expect(serious, serious.join('\n')).toEqual([]);
  });
});
