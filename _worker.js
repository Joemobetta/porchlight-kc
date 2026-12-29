// Porchlight USA — Pages advanced-mode worker (town guide pages).
// All other routes pass straight through to static assets (env.ASSETS.fetch).
// /town/<state>/<city> looks for a prebuilt static page first (the Kansas City home-base
// rooms) and otherwise renders the town page on demand from /us-towns.json.

const SITE = 'https://porchlight.fun';
const TOWN_PATH_RE = /^\/town\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)(\.html)?\/?$/;
const FEATURED_KC = {
  'kansas-city-mo': { roomKey: 'greater-kc', label: 'Greater KC', pageH1: 'Kansas City & Greater KC town room', pageLabel: 'Kansas City & Greater KC', title: 'Kansas City & Greater KC Town Room | Porchlight USA', eyebrow: 'Porchlight USA · Kansas City Home Base' },
  'gladstone-mo': { roomKey: 'gladstone', label: 'Gladstone' },
  'north-kansas-city-mo': { roomKey: 'north-kansas-city', label: 'North Kansas City' },
  'liberty-mo': { roomKey: 'liberty', label: 'Liberty' },
  'independence-mo': { roomKey: 'independence', label: 'Independence' }
};
const FEATURED_LINKS = [
  ['Kansas City & Greater KC', '/town/missouri/kansas-city'],
  ['Gladstone', '/town/missouri/gladstone'],
  ['North Kansas City', '/town/missouri/north-kansas-city'],
  ['Liberty', '/town/missouri/liberty'],
  ['Independence', '/town/missouri/independence']
];
let datasetCache = null;
let datasetPromise = null;

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function loadDataset(env, origin) {
  if (datasetCache) return datasetCache;
  if (!datasetPromise) {
    datasetPromise = env.ASSETS.fetch(new Request(origin + '/us-towns.json', { method: 'GET' }))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.t) && data.s) datasetCache = data;
        else datasetPromise = null;
        return datasetCache;
      })
      .catch(() => { datasetPromise = null; return null; });
  }
  return datasetPromise;
}

function nearbyTowns(data, rec) {
  const selfKey = rec[2] + '-' + rec[1].toLowerCase();
  const cands = [];
  for (const r of data.t) {
    if (!r || r === rec) continue;
    if ((r[2] + '-' + r[1].toLowerCase()) === selfKey) continue;
    if (!((r[5] || 0) > 0)) continue;
    const d = haversine(rec[3], rec[4], r[3], r[4]);
    if (d <= 100) cands.push({ r, d });
  }
  // Prefer real, recognizable towns close by; widen the net for rural areas.
  const tiers = [
    { miles: 40, pop: 20000 },
    { miles: 50, pop: 5000 },
    { miles: 70, pop: 1000 },
    { miles: 100, pop: 1 }
  ];
  for (const t of tiers) {
    const pick = cands
      .filter((x) => x.d <= t.miles && (x.r[5] || 0) >= t.pop)
      .sort((a, b) => a.d - b.d || (b.r[5] || 0) - (a.r[5] || 0));
    if (pick.length >= (t.pop > 1 ? 4 : 1)) return pick.slice(0, 8).map((x) => x.r);
  }
  return [];
}

function layoutShell(opts) {
  const { title, description, canonical, robots, jsonLd, breadcrumb, main, noindex } = opts;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="${esc(robots || 'index, follow, max-image-preview:large')}" />
  <meta name="theme-color" content="#1c1917" />
  ${canonical ? `<link rel="canonical" href="${esc(canonical)}" />` : ''}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Porchlight USA" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  ${canonical ? `<meta property="og:url" content="${esc(canonical)}" />` : ''}
  <meta property="og:image" content="${SITE}/living-room-home.jpg" />
  <meta property="og:image:width" content="1376" />
  <meta property="og:image:height" content="768" />
  <meta property="og:image:alt" content="Warm yellow living room lounge on Porchlight USA" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${SITE}/living-room-home.jpg" />
  <link rel="stylesheet" href="/public-pages.css" />
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
</head>
<body>
  <a class="pp-skip" href="#main-content">Skip to main content</a>
  <header class="pp-header">
    <div class="pp-header-inner">
      <a class="pp-brand" href="/" aria-label="Porchlight USA home">
        <span class="pp-brand-mark" aria-hidden="true">💡</span>
        <span>Porchlight USA</span>
      </a>
      <nav class="pp-nav" aria-label="Public guides">
        <a href="/neighborhoods">Neighborhoods</a>
        <a href="/business-categories">Local Businesses</a>
        <a href="/faq">FAQ</a>
        <a class="pp-nav-cta" href="/?tab=neighbors">Open Town Rooms</a>
      </nav>
    </div>
  </header>
  ${breadcrumb}
  ${main}
  <footer class="pp-footer">
    <div class="pp-footer-inner">
      <p><strong>Porchlight USA</strong> — Neighborhoods, Local Businesses &amp; Marketplace</p>
      <nav aria-label="Footer navigation">
        <a href="/">Open Porchlight USA</a>
        <a href="/?tab=neighbors">Town Rooms</a>
        <a href="/neighborhoods">Neighborhoods</a>
        <a href="/business-categories">Local Businesses</a>
        <a href="/faq">FAQ</a>
        <a href="/safety-standards">Safety Standards</a>
        <a href="/privacy-policy">Privacy Policy</a>
        <a href="/terms-of-service">Terms of Service</a>
      </nav>
      <p>© 2026 Porchlight USA · Operated by Joegetta Mobetta LLC</p>
    </div>
  </footer>
</body>
</html>`;
}

function breadcrumbHtml(items) {
  const lis = items.map((it, i) => {
    const last = i === items.length - 1;
    if (last) return `<li aria-current="page">${esc(it.name)}</li>`;
    return `<li><a href="${esc(it.path)}">${esc(it.name)}</a></li>`;
  }).join('');
  return `<nav class="pp-breadcrumb" aria-label="Breadcrumb"><ol>${lis}</ol></nav>`;
}

function townPageHtml(town, stateName, stateSlug, rec, data) {
  const name = rec[0], abbr = rec[1], citySlug = rec[2];
  const key = citySlug + '-' + abbr.toLowerCase();
  const featured = FEATURED_KC[key] || null;
  const roomKey = featured ? featured.roomKey : key;
  const roomLabel = featured ? featured.label : name;
  const pageLabel = featured && featured.pageLabel ? featured.pageLabel : (name + ', ' + abbr);
  const h1 = featured && featured.pageH1 ? featured.pageH1 : (name + ', ' + abbr + ' town room');
  const title = featured && featured.title ? featured.title : (name + ', ' + abbr + ' Town Room | Porchlight USA');
  const description = 'Join the ' + name + ', ' + abbr + ' town room on Porchlight USA. Ask neighbors, share local favorites, and post events. Free, no ads, no fake posts.';
  const canonical = SITE + '/town/' + stateSlug + '/' + citySlug;
  const roomHref = '/?tab=neighbors&town=' + encodeURIComponent(roomKey);
  const nearby = nearbyTowns(data, rec);
  const nearbyCards = nearby.length
    ? nearby.map((r) => {
        const href = '/town/' + (data.s[r[1]] ? data.s[r[1]].sl : stateSlug) + '/' + r[2];
        return `<a class="pp-place-card" href="${esc(href)}"><strong>${esc(r[0])}, ${esc(r[1])}</strong><span>Open the ${esc(r[0])} town room</span></a>`;
      }).join('\n')
    : '<p class="pp-small">Nearby town guides are still being added. Use Set my town in the town rooms page to find any U.S. city or ZIP.</p>';
  const featuredLinks = FEATURED_LINKS.map(([label, href]) => {
    return `<a class="pp-pill" href="${esc(href)}">${esc(label)}</a>`;
  }).join('');
  const breadcrumbItems = [
    { name: 'Home', path: '/' },
    { name: 'Town rooms', path: '/?tab=neighbors' },
    { name: pageLabel, path: '/town/' + stateSlug + '/' + citySlug }
  ];
  const breadcrumb = breadcrumbHtml(breadcrumbItems);
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems.map((it, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: it.name,
          item: SITE + it.path
        }))
      },
      {
        '@type': 'WebPage',
        '@id': canonical + '#webpage',
        url: canonical,
        name: h1,
        description,
        isPartOf: { '@type': 'WebSite', name: 'Porchlight USA', url: SITE + '/' },
        about: { '@type': 'Place', name: name + ', ' + stateName },
        breadcrumb: { '@id': canonical + '#breadcrumb' }
      },
      {
        '@type': 'ItemList',
        name: 'Nearby towns near ' + name + ', ' + abbr,
        itemListElement: nearby.map((r, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: r[0] + ', ' + r[1],
          url: SITE + '/town/' + (data.s[r[1]] ? data.s[r[1]].sl : stateSlug) + '/' + r[2]
        }))
      }
    ]
  }).replace(/<\//g, '<\\/');
  const main = `<main class="pp-wrap" id="main-content">
    <header class="pp-hero">
      <span class="pp-eyebrow">${esc(featured && featured.eyebrow ? featured.eyebrow : 'Porchlight USA · ' + stateName)}</span>
      <h1>${esc(h1)}</h1>
      <p class="pp-lead">${esc(name)} is in ${esc(stateName)}. Porchlight USA gives every U.S. town its own free, ad-free room: ask neighbors for help, recommend local spots, save favorites, and post events. This page is the public guide to the ${esc(roomLabel)} town room. Rooms stay honestly empty until real neighbors post — be the first.</p>
      <div class="pp-actions">
        <a class="pp-btn pp-btn-primary" href="${esc(roomHref)}">Open the ${esc(roomLabel)} room →</a>
        <a class="pp-btn pp-btn-secondary" href="/?tab=neighbors">Search any U.S. city or ZIP</a>
      </div>
    </header>

    <div class="pp-stat-grid" role="list" aria-label="${esc(name)} town room facts">
      <div class="pp-stat" role="listitem"><strong>${esc(abbr)}</strong><span>${esc(stateName)}</span></div>
      <div class="pp-stat" role="listitem"><strong>${featured ? 'KC' : 'USA'}</strong><span>${featured ? 'Home-base room' : 'U.S. town room'}</span></div>
      <div class="pp-stat" role="listitem"><strong>$0</strong><span>Free · No ads</span></div>
      <div class="pp-stat" role="listitem"><strong>${nearby.length}</strong><span>Nearby town guides</span></div>
    </div>

    <div class="pp-layout">
      <div class="pp-main">
        <section class="pp-card">
          <h2>What the ${esc(name)} town room is for</h2>
          <div class="pp-prose">
            <p>Porchlight USA is a neighbor network built town by town. The ${esc(roomLabel)} room is where people in and around ${esc(name)}, ${esc(abbr)} can talk about everyday local life without ads, pay-to-rank listings, or fake filler posts.</p>
            <ul>
              <li><strong>Ask neighbors.</strong> Need a plumber, a babysitter, a vet, or the best route around traffic? Post a question.</li>
              <li><strong>Recommend local spots.</strong> Share the taqueria, barber, park, or repair shop you would send a friend to.</li>
              <li><strong>Save local favorites.</strong> Keep a short list of trusted places in ${esc(name)} so neighbors can find them later.</li>
              <li><strong>Post events.</strong> Block parties, park clean-ups, school nights, meetups, and volunteer shifts.</li>
            </ul>
          </div>
        </section>

        <section class="pp-card">
          <h2>How to post in ${esc(name)}</h2>
          <div class="pp-prose">
            <ol>
              <li><a href="${esc(roomHref)}">Open the ${esc(roomLabel)} town room</a> on Porchlight USA. Guests can read every room without an account.</li>
              <li>Sign in or create a free account with email and password. Google sign-in turns on once the Google OAuth keys are added.</li>
              <li>Choose <strong>Post</strong>, <strong>Ask</strong>, or <strong>Recommend</strong>, write your message, and publish it to the room.</li>
              <li>Add a favorite or an event from the same room. Your profile name and listed area show on each item so neighbors know who posted it.</li>
            </ol>
            <p>Every town room starts empty. Porchlight USA never seeds fake neighbors or fake posts — the first real post is what opens ${esc(name)}.</p>
          </div>
        </section>

        <section class="pp-card">
          <h2>Nearby towns</h2>
          <p class="pp-small">More town guides near ${esc(name)}, ${esc(abbr)}. Each link opens that town's public page and its own town room.</p>
          <div class="pp-grid">
            ${nearbyCards}
          </div>
        </section>

        <section class="pp-card">
          <h2>Kansas City home-base rooms</h2>
          <p class="pp-small">Porchlight USA started in Greater Kansas City. These five featured rooms stay pinned as the home base while town rooms work across the whole country.</p>
          <div class="pp-pills">${featuredLinks}</div>
        </section>
      </div>

      <aside class="pp-sidebar">
        <section class="pp-card">
          <h3 class="pp-card-title">${esc(name)} town room facts</h3>
          <dl class="pp-facts">
            <div><dt>Town</dt><dd>${esc(name)}, ${esc(abbr)}</dd></div>
            <div><dt>State</dt><dd>${esc(stateName)}</dd></div>
            <div><dt>Room</dt><dd>${esc(roomLabel)}</dd></div>
            <div><dt>Room type</dt><dd>${featured ? 'Featured Kansas City home base' : 'U.S. town room'}</dd></div>
            <div><dt>Cost</dt><dd>Free · No ads</dd></div>
            <div><dt>Posts</dt><dd>Starts empty · No seeded posts</dd></div>
          </dl>
        </section>

        <section class="pp-card pp-cta-card">
          <h3>Be the first neighbor in ${esc(name)}</h3>
          <p>Open the room, sign in free, and post the first question, favorite, or event for ${esc(name)}.</p>
          <div class="pp-actions">
            <a class="pp-btn pp-btn-primary" href="${esc(roomHref)}">Open the ${esc(roomLabel)} room</a>
          </div>
        </section>

        <section class="pp-card">
          <h3 class="pp-card-title">Find your town by name or ZIP</h3>
          <p class="pp-small">Inside town rooms, the <strong>Set my town</strong> box searches more than 30,000 U.S. towns by city name and 5-digit ZIP code. Pick your town and you land in your own room. Greater KC, Gladstone, North Kansas City, Liberty, and Independence stay as featured rooms.</p>
        </section>
      </aside>
    </div>
  </main>`;
  return layoutShell({ title, description, canonical, jsonLd, breadcrumb, main });
}

function townNotFoundHtml(stateSlug, citySlug) {
  const label = String(citySlug || '').split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const breadcrumb = breadcrumbHtml([
    { name: 'Home', path: '/' },
    { name: 'Town rooms', path: '/?tab=neighbors' },
    { name: 'Town not found', path: '/town' }
  ]);
  const main = `<main class="pp-wrap" id="main-content">
    <header class="pp-hero">
      <span class="pp-eyebrow">Porchlight USA · Town rooms</span>
      <h1>We could not find that town page</h1>
      <p class="pp-lead">No U.S. town matched <strong>${esc(label || citySlug)}</strong>${stateSlug ? ' in ' + esc(stateSlug.replace(/-/g, ' ')) : ''}. Try searching by city name or 5-digit ZIP inside town rooms, or open one of the Kansas City home-base rooms.</p>
      <div class="pp-actions">
        <a class="pp-btn pp-btn-primary" href="/?tab=neighbors">Search towns by city or ZIP</a>
        <a class="pp-btn pp-btn-secondary" href="/town/missouri/kansas-city">Kansas City &amp; Greater KC room</a>
      </div>
    </header>
    <section class="pp-card">
      <h2>Featured Kansas City home-base rooms</h2>
      <div class="pp-pills">${FEATURED_LINKS.map(([l, h]) => `<a class="pp-pill" href="${h}">${esc(l)}</a>`).join('')}</div>
    </section>
  </main>`;
  return layoutShell({
    title: 'Town not found | Porchlight USA',
    description: 'That town page was not found. Search any U.S. city or ZIP in Porchlight USA town rooms.',
    canonical: '',
    robots: 'noindex, follow',
    breadcrumb,
    main
  });
}

function withHeaders(res, extra) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra || {})) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/town' || path === '/town/') {
      return Response.redirect(url.origin + '/?tab=neighbors', 302);
    }

    const m = TOWN_PATH_RE.exec(path);
    if (m && (request.method === 'GET' || request.method === 'HEAD')) {
      const stateSlug = m[1];
      const citySlug = m[2];
      const isHtml = !!m[3];
      const hasTrailing = path.endsWith('/');
      if (isHtml || hasTrailing) {
        return Response.redirect(url.origin + '/town/' + stateSlug + '/' + citySlug, 308);
      }
      // Prebuilt static pages (Kansas City home-base rooms) win when present.
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) return assetRes;

      const canonicalUrl = url.origin + '/town/' + stateSlug + '/' + citySlug;
      const cache = (() => { try { return caches.default; } catch (e) { return null; } })();
      if (cache) {
        try {
          const hit = await cache.match(new Request(canonicalUrl, { method: 'GET' }));
          if (hit) {
            const h = new Headers(hit.headers);
            h.set('X-Pl-Town-Page', 'HIT');
            return new Response(request.method === 'HEAD' ? null : hit.body, { status: 200, headers: h });
          }
        } catch (e) {}
      }
      if (stateSlug.length > 40 || citySlug.length > 80) {
        return new Response(townNotFoundHtml(stateSlug, citySlug), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }
      const data = await loadDataset(env, url.origin);
      let html = null;
      if (data) {
        const stateEntry = Object.keys(data.s).find((abbr) => data.s[abbr].sl === stateSlug);
        if (stateEntry) {
          const abbr = stateEntry;
          const stateName = data.s[abbr].n;
          let rec = null;
          for (const r of data.t) {
            if (r && r[2] === citySlug && r[1] === abbr) { rec = r; break; }
          }
          if (rec) html = townPageHtml(stateSlug, stateName, stateSlug, rec, data);
        }
      }
      if (!html) {
        return new Response(townNotFoundHtml(stateSlug, citySlug), {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
            'X-Content-Type-Options': 'nosniff'
          }
        });
      }
      const headers = {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Pl-Town-Page': 'MISS'
      };
      if (cache) {
        try {
          await cache.put(new Request(canonicalUrl, { method: 'GET' }), new Response(html, { status: 200, headers }));
        } catch (e) {}
      }
      return new Response(request.method === 'HEAD' ? null : html, { status: 200, headers });
    }

    const res = await env.ASSETS.fetch(request);
    if (path === '/us-towns.json' || path === '/us-zips.json') {
      try {
        return withHeaders(res, { 'Cache-Control': 'public, max-age=86400' });
      } catch (e) { return res; }
    }
    return res;
  }
};
