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
    assert.match(html, /<header>[\s\S]*<nav\s+id="topo"[\s\S]*<button[^>]*class="nav-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="nav-menu"[\s\S]*<ul\s+class="nav-list"\s+id="nav-menu">/i, `${page.file}: missing semantic nav list or mobile toggle button`);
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

function parseRootTokens(css) {
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  assert.ok(rootMatch, 'Expected :root block in stylesheet');
  const tokens = {};
  for (const m of rootMatch[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[m[1]] = m[2].trim();
  }
  return tokens;
}

function colorToRgb(raw) {
  const named = { aqua: '#00ffff', white: '#ffffff', black: '#000000' };
  const hex = (named[raw.toLowerCase()] || raw).trim();
  const match = hex.match(/^#([0-9a-f]{6})$/i);
  assert.ok(match, `Unsupported CSS color format in test: ${raw}`);
  const val = parseInt(match[1], 16);
  return [(val >> 16) & 255, (val >> 8) & 255, val & 255];
}

function relativeLuminance(rgb) {
  const linear = rgb.map((c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(colorToRgb(fg));
  const l2 = relativeLuminance(colorToRgb(bg));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('SITE/css/style.css theme tokens meet WCAG 2.1 AA (>= 4.5:1) contrast pairs', () => {
  const css = fs.readFileSync(path.join(SITE_DIR, 'css', 'style.css'), 'utf8');
  const tokens = parseRootTokens(css);

  const pairs = [
    ['--link-color', '--secondary-bg-color'],
    ['--link-hover-color', '--secondary-bg-color'],
    ['--text-light', '--info-bg-color'],
    ['--text-light', '--button-active-bg'],
    ['--text-light', '--accent-bg'],
    ['--text-light', '--footer-bg-color'],
    ['--highlight-color', '--footer-bg-color'],
  ];

  for (const [fgToken, bgToken] of pairs) {
    const ratio = contrastRatio(tokens[fgToken], tokens[bgToken]);
    assert.ok(
      ratio >= 4.5,
      `Contrast ${fgToken} (${tokens[fgToken]}) on ${bgToken} (${tokens[bgToken]}) is ${ratio.toFixed(2)}:1 (< 4.5:1)`
    );
  }
});

test('SITE/js/main.js wires mobile nav toggle and news filter clear/Escape controls', () => {
  const newsHtml = fs.readFileSync(path.join(SITE_DIR, 'news.html'), 'utf8');
  assert.match(newsHtml, /<button[^>]*id="news-filter-clear"[^>]*hidden/i);

  const jsCode = fs.readFileSync(path.join(SITE_DIR, 'js', 'main.js'), 'utf8');
  const sandbox = { globalThis: {} };
  vm.runInNewContext(jsCode, sandbox);
  const ui = sandbox.globalThis.JoaoboxdUI;

  function makeEl(initial = {}) {
    const listeners = {};
    const attrs = { ...(initial.attrs || {}) };
    const classes = new Set();
    return {
      value: initial.value ?? '',
      hidden: Boolean(initial.hidden),
      textContent: initial.textContent ?? '',
      focused: false,
      attrs,
      classList: {
        add: (c) => classes.add(c),
        toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : force ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      addEventListener: (type, fn) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      dispatch: (type, event = {}) => {
        for (const fn of listeners[type] || []) fn(event);
      },
      focus() { this.focused = true; },
    };
  }

  const rootEl = makeEl();
  const toggleBtn = makeEl({ attrs: { 'aria-expanded': 'false' } });
  const navMenu = makeEl();
  const filterInput = makeEl();
  const clearBtn = makeEl({ hidden: true });
  const countNode = makeEl();
  const emptyNode = makeEl({ hidden: true });
  const cards = [
    makeEl({ textContent: 'Double Exposure Sinners' }),
    makeEl({ textContent: 'David Cronenberg Shrouds' }),
  ];

  const docListeners = {};
  const fakeDoc = {
    documentElement: rootEl,
    querySelector: (sel) => (sel === '.nav-toggle' ? toggleBtn : null),
    querySelectorAll: (sel) => (sel === '#conteudo .container' ? cards : []),
    getElementById: (id) => ({
      'nav-menu': navMenu,
      'news-filter': filterInput,
      'news-filter-clear': clearBtn,
      'news-filter-count': countNode,
      'news-empty-state': emptyNode,
    })[id] || null,
    addEventListener: (type, fn) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    },
  };

  ui.initMobileNav(fakeDoc);
  assert.equal(rootEl.classList.contains('js-ready'), true);
  toggleBtn.dispatch('click');
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'true');
  assert.equal(navMenu.classList.contains('is-open'), true);

  for (const fn of docListeners.keydown || []) fn({ key: 'Escape' });
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'false');
  assert.equal(navMenu.classList.contains('is-open'), false);
  assert.equal(toggleBtn.focused, true);

  ui.initNewsFilter(fakeDoc);
  filterInput.value = 'cronenberg';
  filterInput.dispatch('input');
  assert.equal(clearBtn.hidden, false);
  assert.equal(cards[0].hidden, true);
  assert.equal(cards[1].hidden, false);
  assert.equal(countNode.textContent, '1 artigo exibido');

  filterInput.dispatch('keydown', { key: 'Escape' });
  assert.equal(filterInput.value, '');
  assert.equal(clearBtn.hidden, true);
  assert.equal(countNode.textContent, '2 artigos exibidos');

  filterInput.value = 'inexistente';
  filterInput.dispatch('input');
  assert.equal(emptyNode.hidden, false);
  clearBtn.dispatch('click');
  assert.equal(filterInput.value, '');
  assert.equal(filterInput.focused, true);
  assert.equal(emptyNode.hidden, true);
});

function readImageDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      while (buf[i] === 0xff) i += 1;
      const marker = buf[i];
      i += 1;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return { height: buf.readUInt16BE(i + 3), width: buf.readUInt16BE(i + 5) };
      }
      i += buf.readUInt16BE(i);
    }
  }
  throw new Error(`Unsupported image format: ${filePath}`);
}

test('All HTML pages declare exact intrinsic image dimensions, theme-color, and print styles', () => {
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(SITE_DIR, page.file), 'utf8');
    assert.match(html, /<meta\s+name="theme-color"\s+content="#202830">/i, `${page.file}: missing theme-color`);

    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    assert.ok(imgTags.length > 0, `${page.file}: expected at least one <img>`);
    for (const tag of imgTags) {
      const srcMatch = tag.match(/src="(\.\/[^"]+)"/i);
      const widthMatch = tag.match(/width="(\d+)"/i);
      const heightMatch = tag.match(/height="(\d+)"/i);
      assert.ok(srcMatch, `${page.file}: missing local src on ${tag}`);
      assert.ok(widthMatch && heightMatch, `${page.file}: missing width/height on ${tag}`);

      const dims = readImageDimensions(path.resolve(SITE_DIR, srcMatch[1]));
      assert.equal(Number(widthMatch[1]), dims.width, `${page.file}: width mismatch for ${srcMatch[1]}`);
      assert.equal(Number(heightMatch[1]), dims.height, `${page.file}: height mismatch for ${srcMatch[1]}`);
    }
  }

  const css = fs.readFileSync(path.join(SITE_DIR, 'css', 'style.css'), 'utf8');
  assert.match(css, /@media\s+print\s*\{/);
  assert.match(css, /break-inside:\s*avoid/);
});

test('SITE/js/main.js closes mobile nav on nav link click and outside click', () => {
  const jsCode = fs.readFileSync(path.join(SITE_DIR, 'js', 'main.js'), 'utf8');
  const sandbox = { globalThis: {} };
  vm.runInNewContext(jsCode, sandbox);
  const ui = sandbox.globalThis.JoaoboxdUI;

  function makeEl(initial = {}) {
    const listeners = {};
    const attrs = { ...(initial.attrs || {}) };
    const classes = new Set();
    return {
      attrs,
      classList: {
        add: (c) => classes.add(c),
        toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : force ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      contains: initial.contains || (() => false),
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      addEventListener: (type, fn) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      dispatch: (type, event = {}) => {
        for (const fn of listeners[type] || []) fn(event);
      },
    };
  }

  const linkTarget = { tagName: 'A' };
  const outsideTarget = { tagName: 'MAIN' };
  const rootEl = makeEl();
  const toggleBtn = makeEl({
    attrs: { 'aria-expanded': 'false' },
    contains: (t) => t === toggleBtn,
  });
  const navMenu = makeEl({
    contains: (t) => t === linkTarget || t === navMenu,
  });
  const docListeners = {};
  const fakeDoc = {
    documentElement: rootEl,
    querySelector: (sel) => (sel === '.nav-toggle' ? toggleBtn : null),
    getElementById: (id) => (id === 'nav-menu' ? navMenu : null),
    addEventListener: (type, fn) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    },
  };

  ui.initMobileNav(fakeDoc);
  // Open then click a nav link
  toggleBtn.dispatch('click');
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'true');
  navMenu.dispatch('click', { target: linkTarget });
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'false');
  assert.equal(navMenu.classList.contains('is-open'), false);

  // Open then click outside menu/toggle
  toggleBtn.dispatch('click');
  for (const fn of docListeners.click || []) fn({ target: linkTarget });
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'true');
  for (const fn of docListeners.click || []) fn({ target: outsideTarget });
  assert.equal(toggleBtn.getAttribute('aria-expanded'), 'false');
  assert.equal(navMenu.classList.contains('is-open'), false);
});

test('All HTML pages include og:image, fetchpriority on logo, and async decoding on lazy images', () => {
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(SITE_DIR, page.file), 'utf8');
    assert.match(html, /<meta\s+property="og:image"\s+content="\.\/image\/letterboxd-removebg-preview\.png">/i, `${page.file}: missing og:image`);
    assert.match(html, /<img[^>]*letterboxd-removebg-preview\.png[^>]*fetchpriority="high"/i, `${page.file}: logo missing fetchpriority="high"`);

    const lazyImgs = html.match(/<img\b[^>]*loading="lazy"[^>]*>/gi) || [];
    assert.ok(lazyImgs.length > 0, `${page.file}: expected lazy card images`);
    for (const tag of lazyImgs) {
      assert.match(tag, /decoding="async"/i, `${page.file}: lazy image missing decoding="async": ${tag}`);
    }
  }
});

test('SITE/js/main.js persists billing cycle in localStorage and syncs news ?q= query param', () => {
  const jsCode = fs.readFileSync(path.join(SITE_DIR, 'js', 'main.js'), 'utf8');
  const storage = new Map();
  const replacedUrls = [];
  const sandbox = {
    URLSearchParams,
    globalThis: {
      localStorage: {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => { storage.set(k, String(v)); },
      },
      location: {
        pathname: '/SITE/news.html',
        search: '?q=cronenberg',
        hash: '#conteudo',
      },
      history: {
        replaceState: (_state, _title, url) => { replacedUrls.push(url); },
      },
    },
  };
  vm.runInNewContext(jsCode, sandbox);
  const ui = sandbox.globalThis.JoaoboxdUI;

  function makeEl(initial = {}) {
    const listeners = {};
    const attrs = { ...(initial.attrs || {}) };
    return {
      value: initial.value ?? '',
      hidden: Boolean(initial.hidden),
      textContent: initial.textContent ?? '',
      dataset: initial.dataset || {},
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      addEventListener: (type, fn) => {
        listeners[type] = listeners[type] || [];
        listeners[type].push(fn);
      },
      dispatch: (type, event = {}) => {
        for (const fn of listeners[type] || []) fn(event);
      },
      focus() {},
    };
  }

  // 1. Billing cycle persistence
  storage.set('joaoboxd:billingCycle', 'monthly');
  const btnAnnual = makeEl({ attrs: { 'data-billing': 'annual', 'aria-pressed': 'true' } });
  const btnMonthly = makeEl({ attrs: { 'data-billing': 'monthly', 'aria-pressed': 'false' } });
  const pricePro = makeEl({ dataset: { priceAnnual: 'R$49/ano', priceMonthly: 'R$5,90/mês' } });
  const billingStatus = makeEl();
  const billingDoc = {
    querySelectorAll: (sel) => (sel === '[data-billing]' ? [btnAnnual, btnMonthly] : [pricePro]),
    getElementById: (id) => (id === 'billing-status' ? billingStatus : null),
  };
  ui.initBillingToggle(billingDoc);
  assert.equal(btnMonthly.getAttribute('aria-pressed'), 'true');
  assert.equal(btnAnnual.getAttribute('aria-pressed'), 'false');
  assert.equal(pricePro.textContent, 'R$5,90/mês');
  btnAnnual.dispatch('click');
  assert.equal(storage.get('joaoboxd:billingCycle'), 'annual');
  assert.equal(pricePro.textContent, 'R$49/ano');

  // 2. News filter reads ?q= and syncs replaceState on input/clear
  const filterInput = makeEl();
  const clearBtn = makeEl({ hidden: true });
  const countNode = makeEl();
  const emptyNode = makeEl({ hidden: true });
  const cards = [
    makeEl({ textContent: 'Double Exposure Sinners' }),
    makeEl({ textContent: 'David Cronenberg Shrouds' }),
  ];
  const newsDoc = {
    querySelectorAll: (sel) => (sel === '#conteudo .container' ? cards : []),
    getElementById: (id) => ({
      'news-filter': filterInput,
      'news-filter-clear': clearBtn,
      'news-filter-count': countNode,
      'news-empty-state': emptyNode,
    })[id] || null,
  };
  ui.initNewsFilter(newsDoc);
  assert.equal(filterInput.value, 'cronenberg');
  assert.equal(cards[0].hidden, true);
  assert.equal(cards[1].hidden, false);
  assert.equal(countNode.textContent, '1 artigo exibido');

  filterInput.value = 'sinners';
  filterInput.dispatch('input');
  assert.equal(replacedUrls.at(-1), '/SITE/news.html?q=sinners#conteudo');
  clearBtn.dispatch('click');
  assert.equal(replacedUrls.at(-1), '/SITE/news.html#conteudo');
});
