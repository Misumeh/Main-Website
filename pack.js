const html = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

const safeHttps = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
};
const imageLoadTimers = new WeakMap();

function setImageState(image, frame, state, message = '') {
  const timer = imageLoadTimers.get(image);
  if (timer) window.clearTimeout(timer);
  imageLoadTimers.delete(image);

  frame.classList.remove('media-pending', 'media-delayed', 'media-loaded', 'media-missing');
  frame.classList.add(state);
  image.hidden = state === 'media-missing';
  const fallback = frame.querySelector('.media-fallback');
  if (fallback) {
    const status = fallback.querySelector('.media-fallback-status');
    if (status && message) status.textContent = message;
    else if (!status) fallback.textContent = message;
    fallback.hidden = state === 'media-loaded';
  }
}

function watchImage(image, frame) {
  image.addEventListener('load', () => setImageState(image, frame, 'media-loaded'));
  image.addEventListener('error', () => setImageState(image, frame, 'media-missing', 'Artwork unavailable'));

  if (image.complete && image.naturalWidth > 0) {
    setImageState(image, frame, 'media-loaded');
    return;
  }
  if (image.complete && image.loading !== 'lazy') {
    setImageState(image, frame, 'media-missing', 'Artwork unavailable');
    return;
  }

  setImageState(image, frame, 'media-pending', 'Loading preview…');
  const timer = window.setTimeout(() => {
    if (!image.complete || image.naturalWidth === 0) {
      frame.classList.remove('media-pending');
      frame.classList.add('media-delayed');
      const fallback = frame.querySelector('.media-fallback');
      const status = fallback?.querySelector('.media-fallback-status');
      if (status) status.textContent = 'Taking a while to load…';
      else if (fallback) fallback.textContent = 'Taking a while to load…';
    }
  }, 7000);
  imageLoadTimers.set(image, timer);
}

function packSummary(pack, tags, editions) {
  const attributes = [tags.color?.toLowerCase(), tags.res].filter(Boolean).join(' ');
  const rawStyle = attributes ? `${attributes} textures` : 'Character textures';
  const textureStyle = `${rawStyle[0].toUpperCase()}${rawStyle.slice(1)}`;
  const playStyle = /\bpvp\b/i.test(String(pack.desc || '')) ? 'Built with PvP in mind.' : 'Made for visual play.';
  const editionSupport = editions.length
    ? `Available for Minecraft ${editions.join(' and ')}.`
    : 'Check the options below for supported editions.';
  return `${textureStyle} featuring ${tags.char || pack.name}. ${playStyle} ${editionSupport}`;
}

function menuMarkup() {
  return `<a class="skip-link" href="#main">Skip to content</a>
    <header class="top-nav">
      <a class="brand" href="index.html" aria-label="Misumeh home">MISU<span class="brand-mark">MEH</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="nav-actions" aria-label="Main navigation">
        <a class="back-link" href="index.html">← &nbsp;All packs</a>
        <a class="nav-cta" href="#downloads">Free &amp; supporter options</a>
      </nav>
    </header>`;
}

function footerMarkup() {
  return `<footer class="footer"><div class="page-wrapper">
    <div class="footer-content">
      <div class="footer-brand"><h2>MISU<span class="brand-mark">MEH</span></h2><p>Built by Misumeh for anime fans who want their favorites in Minecraft.</p></div>
      <div class="footer-links">
        <div class="footer-section"><h3>Explore</h3><ul><li><a href="index.html#gallery">Browse the archive</a></li><li><a href="index.html#membership">Membership</a></li><li><a href="https://discord.gg/BGB66CWGnj" target="_blank" rel="noopener noreferrer">Discord community</a></li><li><a href="https://www.youtube.com/@MisuPacks" target="_blank" rel="noopener noreferrer">YouTube previews</a></li></ul></div>
        <div class="footer-section"><h3>Information</h3><ul><li><a href="terms.html">Terms of service</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Creator updates on Patreon</a></li></ul></div>
      </div>
    </div>
    <div class="footer-bottom"><p>© 2026 Misumeh. All rights reserved.</p><p>Independent Minecraft resource pack archive.</p></div>
  </div></footer>`;
}

function downloadLink(label, url, className = '') {
  const safeURL = safeHttps(url);
  if (!safeURL) return '';
  return `<a class="dl-slot ${className}" href="${html(safeURL)}" target="_blank" rel="noopener noreferrer">
    <span class="slot-meta">${label}</span><span class="slot-arrow" aria-hidden="true">↗</span>
  </a>`;
}

function artworkFallback(pack, status = 'Loading artwork…') {
  const origin = pack.tags?.origin || 'Misumeh texture pack';
  const resolution = pack.tags?.res || 'Character edition';
  return `<span class="media-fallback" aria-hidden="true">
    <span class="media-fallback-mark">M</span>
    <span class="media-fallback-content"><strong>${html(pack.name)}</strong><span>${html(origin)} · ${html(resolution)}</span><small class="media-fallback-status">${html(status)}</small></span>
  </span>`;
}

function recommendationsMarkup(packs, current) {
  if (packs.length < 2) return '<p class="empty-state">More texture packs are on the way.</p>';
  const currentIndex = packs.findIndex(item => String(item.id) === String(current.id));
  const recommendations = Array.from({ length: Math.min(4, packs.length - 1) }, (_, index) => packs[(currentIndex + index + 1) % packs.length]);
  return recommendations.map((pack, index) => {
    const image = safeHttps(pack.thumb);
    return `<a class="rec-card" href="pack.html?id=${encodeURIComponent(pack.id)}">
      ${image ? `<div class="rec-thumb-frame media-pending"><img class="rec-thumb" src="${html(image)}" alt="${html(pack.name)} pack preview" loading="eager" decoding="async" fetchpriority="${index < 2 ? 'high' : 'auto'}">${artworkFallback(pack)}</div>` : `<div class="rec-thumb-frame media-missing" role="img" aria-label="Preview unavailable">${artworkFallback(pack, 'Artwork unavailable')}</div>`}
      <div class="rec-info"><span>${html(pack.tags?.origin || 'Texture pack')}</span><h3>${html(pack.name)}</h3></div>
    </a>`;
  }).join('');
}

function renderPack(pack, packs) {
  document.body.classList.add('pack-detail-page');
  const imageURL = safeHttps(pack.thumb);
  const tags = pack.tags || {};
  const links = pack.links || {};
  const hasFreeDownload = Boolean(links.j189 || links.bedrock);
  const hasPatreonAccess = Boolean(links.j121 || links.nsfw);
  const compatibleEditions = [
    ...(links.j189 || links.j121 ? ['Java'] : []),
    ...(links.bedrock ? ['Bedrock'] : [])
  ];
  const features = [
    ['Series', tags.origin],
    ['Character', tags.char],
    ['Resolution', tags.res],
    ['Palette', tags.color],
    ['Available editions', compatibleEditions.join(' + ')]
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `<div class="feature-card"><label>${html(label)}</label><p>${html(value)}</p></div>`)
    .join('');
  const freeDownloads = [
    downloadLink('Java Legacy 1.8', links.j189, 'free-download'),
    downloadLink('Bedrock', links.bedrock, 'free-download')
  ].filter(Boolean).join('');
  const supporterDownloads = [
    downloadLink('Java Modern', links.j121, 'patreon-only'),
    downloadLink('18+ Edition', links.nsfw, 'patreon-only nsfw')
  ].filter(Boolean).join('');
  const freeEditionNames = [
    ...(links.j189 ? ['Java Legacy 1.8'] : []),
    ...(links.bedrock ? ['Bedrock'] : [])
  ];
  const freeSummary = freeEditionNames.length === 1
    ? `The ${freeEditionNames[0]} download uses an ad-supported shortener.`
    : `The ${freeEditionNames.join(' and ')} downloads use ad-supported shorteners.`;
  const compatibilityMarkup = compatibleEditions.map(edition => `<span class="compatibility-badge">Minecraft ${edition}</span>`).join('');
  const memberURL = 'https://www.patreon.com/cw/MisuPacks';
  const memberLabel = 'Join Nightly · free NSFW ↗';
  const primaryURL = hasPatreonAccess ? memberURL : safeHttps(links.j189) || safeHttps(links.bedrock);
  const primaryLabel = hasPatreonAccess ? memberLabel : 'Download free pack ↗';
  const supporterBenefits = [
    ...(links.j121 ? ['Java Modern direct edition included.'] : []),
    ...(links.nsfw ? ['This pack’s 18+ edition is included with Nightly.'] : ['Nightly includes free NSFW packs across the library.'])
  ];
  const supporterSummary = supporterBenefits.join(' ');
  const faqMarkup = `<section class="faq-section" aria-labelledby="faq-title">
    <div class="faq-heading"><p class="section-label">Good to know</p><h2 id="faq-title">Quick answers</h2></div>
    <div class="faq-list">
      <details><summary>How do I install this texture pack?</summary><div class="faq-answer">For Java, keep the downloaded pack as a ZIP, open Minecraft’s Options → Resource Packs → Open Pack Folder, then move the ZIP into that folder and enable it. For Bedrock, open the downloaded .mcpack file with Minecraft to import it, then enable it in the world’s Resource Packs settings.</div></details>
      <details><summary>Does this work with OptiFine or Sodium?</summary><div class="faq-answer">These are Minecraft resource packs and generally work with standard Java clients, including OptiFine and Sodium. Optional shader or mod features can vary, so disable those features if anything looks different from the preview.</div></details>
      <details><summary>Which Minecraft edition and version should I choose?</summary><div class="faq-answer">Choose the download labeled for your edition. This pack’s available Java and Bedrock options are listed above; check the download notes for the exact game-version support before installing.</div></details>
      <details><summary>Need help installing?</summary><div class="faq-answer">Ask the Misumeh community on <a href="https://discord.gg/BGB66CWGnj" target="_blank" rel="noopener noreferrer">Discord</a> and include your Minecraft edition and version so the community can point you to the right steps.</div></details>
    </div>
  </section>`;
  const videoID = /^[a-zA-Z0-9_-]{11}$/.test(String(pack.yt || '')) ? pack.yt : '';
  const freeSection = freeDownloads ? `<section class="download-group download-group-free" id="free-downloads" aria-labelledby="free-download-title">
    <div class="download-group-heading"><h3 id="free-download-title">Free · ad-supported</h3><p>${html(freeSummary)}</p></div>
    <div class="download-group-links">${freeDownloads}</div>
  </section>` : '';
  const supporterSection = supporterDownloads ? `<section class="download-group download-group-supporter" aria-labelledby="supporter-download-title">
    <div class="download-group-heading"><h3 id="supporter-download-title">Member · direct access</h3><p>${html(supporterSummary)}</p></div>
    <div class="download-group-links">${supporterDownloads}</div>
    <a class="membership-cta" href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Join Nightly · free NSFW packs ↗</a>
  </section>` : '';

  document.title = `${pack.name} — Misumeh`;
  document.getElementById('content').innerHTML = `${menuMarkup()}
    <header class="detail-hero${imageURL ? ' media-pending' : ' media-missing'}">
      ${imageURL ? `<img src="${html(imageURL)}" alt="" fetchpriority="high">` : ''}
      <div class="page-wrapper"><p class="eyebrow">${html(tags.origin || 'Texture pack')}</p><h1>${html(pack.name)}</h1><p class="hero-desc">${html(packSummary(pack, tags, compatibleEditions))}</p></div>
    </header>
    <main id="main" class="page-wrapper">
      <div class="detail-layout">
        <section aria-label="Pack preview and details">
          ${imageURL ? `<div class="detail-preview media-pending"><img src="${html(imageURL)}" alt="${html(pack.name)} texture pack preview" fetchpriority="high" decoding="async">${artworkFallback(pack)}</div>` : `<div class="detail-preview media-missing" role="img" aria-label="Preview unavailable">${artworkFallback(pack, 'Artwork unavailable')}</div>`}
          ${videoID ? `<a class="video-fallback-link button-secondary" href="https://www.youtube.com/watch?v=${encodeURIComponent(videoID)}" target="_blank" rel="noopener noreferrer">Watch Preview on YouTube ↗</a>` : ''}
          <div class="feature-row">${features || '<p class="empty-state">Pack details are not available.</p>'}</div>
        </section>
        <aside class="sidebar" aria-label="Download options">
          <div class="db-card" id="downloads"><div class="db-header"><h2>Choose your access</h2><p>Free links use ad shorteners. Nightly skips them and includes free NSFW packs, direct member editions, and full-library access.</p></div>
            ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
            <div class="dl-list">${freeSection}${supporterSection}
              ${!freeDownloads && !supporterDownloads ? '<p class="empty-state">Downloads are not available yet.</p>' : ''}
            </div>
            ${hasFreeDownload && hasPatreonAccess ? `<div class="post-download-banner" id="postDownloadBanner" role="status" aria-live="polite" hidden>
              <button class="post-download-close" id="postDownloadClose" type="button" aria-label="Dismiss supporter information">×</button>
              <p><strong>Free link opened.</strong> Nightly members skip shorteners, get direct member editions, and unlock free NSFW packs across the library.</p>
              <a href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Join Nightly ↗</a>
            </div>` : ''}
          </div>
        </aside>
      </div>
      <section class="recs-section" aria-labelledby="more-packs"><div class="recs-header"><h2 id="more-packs">More character packs</h2></div><div class="recs-grid">${recommendationsMarkup(packs, pack)}</div></section>
      ${faqMarkup}
      <section class="membership detail-membership" id="membership"><div class="membership-intro"><div><p class="section-label">Made with your support</p><h2>Keep the packs coming.</h2></div><p>Membership helps me build new character packs and keep the archive current. Compare the tiers and library access on Patreon.</p></div><a class="button-primary" href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Compare membership tiers ↗</a></section>
    </main>
    <aside class="mobile-convert" aria-label="Get this texture pack">
      ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
      <div class="mobile-actions">
        ${primaryURL ? `<a class="cta-main" href="${html(primaryURL)}" target="_blank" rel="noopener noreferrer">${primaryLabel}</a>` : ''}
        ${hasFreeDownload && hasPatreonAccess ? '<a class="mobile-free-link" href="#free-downloads">Free download</a>' : ''}
      </div>
    </aside>${footerMarkup()}`;

  document.querySelectorAll('.detail-hero > img, .detail-preview img, .rec-thumb-frame img').forEach(image => {
    watchImage(image, image.parentElement);
  });

  document.querySelectorAll('.free-download').forEach(link => link.addEventListener('click', () => {
    const banner = document.getElementById('postDownloadBanner');
    if (banner) banner.hidden = false;
  }));
  document.getElementById('postDownloadClose')?.addEventListener('click', () => {
    document.getElementById('postDownloadBanner').hidden = true;
  });

  const nav = document.querySelector('.top-nav');
  const button = document.querySelector('.nav-toggle');
  button.addEventListener('click', () => {
    const open = nav.classList.toggle('nav-open');
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.querySelectorAll('.nav-actions a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('nav-open');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open menu');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      nav.classList.remove('nav-open');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'Open menu');
    }
  });
}

async function initPack() {
  const container = document.getElementById('content');
  try {
    const response = await fetch('packs.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    const packs = await response.json();
    const requestedID = new URLSearchParams(window.location.search).get('id');
    const pack = Array.isArray(packs) && packs.find(item => String(item.id) === requestedID);
    if (!pack) {
      container.innerHTML = `${menuMarkup()}<main class="not-found"><p class="eyebrow">Pack not found</p><h1>That texture has gone missing.</h1><p>It may have moved or been removed. Head back to the full archive to find another favorite.</p><a class="button-primary" href="index.html#gallery">Browse all packs ↗</a></main>${footerMarkup()}`;
      return;
    }
    renderPack(pack, packs);
  } catch (error) {
    console.error('Unable to load pack details:', error);
    container.innerHTML = `${menuMarkup()}<main class="not-found"><p class="eyebrow">Something went wrong</p><h1>We could not load this pack.</h1><p>Please try again, or return to the archive.</p><a class="button-primary" href="index.html#gallery">Browse all packs ↗</a></main>${footerMarkup()}`;
  }
}

initPack();
