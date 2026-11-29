// Uso: npm run dev (docs en 127.0.0.1:5290) y node scripts/check-frame-immersive.mjs docs/evidence/frame-immersive. Necesita playwright.
// Validación en Chromium del ejemplo «Superficie inmersiva» de NexFluidUI (docs en 127.0.0.1:5290).
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const report = [];
const viewports = { amplio: { width: 1600, height: 900 }, escritorio: { width: 1440, height: 1000 }, tableta: { width: 820, height: 1180 }, movil: { width: 390, height: 844 } };
for (const [name, viewport] of Object.entries(viewports)) {
  for (const reduced of [false, true]) {
    if (reduced && name !== 'amplio') continue;
    const page = await browser.newPage({ viewport, reducedMotion: reduced ? 'reduce' : 'no-preference', ...(name === 'tableta' || name === 'movil' ? { hasTouch: true, isMobile: true } : {}) });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('http://127.0.0.1:5290/#/layouts/frame?tab=examples');
    const frame = page.locator('.nx-frame[data-nx-navigation="immersive"]').first();
    await frame.waitFor({ timeout: 30_000 });
    // «amplio»: el escenario del ejemplo ocupa la ventana para medir el marco por encima de 1080 px.
    if (name === 'amplio') await frame.evaluate((f) => { const stage = f.closest('.doc-stage'); stage.style.cssText += ';position:fixed;inset:0;z-index:9999;border-radius:0;padding:0'; f.style.height = '100vh'; });
    await frame.scrollIntoViewIfNeeded();
    const editor = frame.getByLabel('Editor');
    await editor.fill('print("estado sin guardar")');
    await editor.evaluate((n) => { n.setSelectionRange(7, 13); n.dataset.probe = 'mismo-nodo'; });
    const toggle = frame.locator('.nx-frame__canvas [data-nx-navigation-toggle]').first();
    const canvasBox = async () => frame.locator('.nx-frame__canvas').boundingBox();
    const before = await canvasBox();
    const tag = `${name}${reduced ? '-reducido' : ''}`;
    await frame.screenshot({ path: path.join(out, `inmersivo-${tag}-cerrado.png`) });
    // Muestreo de la columna por fotograma durante la apertura.
    const sampling = page.evaluate(() => new Promise((resolve) => {
      const layout = document.querySelector('.nx-frame[data-nx-navigation="immersive"] > .nx-frame__layout');
      const samples = []; const t0 = performance.now();
      const tick = () => { samples.push([Math.round(performance.now() - t0), layout.style.getPropertyValue('--nx-frame-cols').split(' ')[0]]); if (performance.now() - t0 < 900) requestAnimationFrame(tick); else resolve(samples); };
      requestAnimationFrame(tick);
    }));
    if (name === 'tableta' || name === 'movil') await toggle.tap(); else await toggle.click();
    await page.waitForTimeout(110);
    if (!reduced) await frame.screenshot({ path: path.join(out, `inmersivo-${tag}-transicion.png`) });
    const samples = await sampling;
    await page.waitForTimeout(300);
    await frame.screenshot({ path: path.join(out, `inmersivo-${tag}-abierto.png`) });
    const open = await canvasBox();
    const state = await editor.evaluate((n) => ({ value: n.value, selection: [n.selectionStart, n.selectionEnd], probe: n.dataset.probe }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    const revealed = await frame.getAttribute('data-nx-navigation-revealed');
    const focusInNav = await page.evaluate(() => document.activeElement?.classList.contains('nx-frame__navigation'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    const closed = (await frame.getAttribute('data-nx-navigation-revealed')) === null;
    const focusBack = await toggle.evaluate((n) => document.activeElement === n);
    const after = await canvasBox();
    const widths = samples.map(([, w]) => w).filter((w) => w && w.endsWith('px')).map((w) => parseFloat(w));
    report.push({
      vista: tag, errores: errors,
      lienzo: { antes: Math.round(before.width), abierto: Math.round(open.width), xAbierto: Math.round(open.x - before.x), despues: Math.round(after.width) },
      fotogramas: widths.length, columnaPrimerFotograma: widths[0] ?? null, columnaFinal: widths.at(-1) ?? null,
      monotona: widths.every((w, i) => i === 0 || w >= widths[i - 1] - 0.5),
      revelada: revealed !== null, focoEnNavegacion: focusInNav, estado: state, desbordaPagina: overflow, cerradaConEscape: closed, focoDevuelto: focusBack,
    });
    await page.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, 'inmersivo-informe.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
