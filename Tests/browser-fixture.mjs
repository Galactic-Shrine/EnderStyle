import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const mime = { '.html': 'text/html;charset=utf-8', '.css': 'text/css;charset=utf-8', '.js': 'application/javascript;charset=utf-8', '.mjs': 'application/javascript;charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.zip':'application/zip', '.sha256':'text/plain;charset=utf-8' };

// Use the same browser selection for ordinary recipes and the offline configurator.
export async function launchRecipeBrowser() {
  const engineName=process.env.ENDERSTYLE_ENGINE || 'chromium';
  const engine={chromium,firefox,webkit}[engineName];if(!engine)throw new Error('Unsupported browser engine: '+engineName);
  return engine.launch({headless:true,...(process.env.ENDERSTYLE_BROWSER?{executablePath:process.env.ENDERSTYLE_BROWSER}:process.platform==='win32'&&engineName==='chromium'?{channel:'msedge'}:{})});
}

export async function fixture(rootOverride = process.env.ENDERSTYLE_RECIPE_ROOT || root) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const localArchive=/^\/Livraisons\/EnderStyle-[a-zA-Z0-9.-]+-local\.zip(?:\.sha256)?$/.test(url.pathname);
      if (req.method !== 'GET' || (!/^\/(Demo|Dist)\//.test(url.pathname)&&!localArchive)) { res.writeHead(404).end(); return; }
      const path = resolve(rootOverride, '.' + decodeURIComponent(url.pathname));
      if (!(localArchive?['Livraisons']:['Demo','Dist']).some(folder => path.startsWith(resolve(rootOverride,folder) + sep))) { res.writeHead(404).end(); return; }
      const type = mime[extname(path)];
      if (!type) { res.writeHead(404).end(); return; }
      const bytes = await readFile(path); res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(bytes);
    } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  let browser;
  try {
    browser = await launchRecipeBrowser();
    return { browser, url: 'http://127.0.0.1:' + server.address().port + '/Demo/index.html',
      close: async () => { try { await browser.close(); } finally { await new Promise(ok => server.close(ok)); } } };
  } catch (error) { await new Promise(ok => server.close(ok)); throw error; }
}
// Page-level theme controls live in the shared navbar, separate from scoped examples.
export async function openDemoTheme(page) {
  const menu=page.locator('#doc-theme-menu');
  const nav=page.locator('nav').filter({has:menu});
  const toggle=nav.locator('[data-es-navbar-toggle]');
  if(await toggle.isVisible() && await toggle.getAttribute('aria-expanded')==='false') await toggle.click();
  return menu;
}
export async function closeDemoTheme(page) {
  const menu=page.locator('#doc-theme-menu');
  const nav=page.locator('nav').filter({has:menu}),toggle=nav.locator('[data-es-navbar-toggle]');
  if(await toggle.isVisible() && await toggle.getAttribute('aria-expanded')==='true') await toggle.click();
}
