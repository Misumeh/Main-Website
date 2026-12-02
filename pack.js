const html = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const displayPackName = value => String(value || '').replace(/\s*\(Christmas\)/gi, '').trim();
const isChristmasEdition = pack => pack.holidayEdition === true || /\(Christmas\)/i.test(String(pack.name || ''));
const christmasEditionTag = (className = 'holiday-edition-tag') => `<span class="${className}"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5v13M2.4 4.25l11.2 7.5M13.6 4.25l-11.2 7.5M5.7 2.8 8 4.1l2.3-1.3M5.7 13.2 8 11.9l2.3 1.3M2.9 7.1 3 9.8l-2.1 1.4M13.1 7.1 13 9.8l2.1 1.4"/></svg>Christmas Edition</span>`;

const safeHttps = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
};
const imageLoadTimers = new WeakMap();

function santaHatSvg(className = 'brand-hat') {
  return `<svg class="${className}" viewBox="0 0 52 38" aria-hidden="true" focusable="false">
    <path class="hat-shadow" d="M5 27C9 15 22 6 37 6l8 18c-10-3-24 0-37 7-4 2-6-1-3-4Z"/>
    <path class="hat-red" d="M7 25C11 13 23 5 38 6c-4 8-2 14 7 18-11-2-24 1-37 7-4 1-5-2-1-6Z"/>
    <path class="hat-fur" d="M5 27c12-6 28-8 40-3l2 7c-13-4-27-2-39 4-4 1-6-5-3-8Z"/>
    <circle class="hat-pom" cx="40" cy="6" r="5"/>
  </svg>`;
}

function holidayGarlandSvg() {
  return `<svg class="nav-garland" viewBox="0 0 1440 38" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path class="garland-wire" d="M0 5C120 28 240 28 360 6s240-22 360 0 240 22 360 0 240-22 360 0"/>
    <path class="garland-pine" d="M72 17l-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11m166 12-15-9m15 9-5-15m5 15 14-11"/>
    <g class="garland-lights"><circle cx="142" cy="18" r="4"/><circle cx="290" cy="18" r="4"/><circle cx="438" cy="12" r="4"/><circle cx="586" cy="7" r="4"/><circle cx="734" cy="7" r="4"/><circle cx="882" cy="12" r="4"/><circle cx="1030" cy="18" r="4"/><circle cx="1178" cy="18" r="4"/><circle cx="1326" cy="12" r="4"/></g>
  </svg>`;
}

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
  return `${textureStyle} featuring ${displayPackName(tags.char || pack.name)}. ${playStyle} ${editionSupport}`;
}

function menuMarkup() {
  return `<a class="skip-link" href="#main">Skip to content</a>
    <header class="top-nav">
      <a class="brand" href="index.html" aria-label="Misumeh home">MISU<span class="brand-mark">MEH</span>${santaHatSvg()}</a>
      ${holidayGarlandSvg()}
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
      <div class="footer-brand"><h2>MISU<span class="brand-mark">MEH</span>${santaHatSvg()}</h2><p>Built by Misumeh for anime fans who want their favorites in Minecraft.</p></div>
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
    <svg class="media-fallback-tree" viewBox="0 0 48 56" focusable="false"><path d="m24 2-10 14h6L8 30h9L4 44h40L31 30h9L28 16h6z"/><path class="fallback-trunk" d="M21 42h6v12h-6z"/><circle class="fallback-bauble" cx="24" cy="12" r="2"/><circle class="fallback-bauble-red" cx="17" cy="31" r="2.5"/><circle class="fallback-bauble-gold" cx="31" cy="38" r="2"/></svg>
    <span class="media-fallback-content"><strong>${html(displayPackName(pack.name))}</strong><span>${html(origin)} · ${html(resolution)}</span><small class="media-fallback-status">${html(status)}</small></span>
  </span>`;
}

function recommendationsMarkup(packs, current) {
  if (packs.length < 2) return '<p class="empty-state">More texture packs are on the way.</p>';
  const currentIndex = packs.findIndex(item => String(item.id) === String(current.id));
  const recommendations = Array.from({ length: Math.min(4, packs.length - 1) }, (_, index) => packs[(currentIndex + index + 1) % packs.length]);
  return recommendations.map((pack, index) => {
    const image = safeHttps(pack.thumb);
    const displayName = displayPackName(pack.name) || 'Untitled pack';
    return `<a class="rec-card" href="pack.html?id=${encodeURIComponent(pack.id)}">
      ${image ? `<div class="rec-thumb-frame media-pending"><img class="rec-thumb" src="${html(image)}" alt="${html(displayName)} pack preview" loading="eager" decoding="async" fetchpriority="${index < 2 ? 'high' : 'auto'}">${artworkFallback(pack)}</div>` : `<div class="rec-thumb-frame media-missing" role="img" aria-label="Preview unavailable">${artworkFallback(pack, 'Artwork unavailable')}</div>`}
      <div class="rec-info"><span>${html(pack.tags?.origin || 'Texture pack')}</span><h3>${html(displayName)}</h3>${isChristmasEdition(pack) ? christmasEditionTag() : ''}</div>
    </a>`;
  }).join('');
}

function renderPack(pack, packs) {
  const content = document.getElementById('content');
  const holidayEdition = pack.holidayEdition === true;
  const christmasEdition = isChristmasEdition(pack);
  const displayName = displayPackName(pack.name) || 'Untitled pack';
  document.body.classList.toggle('christmas-pack-page', christmasEdition);
  content.dataset.holidayEdition = String(holidayEdition);
  content.dataset.christmasEdition = String(christmasEdition);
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
    .map(([label, value]) => `<div class="feature-card"><label>${html(label)}</label><p>${html(label === 'Character' ? displayPackName(value) : value)}</p></div>`)
    .join('');
  const freeDownloads = [
    downloadLink('Java Legacy 1.8', links.j189, 'free-download'),
    downloadLink('Bedrock', links.bedrock, 'free-download')
  ].filter(Boolean).join('');
  const supporterDownloads = [
    downloadLink('Java Modern', links.j121, 'patreon-only'),
    downloadLink('18+ Edition', links.nsfw, 'patreon-only nsfw')
  ].filter(Boolean).join('');
  const freeSummary = 'Choose a free edition below.';
  const compatibilityMarkup = compatibleEditions.map(edition => `<span class="compatibility-badge">Minecraft ${edition}</span>`).join('');
  const memberURL = 'https://www.patreon.com/cw/MisuPacks';
  const supporterBenefits = [
    ...(links.j121 ? ['Java Modern member edition.'] : []),
    ...(links.nsfw ? ['18+ NSFW edition · unlock with Nightly Gold Credits.'] : [])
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
  const previewMarkup = videoID
    ? `<div class="youtube-preview${imageURL ? ' media-pending' : ' media-missing'}" data-video-id="${html(videoID)}">
        ${imageURL ? `<img class="youtube-poster" src="${html(imageURL)}" alt="${html(displayName)} video preview poster" fetchpriority="high" decoding="async">${artworkFallback(pack, 'Video preview')}` : artworkFallback(pack, 'Poster unavailable')}
        <button class="youtube-play" type="button" aria-label="Play ${html(displayName)} video preview"></button>
      </div>`
    : imageURL
      ? `<div class="detail-preview media-pending"><img src="${html(imageURL)}" alt="${html(displayName)} texture pack preview" fetchpriority="high" decoding="async">${artworkFallback(pack)}</div>`
      : `<div class="detail-preview media-missing" role="img" aria-label="Preview unavailable">${artworkFallback(pack, 'Artwork unavailable')}</div>`;
  const freeSection = freeDownloads ? `<section class="download-group download-group-free" id="free-downloads" aria-labelledby="free-download-title">
    <div class="download-group-heading"><h3 id="free-download-title">Free download</h3><p>${html(freeSummary)}</p></div>
    <div class="download-group-links">${freeDownloads}</div>
  </section>` : '';
  const supporterSection = supporterDownloads ? `<section class="download-group download-group-supporter" aria-labelledby="supporter-download-title">
    <div class="download-group-heading"><h3 id="supporter-download-title">Member editions</h3><p>${html(supporterSummary)}</p></div>
    <div class="download-group-links">${supporterDownloads}</div>
  </section>` : '';

  document.title = `${displayName} — Misumeh Holiday Edition`;
  content.innerHTML = `${menuMarkup()}
    <header class="detail-hero${imageURL ? ' media-pending' : ' media-missing'}${christmasEdition ? ' detail-hero-christmas' : ''}">
      <div class="holiday-snowfall" aria-hidden="true"></div>
      ${imageURL ? `<img src="${html(imageURL)}" alt="" fetchpriority="high">` : ''}
      <div class="page-wrapper"><div class="detail-title-meta"><p class="eyebrow">${html(tags.origin || 'Texture pack')}</p></div><h1>${html(displayName)}</h1>${christmasEdition ? christmasEditionTag('holiday-edition-tag detail-christmas-tag') : ''}<p class="hero-desc">${html(packSummary(pack, tags, compatibleEditions))}</p></div>
    </header>
    <main id="main" class="page-wrapper">
      <div class="detail-layout">
        <section aria-label="Pack preview and details">
          ${previewMarkup}
          <div class="feature-row">${features || '<p class="empty-state">Pack details are not available.</p>'}</div>
        </section>
        <aside class="sidebar" aria-label="Download options">
          <div class="db-card" id="downloads"><div class="db-header"><h2>Choose your access</h2><p>Free downloads and member editions, where available.</p></div>
            ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
            <div class="dl-list">${freeSection}${supporterSection}
              ${!freeDownloads && !supporterDownloads ? '<p class="empty-state">Downloads are not available yet.</p>' : ''}
            </div>
            <section class="access-upgrade" aria-labelledby="nightly-access-title">
              <h3 id="nightly-access-title">Nightly · $19.99/month</h3>
              <ul class="access-features"><li>3 Gold Credits/month ($30–$40 shop value)</li><li>Permanently unlock any 3 NSFW packs from the shop</li><li>Modern: organized 60+ SFW MediaFire/Drive folder · 1.21/26.1 updates</li><li>Unreleased Bachira Meguru + exclusive Sky Overlays · Discord perks</li></ul>
              <a class="membership-cta" href="${memberURL}" target="_blank" rel="noopener noreferrer">Join Nightly ↗</a>
              <a class="tiers-link" href="index.html#membership">View all membership tiers</a>
            </section>
            ${hasFreeDownload && hasPatreonAccess ? `<div class="post-download-banner" id="postDownloadBanner" role="status" aria-live="polite" hidden>
              <button class="post-download-close" id="postDownloadClose" type="button" aria-label="Dismiss supporter information">×</button>
              <p><strong>Free download opened.</strong> Nightly includes 3 monthly Gold Credits for any 3 NSFW packs from the shop.</p>
              <a href="${memberURL}" target="_blank" rel="noopener noreferrer">Join Nightly ↗</a>
            </div>` : ''}
          </div>
        </aside>
      </div>
      <section class="recs-section" aria-labelledby="more-packs"><div class="recs-header"><h2 id="more-packs">More character packs</h2></div><div class="recs-grid">${recommendationsMarkup(packs, pack)}</div></section>
      ${faqMarkup}
      <section class="membership detail-membership" id="membership"><div class="membership-intro"><div><p class="section-label">Made with your support</p><h2>Keep the packs coming.</h2></div><p>Explore Modern, Classics, and Nightly membership benefits.</p></div><a class="button-primary" href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Compare membership tiers ↗</a></section>
    </main>
    <aside class="mobile-convert" aria-label="Get this texture pack">
      ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
      <p class="mobile-convert-copy">Nightly · $19.99/mo · 3 Gold Credits/mo ($30–$40 shop value) · permanently unlock any 3 NSFW packs from the shop + Modern perks</p>
      <div class="mobile-actions">
        <a class="cta-main" href="${memberURL}" target="_blank" rel="noopener noreferrer">Upgrade to Nightly ↗</a>
        <a class="mobile-free-link" href="${hasFreeDownload ? '#free-downloads' : '#downloads'}">${hasFreeDownload ? 'Free download' : 'Download options'}</a>
      </div>
      <a class="mobile-tier-link" href="index.html#membership">View all membership tiers</a>
    </aside>${footerMarkup()}`;

  document.querySelectorAll('.detail-hero > img, .detail-preview img, .youtube-poster, .rec-thumb-frame img').forEach(image => {
    watchImage(image, image.parentElement);
  });

  document.querySelector('.youtube-play')?.addEventListener('click', event => {
    const frame = event.currentTarget.closest('.youtube-preview');
    const videoID = frame.dataset.videoId;
    const poster = frame.querySelector('.youtube-poster');
    if (poster) setImageState(poster, frame, 'media-loaded');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoID)}?rel=0&playsinline=1&autoplay=1`;
    iframe.title = `${displayName} YouTube preview`;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
    frame.classList.remove('media-pending', 'media-missing', 'media-delayed');
    frame.classList.add('media-loaded');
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
