const html = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

const safeHttps = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
};

function menuMarkup() {
  return `<a class="skip-link" href="#main">Skip to content</a>
    <header class="top-nav">
      <a class="brand" href="index.html" aria-label="Misumeh home">MISU<span class="brand-mark">MEH</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="nav-actions" aria-label="Main navigation">
        <a class="back-link" href="index.html">← &nbsp;All packs</a>
        <a class="nav-cta" href="#downloads">Free &amp; supporter options</a>
        <a class="icon-link" href="https://discord.gg/BGB66CWGnj" target="_blank" rel="noopener noreferrer" aria-label="Join Discord"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 5.3a18 18 0 0 0-4.4-1.4l-.6 1.2a16 16 0 0 0-5.4 0l-.6-1.2a18 18 0 0 0-4.4 1.4C1.5 9.4.7 13.4 1.1 17.4a18 18 0 0 0 5.4 2.7l1.2-2a11 11 0 0 1-1.9-.9l.5-.4a12 12 0 0 0 11.4 0l.5.4a11 11 0 0 1-1.9.9l1.2 2a18 18 0 0 0 5.4-2.7c.5-4.7-.8-8.7-3.2-12.1ZM8.7 14.8c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm6.6 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg></a>
        <a class="icon-link" href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer" aria-label="Visit Patreon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.8 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM3 2.5h3.5v19H3z"/></svg></a>
      </nav>
    </header>`;
}

function footerMarkup() {
  return `<footer class="footer"><div class="page-wrapper">
    <div class="footer-content">
      <div class="footer-brand"><h2>MISU<span class="brand-mark">MEH</span></h2><p>Anime-inspired texture packs for Minecraft, made to bring your favorite worlds into the game.</p></div>
      <div class="footer-links">
        <div class="footer-section"><h3>Explore</h3><ul><li><a href="index.html#gallery">Browse the archive</a></li><li><a href="index.html#membership">Membership</a></li><li><a href="https://discord.gg/BGB66CWGnj" target="_blank" rel="noopener noreferrer">Discord community</a></li><li><a href="https://www.youtube.com/@MisuPacks" target="_blank" rel="noopener noreferrer">YouTube previews</a></li></ul></div>
        <div class="footer-section"><h3>Information</h3><ul><li><a href="terms.html">Terms of service</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Creator updates on Patreon</a></li></ul></div>
      </div>
    </div>
    <div class="footer-bottom"><p>© 2026 Misumeh. All rights reserved.</p><p>Independent Minecraft resource pack archive.</p></div>
  </div></footer>`;
}

function downloadLink(label, detail, url, className = '') {
  const safeURL = safeHttps(url);
  if (!safeURL) return '';
  return `<a class="dl-slot ${className}" href="${html(safeURL)}" target="_blank" rel="noopener noreferrer">
    <span class="slot-meta"><span>${label}</span><small>${detail}</small></span><span class="slot-arrow" aria-hidden="true">↗</span>
  </a>`;
}

function recommendationsMarkup(packs, current) {
  if (packs.length < 2) return '<p class="empty-state">More texture packs are on the way.</p>';
  const currentIndex = packs.findIndex(item => String(item.id) === String(current.id));
  const recommendations = Array.from({ length: Math.min(4, packs.length - 1) }, (_, index) => packs[(currentIndex + index + 1) % packs.length]);
  return recommendations.map(pack => {
    const image = safeHttps(pack.thumb);
    return `<a class="rec-card" href="pack.html?id=${encodeURIComponent(pack.id)}">
      ${image ? `<img class="rec-thumb" src="${html(image)}" alt="${html(pack.name)} pack preview" loading="lazy">` : '<div class="rec-thumb" aria-hidden="true"></div>'}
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
  const tierBadges = [
    hasFreeDownload
      ? '<span class="tier-badge tier-free">Free (Ad-Supported)</span>'
      : '<span class="tier-badge tier-patreon">Patreon Exclusive</span>',
    hasFreeDownload && hasPatreonAccess
      ? '<span class="tier-badge tier-patreon">Patreon Exclusive</span>'
      : ''
  ].join('');
  const features = [['Series', tags.origin], ['Palette', tags.color], ['Resolution', tags.res], ['Character', tags.char]]
    .filter(([, value]) => value)
    .map(([label, value]) => `<div class="feature-card"><label>${html(label)}</label><p>${html(value)}</p></div>`)
    .join('');
  const downloads = [
    downloadLink('Free Download · Java Legacy 1.8', 'Ad-supported link opens in a new tab', links.j189, 'free-download'),
    downloadLink('Patreon Exclusive · Java Modern', 'Supporter access via Patreon', links.j121, 'patreon-only'),
    downloadLink('Free Download · Bedrock', 'Ad-supported link opens in a new tab', links.bedrock, 'free-download'),
    downloadLink('Patreon Exclusive · 18+ Pack', 'Adults 18+ · supporter access', links.nsfw, 'patreon-only nsfw')
  ].filter(Boolean).join('');
  const compatibleEditions = [
    ...(links.j189 || links.j121 ? ['Minecraft Java'] : []),
    ...(links.bedrock ? ['Minecraft Bedrock'] : [])
  ];
  const compatibilityMarkup = compatibleEditions.map(edition => `<span class="compatibility-badge">${edition}</span>`).join('');
  const memberURL = safeHttps(links.nsfw) || safeHttps(links.j121) || 'https://www.patreon.com/cw/MisuPacks';
  const memberLabel = links.nsfw ? 'Unlock Full +18 Pack on Patreon ↗' : 'Get Instant Access via Patreon ↗';
  const primaryURL = hasPatreonAccess ? memberURL : safeHttps(links.j189) || safeHttps(links.bedrock);
  const primaryLabel = hasPatreonAccess ? memberLabel : 'Download Free Pack ↗';
  const reassurance = hasPatreonAccess
    ? 'Supporter editions open on Patreon. Free ad-supported downloads are listed below.'
    : 'Free ad-supported download link opens in a new tab.';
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

  document.title = `${pack.name} — Misumeh`;
  document.getElementById('content').innerHTML = `${menuMarkup()}
    <header class="detail-hero">
      ${imageURL ? `<img src="${html(imageURL)}" alt="" fetchpriority="high">` : ''}
      <div class="detail-tier-badges" aria-label="Pack access options">${tierBadges}</div>
      <div class="page-wrapper"><p class="eyebrow">${html(tags.origin || 'Texture pack')}</p><h1>${html(pack.name)}</h1><p class="hero-desc">${html(pack.desc || 'An anime-inspired texture pack for Minecraft.')}</p></div>
    </header>
    <main id="main" class="page-wrapper">
      <div class="detail-layout">
        <section aria-label="Pack preview and details">
          ${videoID ? `<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/${videoID}?rel=0&modestbranding=1" title="${html(pack.name)} Minecraft texture pack preview" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>` : '<p class="empty-state">Preview video unavailable.</p>'}
          <div class="feature-row">${features || '<p class="empty-state">Pack details are not available.</p>'}</div>
        </section>
        <aside class="sidebar" aria-label="Download options">
          <div class="db-card" id="downloads"><div class="db-header"><h2>Free and supporter editions</h2><p>Free links are ad-supported and open in a new tab. Patreon editions require supporter access.</p></div>
            ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
            ${primaryURL ? `<a class="cta-main" href="${html(primaryURL)}" target="_blank" rel="noopener noreferrer">${primaryLabel}</a>` : ''}
            <p class="cta-reassurance">${reassurance}</p>
            <div class="dl-list">${downloads || '<p class="empty-state">Downloads are not available yet.</p>'}</div>
            ${hasFreeDownload && hasPatreonAccess ? `<div class="post-download-banner" id="postDownloadBanner" role="status" aria-live="polite" hidden>
              <button class="post-download-close" id="postDownloadClose" type="button" aria-label="Dismiss supporter information">×</button>
              <p><strong>Free download link opened in a new tab.</strong> Supporters also get modern-version updates and exclusive Minecraft anime packs.</p>
              <a href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">See Patreon supporter options ↗</a>
            </div>` : ''}
          </div>
        </aside>
      </div>
      <section class="recs-section" aria-labelledby="more-packs"><div class="recs-header"><h2 id="more-packs">Keep exploring</h2></div><div class="recs-grid">${recommendationsMarkup(packs, pack)}</div></section>
      ${faqMarkup}
      <section class="membership detail-membership" id="membership"><div class="membership-intro"><div><p class="section-label">Support the creator</p><h2>More packs. Fewer steps.</h2></div><p>Join the Misumeh community for direct downloads, new releases, and a growing library of anime-inspired Minecraft textures.</p></div><a class="button-primary" href="https://www.patreon.com/cw/MisuPacks" target="_blank" rel="noopener noreferrer">Explore membership ↗</a></section>
    </main>
    <aside class="mobile-convert" aria-label="Get this texture pack">
      ${compatibilityMarkup ? `<div class="compatibility-row" aria-label="Available editions">${compatibilityMarkup}</div>` : ''}
      <div class="mobile-actions">
        ${primaryURL ? `<a class="cta-main" href="${html(primaryURL)}" target="_blank" rel="noopener noreferrer">${primaryLabel}</a>` : ''}
        ${hasFreeDownload && hasPatreonAccess ? '<a class="mobile-free-link" href="#downloads">Free download</a>' : ''}
      </div>
    </aside>${footerMarkup()}`;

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
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      nav.classList.remove('nav-open');
      button.setAttribute('aria-expanded', 'false');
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
