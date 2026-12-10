import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORTAL_DIR = path.resolve(__dirname, '..');
const INDEX_HTML_PATH = path.join(PORTAL_DIR, 'index.html');

const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

function extractScriptBody(src) {
  const scripts = [...src.matchAll(/<script(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1, 'Expected exactly 1 inline interactive runtime <script>');
  return scripts[0][1];
}

function createDomSandbox(searchQuery = '?lang=ko', navLang = 'ko-KR') {
  const elementsById = new Map();
  const tasteBtns = ['action_boss', 'mind_billiards', 'cozy_exorcist'].map((k) => {
    const classes = new Set(['taste-btn']);
    const el = {
      id: `taste-${k}`,
      dataset: { taste: k },
      classList: {
        toggle(c, force) { force ? classes.add(c) : classes.delete(c); },
        contains(c) { return classes.has(c); },
        remove(c) { classes.delete(c); },
        add(c) { classes.add(c); },
      },
      getAttribute(attr) { return attr === 'data-taste' ? k : null; },
    };
    elementsById.set(el.id, el);
    return el;
  });

  const makeEl = (id, initialHref = '') => {
    const classes = new Set();
    const attrs = new Map();
    if (initialHref) attrs.set('href', initialHref);
    const children = [];
    const el = {
      id,
      href: initialHref,
      textContent: '',
      innerHTML: '',
      style: { display: id === 'theater' || id === 'curator-result' ? 'none' : 'block' },
      dataset: {},
      children,
      classList: {
        toggle(c, force) { force ? classes.add(c) : classes.delete(c); },
        contains(c) { return classes.has(c); },
        remove(c) { classes.delete(c); },
        add(c) { classes.add(c); },
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k === 'src') this.src = String(v);
        if (k === 'href') this.href = String(v);
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      appendChild(child) {
        children.push(child);
      },
      scrollIntoView() {},
    };
    elementsById.set(id, el);
    return el;
  };

  [
    'btn-ko', 'btn-en', 'curator-result', 'curator-kicker', 'curator-game-title',
    'curator-match-reason', 'curator-pass-policy', 'curator-store-cta', 'curator-siblings',
    'theater', 'th-title', 'th-store', 'th-ext', 'th-frame'
  ].forEach((id) => makeEl(id));

  const sibWrap = elementsById.get('curator-siblings');
  Object.defineProperty(sibWrap, 'innerHTML', {
    get() { return ''; },
    set(v) { if (v === '') sibWrap.children.length = 0; },
  });

  const bilingualNodes = [...html.matchAll(/data-ko="([^"]+)"\s+data-en="([^"]+)"/g)].map((m) => ({
    textContent: m[1],
    dataset: {},
    classList: { contains: () => false },
    getAttribute(attr) {
      if (attr === 'data-ko') return m[1];
      if (attr === 'data-en') return m[2];
      return null;
    },
  }));

  const cards = [...html.matchAll(/<article class="card"[^>]*data-cat="([^"]+)"[^>]*data-taste="([^"]+)"[^>]*data-slug="([^"]+)"/g)].map((m) => ({
    style: { display: 'flex' },
    dataset: { cat: m[1], taste: m[2], slug: m[3] },
    getAttribute(attr) {
      if (attr === 'data-cat') return m[1];
      if (attr === 'data-taste') return m[2];
      if (attr === 'data-slug') return m[3];
      return null;
    },
  }));

  const storeMap = new Map();
  const document = {
    documentElement: { lang: 'ko' },
    getElementById(id) {
      const el = elementsById.get(id);
      assert.ok(el, `Missing mocked element #${id}`);
      return el;
    },
    createElement(tag) {
      const attrs = new Map();
      return {
        tagName: tag.toUpperCase(),
        type: '',
        className: '',
        textContent: '',
        onclick: null,
        setAttribute(k, v) { attrs.set(k, String(v)); },
        getAttribute(k) { return attrs.get(k) ?? null; },
      };
    },
    querySelectorAll(sel) {
      if (sel === '.taste-btn') return tasteBtns;
      if (sel === '[data-ko][data-en]') return bilingualNodes;
      if (sel === '.media-wrap video') return [];
      if (sel === '.f-btn') return [];
      if (sel === '.card') return cards;
      return [];
    },
  };

  const sandbox = {
    window: { location: { search: searchQuery } },
    document,
    navigator: { language: navLang },
    localStorage: {
      getItem: (k) => storeMap.get(k) ?? null,
      setItem: (k, v) => storeMap.set(k, String(v)),
    },
    URLSearchParams,
    console,
  };

  vm.createContext(sandbox);
  vm.runInContext(extractScriptBody(html) + '\n;globalThis.__exports = { CURATOR_CATALOG, CURATOR_CLUSTERS, selectTasteCluster, launchCuratedGame, setLang, filterByTaste, closeTheater };', sandbox);
  return { sandbox, elementsById, cards, api: sandbox.__exports };
}

test('1. Portal v2.1 HTML & JSON-LD @graph contain 8 VideoGames, ItemList, FAQPage & 0 polluted/gacha URLs', () => {
  assert.ok(!/google\.com\/search\?q=|google\.com\/url\?|ouid=/i.test(html), 'Zero redirect wrappers allowed');
  assert.ok(!/확률형\s*아이템\s*포함|유료\s*가챠/i.test(html), 'Zero gacha mislabels allowed on deterministic web store');

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, 'JSON-LD script must exist');
  const ld = JSON.parse(ldMatch[1]);
  assert.ok(Array.isArray(ld['@graph']), '@graph must be an array');

  const itemList = ld['@graph'].find((n) => n['@type'] === 'ItemList');
  assert.ok(itemList && itemList.numberOfItems === 8, 'ItemList must declare 8 items');
  assert.equal(itemList.itemListElement.length, 8);

  for (const el of itemList.itemListElement) {
    assert.equal(el.item['@type'], 'VideoGame');
    const paidOffer = el.item.offers.find((o) => Number(o.price) > 0);
    assert.ok(paidOffer, `Paid deterministic pass offer missing for ${el.item.name}`);
    assert.ok(paidOffer.url.endsWith('/?shop=1'), `Offer URL must be pure /?shop=1: ${paidOffer.url}`);
    assert.ok(Number(paidOffer.price) >= 1900 && Number(paidOffer.price) <= 5900, `Price out of 1900..5900 range: ${paidOffer.price}`);
  }
});

test('2. 10-Second Taste Curator maps all 3 clusters across all 8 games with pure ?shop=1 URLs & ₩1,900~₩5,900 range', () => {
  const { api } = createDomSandbox('?lang=ko');
  const slugsFromClusters = [
    ...api.CURATOR_CLUSTERS.action_boss.slugs,
    ...api.CURATOR_CLUSTERS.mind_billiards.slugs,
    ...api.CURATOR_CLUSTERS.cozy_exorcist.slugs,
  ];
  assert.equal(slugsFromClusters.length, 8);
  assert.equal(new Set(slugsFromClusters).size, 8);

  for (const slug of slugsFromClusters) {
    const g = api.CURATOR_CATALOG[slug];
    assert.ok(g, `Missing catalog entry for ${slug}`);
    assert.ok(/^https:\/\/[a-z0-9-]+\.tllhouse\.com\/$/.test(g.playUrl), `Invalid pure playUrl: ${g.playUrl}`);
    assert.ok(/^https:\/\/[a-z0-9-]+\.tllhouse\.com\/\?shop=1$/.test(g.storeUrl), `Invalid pure ?shop=1 storeUrl: ${g.storeUrl}`);
    assert.ok(g.starterKrw >= 1900 && g.starterKrw <= 5900, `Expected starterKrw in 1900..5900, got ${g.starterKrw}`);
  }
});

test('3. Clicking each of the 3 taste buttons auto-launches 16:9 theater & updates KO/EN deterministic pass CTAs', () => {
  const { api, elementsById } = createDomSandbox('?lang=ko');

  for (const [clusterKey, expectedFirstSlug, expectedSibCount] of [
    ['action_boss', 'dungeon-hero', 3],
    ['mind_billiards', 'carom-master', 3],
    ['cozy_exorcist', 'ggachi', 2],
  ]) {
    api.selectTasteCluster(clusterKey);
    const g = api.CURATOR_CATALOG[expectedFirstSlug];

    assert.equal(elementsById.get('theater').style.display, 'block', 'Theater must auto-open');
    assert.equal(elementsById.get('curator-result').style.display, 'block', 'Curator pass box must open');
    assert.equal(elementsById.get('th-frame').getAttribute('src'), g.playUrl, '16:9 iframe must load matched game playUrl');
    assert.equal(elementsById.get('curator-store-cta').href, g.storeUrl, 'Curator CTA must point to pure ?shop=1');
    assert.equal(elementsById.get('th-store').href, g.storeUrl, 'Theater store CTA must point to pure ?shop=1');
    assert.equal(elementsById.get('curator-siblings').children.length, expectedSibCount);
    assert.ok(elementsById.get('curator-store-cta').textContent.includes(g.starterKrwFmt), 'KO store CTA must show KRW price');

    api.setLang('en');
    assert.equal(elementsById.get('curator-store-cta').href, g.storeUrl);
    assert.ok(elementsById.get('curator-store-cta').textContent.includes(g.starterUsdFmt), 'EN store CTA must show USD price');
    assert.ok(elementsById.get('curator-pass-policy').textContent.includes('Max 365d'), 'EN disclosure must state Max 365d');

    api.setLang('ko');
  }
});

test('4. URL query ?taste=mind_billiards&lang=en auto-launches Carom Master 16:9 theater in English on boot', () => {
  const { elementsById } = createDomSandbox('?taste=mind_billiards&lang=en');
  assert.equal(elementsById.get('theater').style.display, 'block');
  assert.equal(elementsById.get('th-frame').getAttribute('src'), 'https://carom.tllhouse.com/');
  assert.equal(elementsById.get('curator-store-cta').href, 'https://carom.tllhouse.com/?shop=1');
  assert.ok(elementsById.get('curator-store-cta').textContent.includes('$1.99'));
});

test('5. Companion SEO/GEO files (llms.txt, llms-full.txt, sitemap.xml, robots.txt, IndexNow key) pass hygiene', () => {
  for (const fn of ['llms.txt', 'llms-full.txt', 'sitemap.xml', 'robots.txt', 'a9f4e2c8d1b7460395c2e8a4f1d73068.txt']) {
    const p = path.join(PORTAL_DIR, fn);
    assert.ok(fs.existsSync(p), `Missing ${fn}`);
    const content = fs.readFileSync(p, 'utf8');
    assert.ok(content.length >= 32, `${fn} unexpectedly empty`);
    assert.ok(!/google\.com\/search\?q=|google\.com\/url\?|ouid=/i.test(content), `Polluted URL in ${fn}`);
  }
});

test('6. v2.2 Creator & Developer Cross-Promotion Bridge renders pure rig.tllhouse.com & outwork.tllhouse.com links in KO & EN', () => {
  assert.ok(html.includes('id="creator-bridge"'), 'Creator bridge section #creator-bridge must exist');
  const rigMatch = html.match(/id="bridge-rig-link"[^>]*href="([^"]+)"[^>]*data-ko="([^"]+)"[^>]*data-en="([^"]+)"/);
  const outworkMatch = html.match(/id="bridge-outwork-link"[^>]*href="([^"]+)"[^>]*data-ko="([^"]+)"[^>]*data-en="([^"]+)"/);

  assert.ok(rigMatch, 'Rig Studio bridge CTA link must exist with data-ko and data-en');
  assert.ok(outworkMatch, 'Outwork Hub bridge CTA link must exist with data-ko and data-en');
  assert.equal(rigMatch[1], 'https://rig.tllhouse.com/', 'Rig bridge link must be pure https://rig.tllhouse.com/ (0 UTMs/wrappers)');
  assert.equal(outworkMatch[1], 'https://outwork.tllhouse.com/', 'Outwork bridge link must be pure https://outwork.tllhouse.com/ (0 UTMs/wrappers)');
  assert.ok(rigMatch[2].includes('2.5D 리깅 스튜디오') && rigMatch[3].includes('2.5D Rigging Studio'));
  assert.ok(outworkMatch[2].includes('무료 실무 계산기 허브') && outworkMatch[3].includes('Free Calculator Hub'));

  // Verify setLang('en') & setLang('ko') toggle all bilingual nodes including the creator bridge cleanly
  const { api } = createDomSandbox('?lang=ko');
  api.setLang('en');
  api.setLang('ko');
});

test('7. v2.3 Enhanced VideoGame + ItemList JSON-LD includes KRW & USD offers, PlayAction/BuyAction & 8 Global Paid Badges', () => {
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch);
  const ld = JSON.parse(ldMatch[1]);
  const graph = ld['@graph'];

  const itemList = graph.find((n) => n['@type'] === 'ItemList');
  assert.equal(itemList.itemListElement.length, 8);
  for (const el of itemList.itemListElement) {
    const vg = el.item;
    assert.equal(vg['@type'], 'VideoGame');
    const krwOffer = vg.offers.find((o) => o.priceCurrency === 'KRW' && Number(o.price) > 0);
    const usdOffer = vg.offers.find((o) => o.priceCurrency === 'USD' && Number(o.price) > 0);
    assert.ok(krwOffer && krwOffer.url.endsWith('/?shop=1'), `KRW deterministic offer missing on ${vg.name}`);
    assert.ok(usdOffer && usdOffer.url.endsWith('/?shop=1'), `USD deterministic offer missing on ${vg.name}`);
    assert.ok(Array.isArray(vg.potentialAction) && vg.potentialAction.length === 2, `PlayAction/BuyAction missing on ${vg.name}`);
  }

  // Verify per-card VideoGame microdata and 8/8 Global Paid Conversion Badges
  const microdataCards = [...html.matchAll(/itemscope itemtype="https:\/\/schema\.org\/VideoGame"/g)];
  const gpBadges = [...html.matchAll(/class="global-pay-badge"/g)];
  assert.equal(microdataCards.length, 8, 'All 8 cards must declare VideoGame microdata');
  assert.equal(gpBadges.length, 8, 'All 8 cards must display Global Paid Conversion Badge');
});

test('8. v2.3 Pure direct links to yeondam.tllhouse.com & club.tllhouse.com pass 0-wrapper hygiene & bilingual KO/EN toggle', () => {
  const yeondamTop = html.match(/id="top-yeondam-link"[^>]*href="([^"]+)"/);
  const clubTop = html.match(/id="top-club-link"[^>]*href="([^"]+)"/);
  const yeondamCard = html.match(/id="bridge-yeondam-link"[^>]*href="([^"]+)"[^>]*data-ko="([^"]+)"[^>]*data-en="([^"]+)"/);
  const clubCard = html.match(/id="bridge-club-link"[^>]*href="([^"]+)"[^>]*data-ko="([^"]+)"[^>]*data-en="([^"]+)"/);

  assert.equal(yeondamTop?.[1], 'https://yeondam.tllhouse.com/');
  assert.equal(clubTop?.[1], 'https://club.tllhouse.com/');
  assert.equal(yeondamCard?.[1], 'https://yeondam.tllhouse.com/');
  assert.equal(clubCard?.[1], 'https://club.tllhouse.com/');
  assert.ok(yeondamCard[2].includes('연담') && yeondamCard[3].includes('Yeondam'));
  assert.ok(clubCard[2].includes('TLL 빌더 클럽') && clubCard[3].includes('TLL Builder Club'));
});

test('9. v2.4 Overseas English Quick-Play (?play=<slug>&lang=en & non-KR browser auto-EN) and explicit USD ?shop=1 card CTAs', () => {
  // Overseas browser with no query string auto-detects English ('en')
  const { sandbox: enAuto } = createDomSandbox('', 'en-US');
  assert.equal(enAuto.document.documentElement.lang, 'en', 'Non-Korean browser must auto-boot in English');

  // Direct English Quick-Play deep-link ?play=baduk&lang=en auto-launches Baduk 16:9 theater in English with $4.49 ?shop=1 CTA
  const { elementsById } = createDomSandbox('?play=baduk&lang=en', 'en-US');
  assert.equal(elementsById.get('theater').style.display, 'block');
  assert.equal(elementsById.get('th-frame').getAttribute('src'), 'https://baduk.tllhouse.com/');
  assert.equal(elementsById.get('th-store').href, 'https://baduk.tllhouse.com/?shop=1');
  assert.ok(elementsById.get('th-store').textContent.includes('$4.49'));

  // All 8 cards must carry explicit USD price on .btn-store data-en and a crawlable .quick-deeplink
  const storeEnAttrs = [...html.matchAll(/class="btn-store"[^>]*data-en="([^"]+)"/g)];
  const quickLinks = [...html.matchAll(/class="quick-deeplink"[^>]*href="([^"]+)"/g)];
  assert.equal(storeEnAttrs.length, 8, 'All 8 cards must have .btn-store data-en');
  assert.equal(quickLinks.length, 8, 'All 8 cards must have .quick-deeplink');
  for (const m of storeEnAttrs) {
    assert.ok(/\$\d+\.\d{2}\s+USD/.test(m[1]) && m[1].includes('?shop=1'), `Missing explicit USD or ?shop=1 in: ${m[1]}`);
  }
});

test('10. v2.4 Pure rig.tllhouse.com & outwork.tllhouse.com (26 Free Tools (A–Z) Hub) synced across HTML, JSON-LD v2.4.0, llms.txt & sitemap.xml', () => {
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const ws = ld['@graph'].find((n) => n['@type'] === 'WebSite' && n.url === 'https://aljjang95.github.io/tll-webgl-arcade/');
  assert.equal(ws.version, '2.6.0');

  const outworkNode = ld['@graph'].find((n) => n.url === 'https://outwork.tllhouse.com/');
  const rigNode = ld['@graph'].find((n) => n.url === 'https://rig.tllhouse.com/');
  assert.ok(outworkNode && outworkNode.name.includes('26-Tool (A–Z)'), 'JSON-LD must include 26-Tool (A–Z) Outwork WebApplication');
  assert.ok(rigNode && rigNode.name.includes('2.5D Rigging Studio'), 'JSON-LD must include Rig Studio WebApplication');

  assert.ok(html.includes('id="top-rig-link"') && html.includes('id="top-outwork-link"'));
  assert.ok(html.includes('id="en-quickplay-dock"'));
  assert.ok(html.includes('(26종 A–Z)') && html.includes('26 FREE TOOLS A–Z'));

  const llmsTxt = fs.readFileSync(path.join(PORTAL_DIR, 'llms.txt'), 'utf8');
  const llmsFullTxt = fs.readFileSync(path.join(PORTAL_DIR, 'llms-full.txt'), 'utf8');
  const sitemapXml = fs.readFileSync(path.join(PORTAL_DIR, 'sitemap.xml'), 'utf8');
  assert.ok(llmsTxt.includes('26 free zero-login (A–Z)') && llmsTxt.includes('?play=dungeon-hero&lang=en'));
  assert.ok(llmsFullTxt.includes('26-Tool (A–Z)') && llmsFullTxt.includes('https://outwork.tllhouse.com/'));
  assert.ok(sitemapXml.includes('<loc>https://outwork.tllhouse.com/</loc>') && sitemapXml.includes('<loc>https://rig.tllhouse.com/</loc>'));
});
