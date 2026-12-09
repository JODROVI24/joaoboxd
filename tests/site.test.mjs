import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT_DIR, 'SITE');
const PAGES = [
  { file: 'index.html', navHref: 'index.html' },
  { file: 'assinaturas.html', navHref: 'assinaturas.html' },
  { file: 'news.html', navHref: 'news.html' },
];

test('All HTML pages satisfy semantic, accessibility, metadata, and link integrity checks', () => {
  for (const page of PAGES) {
    const filePath = path.join(SITE_DIR, page.file);
    const html = fs.readFileSync(filePath, 'utf8');

    assert.match(html, /^<!DOCTYPE html>/i, `${page.file}: missing DOCTYPE`);
    assert.match(html, /<html\s+lang="pt-BR">/i, `${page.file}: missing lang="pt-BR"`);
    assert.match(html, /<meta\s+name="viewport"/i, `${page.file}: missing viewport`);
    assert.match(html, /<meta\s+name="description"\s+content="[^"]{20,}"/i, `${page.file}: missing description`);
    assert.match(html, /<link\s+rel="icon"/i, `${page.file}: missing favicon`);
    assert.match(html, /<a\s+class="skip-link"\s+href="#conteudo">/i, `${page.file}: missing skip link`);
    assert.match(html, /<header>[\s\S]*<nav\s+id="topo"[\s\S]*<ul\s+class="nav-list">/i, `${page.file}: missing semantic nav list`);
    assert.match(html, /<main\s+id="conteudo">/i, `${page.file}: missing main landmark`);
    assert.match(html, /<footer\s+id="rodape">/i, `${page.file}: missing footer landmark`);

    const h1Matches = html.match(/<h1\b/gi) || [];
    assert.equal(h1Matches.length, 1, `${page.file}: expected exactly one <h1>`);

    const activePattern = new RegExp(`<a\\s+href="${page.navHref}"\\s+aria-current="page">`, 'i');
    assert.match(html, activePattern, `${page.file}: active nav link must declare aria-current="page"`);

    assert.doesNotMatch(html, /<\/a>\s*\|/, `${page.file}: raw '|' separator must not appear in nav HTML`);

    const blankLinks = html.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || [];
    for (const tag of blankLinks) {
      assert.match(tag, /rel="noopener noreferrer"/i, `${page.file}: target="_blank" missing rel="noopener noreferrer"`);
    }

    const assetRefs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/gi)].map((m) => m[1]);
    for (const ref of assetRefs) {
      const target = path.resolve(SITE_DIR, ref);
      assert.ok(fs.existsSync(target), `${page.file}: broken local asset reference "${ref}"`);
    }
  }
});

test('SITE/index.html uses distinct feature images without duplicate container src', () => {
  const indexHtml = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  const containerImgs = [...indexHtml.matchAll(/<div class="container">[\s\S]*?<img\s+src="([^"]+)"/gi)].map((m) => m[1]);
  assert.equal(containerImgs.length, 6);
  assert.ok(containerImgs.includes('./image/welcome-markfilm-DHa09wHo.jpg'));
  assert.equal(new Set(containerImgs).size, containerImgs.length, 'Expected unique images across feature cards');
});

test('SITE/css/style.css centralizes theme tokens and honors prefers-reduced-motion', () => {
  const css = fs.readFileSync(path.join(SITE_DIR, 'css', 'style.css'), 'utf8');
  assert.match(css, /:root\s*\{[\s\S]*--footer-bg-color:\s*#14181c;/);
  assert.match(css, /:root\s*\{[\s\S]*--link-hover-color:/);
  const afterRoot = css.slice(css.indexOf('}') + 1);
  assert.doesNotMatch(afterRoot, /\bdarkblue\b/i);
  assert.doesNotMatch(afterRoot, /#14181c\b/i);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('SITE/js/main.js helpers filter news accent-insensitively and resolve billing prices', () => {
  const jsCode = fs.readFileSync(path.join(SITE_DIR, 'js', 'main.js'), 'utf8');
  const sandbox = { globalThis: {} };
  vm.runInNewContext(jsCode, sandbox);
  const ui = sandbox.globalThis.JoaoboxdUI;
  assert.ok(ui);

  assert.equal(ui.normalizeSearchText('  Notícias & Fábulas '), 'noticias & fabulas');

  const sampleCards = [
    { text: 'Double Exposure com Katie Rife' },
    { text: 'Body of Work David Cronenberg' },
    { text: 'Rainhas Malvadas e contos sombrios' },
  ];
  assert.deepEqual(ui.filterNewsRecords(sampleCards, ''), [true, true, true]);
  assert.deepEqual(ui.filterNewsRecords(sampleCards, 'cronenberg'), [false, true, false]);
  assert.deepEqual(ui.filterNewsRecords(sampleCards, 'sombrios'), [false, false, true]);
  assert.deepEqual(ui.filterNewsRecords(sampleCards, 'inexistente'), [false, false, false]);

  assert.equal(ui.getPlanPriceText({ priceAnnual: 'R$49/ano', priceMonthly: 'R$5,90/mês' }, 'annual'), 'R$49/ano');
  assert.equal(ui.getPlanPriceText({ priceAnnual: 'R$49/ano', priceMonthly: 'R$5,90/mês' }, 'monthly'), 'R$5,90/mês');
});
