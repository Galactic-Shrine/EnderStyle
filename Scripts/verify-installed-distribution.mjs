import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

// [EN] Verify an actually installed distribution, without using project sources.
// [FR] Vérifie une distribution réellement installée, sans utiliser les sources du projet.
if (!process.argv[2]) throw new Error("Supply the installed package path.");
const Package = await realpath(resolve(process.argv[2]));
const Dist = await realpath(resolve(Package, "Dist"));
assert.ok(Dist.startsWith(Package + sep));
const Manifest = JSON.parse(await readFile(resolve(Package, "package.json"), "utf8"));
assert.equal(Manifest.name, "@galactic-shrine/ender-style");
assert.deepEqual(Manifest.dependencies ?? {}, {});
const Mime = { ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".map": "application/json" };
const Prefix = "/consumer/nested/";
const Html = (Mode) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Consumer</title><link rel="stylesheet" href="./Dist/Css/EnderStyle.min.css"></head><body class="es-surface"><span class="es-flag es-flag-fr es-flag--square" style="font-size:40px" role="img" aria-label="France"></span><details class="es-dropdown" data-es-dropdown><summary class="es-button">Menu</summary><div class="es-dropdown__panel"><button type="button">Action</button></div></details>${Mode === "esm" ? '<script type="module" src="./Dist/Js/Modules/Dropdown.mjs"></script>' : '<script defer src="./Dist/Js/EnderStyle.min.js"></script>'}</body></html>`;
const Server = createServer(async (Request, Response) => {
    try {
        const Path = decodeURIComponent(new URL(Request.url, "http://127.0.0.1").pathname);
        if (Path === Prefix + "esm.html" || Path === Prefix + "classic.html") {
            Response.writeHead(200, { "Content-Type": "text/html;charset=utf-8" }).end(Html(Path.endsWith("esm.html") ? "esm" : "classic"));
            return;
        }
        if (!Path.startsWith(Prefix + "Dist/")) throw new Error("Only installed Dist assets are served.");
        const File = await realpath(resolve(Dist, Path.slice((Prefix + "Dist/").length)));
        if (!File.startsWith(Dist + sep) || !Mime[extname(File)]) throw new Error("Forbidden asset.");
        Response.writeHead(200, { "Content-Type": Mime[extname(File)] }).end(await readFile(File));
    } catch (ErrorValue) {
        if (!Response.headersSent) Response.writeHead(404);
        Response.end();
    }
});
await new Promise((Ok) => Server.listen(0, "127.0.0.1", Ok));
const Origin = "http://127.0.0.1:" + Server.address().port;
const Browser = await chromium.launch({ ...(process.platform === "win32" ? { channel: "msedge" } : {}), headless: true });
try {
    for (const Mode of ["esm", "classic"]) {
        const Page = await Browser.newPage({ viewport: { width: 320, height: 900 } });
        const Failures = [], Responses = new Map(), Requests = [];
        Page.on("pageerror", (ErrorValue) => Failures.push(ErrorValue.message));
        Page.on("requestfailed", (Request) => Failures.push(Request.url()));
        Page.on("response", (Response) => { Responses.set(Response.url(), Response.status()); if (Response.status() >= 400) Failures.push(Response.url()); });
        Page.on("request", (Request) => Requests.push(Request.url()));
        await Page.goto(Origin + Prefix + Mode + ".html");
        await Page.locator("details[data-es-dropdown-ready]").waitFor();
        const Flag = await Page.locator(".es-flag").evaluate((Element) => ({ width: Element.getBoundingClientRect().width, height: Element.getBoundingClientRect().height, background: getComputedStyle(Element).backgroundImage }));
        assert.equal(Flag.width, 40); assert.equal(Flag.height, 40);
        const FlagUrl = Origin + Prefix + "Dist/Images/Flags/1x1/fr.svg";
        assert.ok(Flag.background.includes(FlagUrl)); assert.equal(Responses.get(FlagUrl), 200);
        await Page.locator("summary").focus(); await Page.keyboard.press("Enter");
        assert.ok(await Page.locator("details").evaluate((Element) => Element.open));
        await Page.keyboard.press("Escape"); assert.equal(await Page.locator("details").evaluate((Element) => Element.open), false);
        assert.ok(await Page.locator("summary").evaluate((Element) => document.activeElement === Element));
        assert.deepEqual(Failures, []);
        assert.ok(Requests.every((Url) => Url.startsWith(Origin + Prefix)));
        if (Mode === "esm") assert.ok(!Requests.some((Url) => Url.endsWith("EnderStyle.min.js")));
        console.log(Mode + ": installed Dist, 40px square FR SVG HTTP 200, keyboard and focus OK");
        await Page.close();
    }
} finally { await Browser.close(); await new Promise((Ok) => Server.close(Ok)); }
