import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SHOTS = join(process.cwd(), 'docs', 'screenshots');
mkdirSync(SHOTS, { recursive: true });

async function shot(page: import('@playwright/test').Page, name: string) {
  await page.screenshot({ path: join(SHOTS, name), fullPage: false });
}

test.describe('Bengaluru 2077 full Greater Bengaluru E2E', () => {
  test('renders full metro overview, central modes, and outer neighbourhoods without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    // 1. Zoomed-out Full Greater Bengaluru overview
    await page.goto('?nointro=1&lat=12.99&lon=77.60&alt=32000&hdg=15&pitch=58&mode=cyberpunk&time=0.82');
    await expect(page.locator('.brand-title')).toHaveText('BENGALURU 2077', { timeout: 90_000 });
    await expect(page.locator('#stBld')).not.toHaveText('—', { timeout: 90_000 });
    await page.waitForTimeout(2500);
    await shot(page, '00-full-metro-overview.png');

    // 2. Central Bengaluru & Visualization Modes
    await page.goto('?nointro=1&mode=cyberpunk&time=0.8');
    await expect(page.locator('#stBld')).not.toHaveText('—', { timeout: 90_000 });
    await page.waitForTimeout(2200);
    const centralBld = Number((await page.locator('#stBld').innerText()).replace(/[^0-9]/g, ''));
    expect(centralBld).toBeGreaterThan(4000);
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
      await page.waitForTimeout(700);
      await shot(page, m.file);
    }

    // 3. Search Vidhana Soudha
    await page.getByRole('button', { name: 'Cyberpunk', exact: true }).first().click();
    const search = page.getByLabel('Search locations');
    await search.fill('Vidhana');
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /Vidhana/i }).first().click();
    await page.waitForTimeout(1500);
    await shot(page, '10-search-vidhana.png');

    // 4. Outer neighbourhoods across Greater Bengaluru
    const outerViews = [
      { name: 'Whitefield / ITPL', url: '?nointro=1&lat=12.985&lon=77.736&alt=1350&hdg=35&pitch=52&mode=cyberpunk&time=0.82', file: '13-whitefield-itpl.png' },
      { name: 'Electronic City', url: '?nointro=1&lat=12.845&lon=77.663&alt=1350&hdg=25&pitch=52&mode=cyberpunk&time=0.82', file: '14-electronic-city.png' },
      { name: 'Indiranagar / Koramangala', url: '?nointro=1&lat=12.956&lon=77.632&alt=1500&hdg=45&pitch=52&mode=metro&time=0.72', file: '15-indiranagar-koramangala.png' },
      { name: 'Hebbal / Manyata', url: '?nointro=1&lat=13.046&lon=77.621&alt=1400&hdg=20&pitch=52&mode=cyberpunk&time=0.82', file: '16-hebbal-manyata.png' },
      { name: 'Kempegowda International Airport', url: '?nointro=1&lat=13.1986&lon=77.7066&alt=2600&hdg=30&pitch=50&mode=reality&time=0.25', file: '17-kia-airport.png' },
    ];
    for (const v of outerViews) {
      await page.goto(v.url);
      await expect(page.locator('#stTiles')).not.toHaveText('0', { timeout: 60_000 });
      await page.waitForTimeout(2200);
      const bldCount = Number((await page.locator('#stBld').innerText()).replace(/[^0-9]/g, ''));
      const tileCount = Number((await page.locator('#stTiles').innerText()).replace(/[^0-9]/g, ''));
      expect(bldCount, `Expected buildings rendered in ${v.name}`).toBeGreaterThan(4000);
      expect(tileCount, `Expected tiles loaded in ${v.name}`).toBeGreaterThan(0);
      await shot(page, v.file);
    }

    // 5. URL restoration (Indiranagar Metro) & Mobile viewport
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
