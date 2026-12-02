const catalog = {
  packs: [],
  nsfwOnly: false,
  holidayOnly: false,
  visibleCount: 9,
  query: '',
  featuredId: null
};
const imageLoadTimers = new WeakMap();

const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const displayPackName = value => String(value || '').replace(/\s*\(Christmas\)/gi, '').trim();
const isChristmasEdition = pack => pack.holidayEdition === true || /\(Christmas\)/i.test(String(pack.name || ''));
const christmasEditionTag = () => '<span class="holiday-edition-tag"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5v13M2.4 4.25l11.2 7.5M13.6 4.25l-11.2 7.5M5.7 2.8 8 4.1l2.3-1.3M5.7 13.2 8 11.9l2.3 1.3M2.9 7.1 3 9.8l-2.1 1.4M13.1 7.1 13 9.8l2.1 1.4"/></svg>Christmas Edition</span>';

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
  } else if (image.complete && image.loading !== 'lazy') {
    setImageState(image, frame, 'media-missing', 'Artwork unavailable');
  }
}

function beginImageLoad(image, frame) {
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

function artworkFallback(pack, status = 'Loading artwork…') {
  const origin = pack.tags?.origin || 'Misumeh texture pack';
  const resolution = pack.tags?.res || 'Character edition';
  return `<span class="media-fallback" aria-hidden="true">
    <span class="media-fallback-mark">M</span>
    <svg class="media-fallback-tree" viewBox="0 0 48 56" focusable="false"><path d="m24 2-10 14h6L8 30h9L4 44h40L31 30h9L28 16h6z"/><path class="fallback-trunk" d="M21 42h6v12h-6z"/><circle class="fallback-bauble" cx="24" cy="12" r="2"/><circle class="fallback-bauble-red" cx="17" cy="31" r="2.5"/><circle class="fallback-bauble-gold" cx="31" cy="38" r="2"/></svg>
    <span class="media-fallback-content"><strong>${escapeHTML(displayPackName(pack.name))}</strong><span>${escapeHTML(origin)} · ${escapeHTML(resolution)}</span><small class="media-fallback-status">${escapeHTML(status)}</small></span>
  </span>`;
}

function isSafeImageURL(value) {
  try { return new URL(value, window.location.href).protocol === 'https:'; }
  catch { return false; }
}

function setMenu(open) {
  const nav = document.querySelector('.top-nav');
  const button = document.querySelector('.nav-toggle');
  if (!nav || !button) return;
  nav.classList.toggle('nav-open', open);
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  button.innerHTML = open
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
}

function toggleNSFW() {
  catalog.nsfwOnly = !catalog.nsfwOnly;
  const button = document.getElementById('nsfwToggle');
  button.setAttribute('aria-pressed', String(catalog.nsfwOnly));
  button.querySelector('.nsfw-label').textContent = catalog.nsfwOnly ? 'NSFW only' : 'NSFW packs';
  catalog.visibleCount = 9;
  renderCatalog();
}

function toggleHoliday() {
  catalog.holidayOnly = !catalog.holidayOnly;
  const button = document.getElementById('holidayToggle');
  button.setAttribute('aria-pressed', String(catalog.holidayOnly));
  button.querySelector('.holiday-label').textContent = catalog.holidayOnly ? 'Holiday only' : 'Holiday packs';
  catalog.visibleCount = 9;
  renderCatalog();
}

function filteredPacks() {
  const query = catalog.query.trim().toLocaleLowerCase();
  return catalog.packs.filter(pack => {
    const tags = pack.tags || {};
    const values = [pack.name, pack.id, ...Object.values(tags)].map(value => String(value || '').toLocaleLowerCase());
    return (!query || values.some(value => value.includes(query)))
      && (!catalog.nsfwOnly || Boolean(pack.links?.nsfw))
      && (!catalog.holidayOnly || pack.holidayEdition === true);
  });
}

function renderCatalog() {
  const grid = document.getElementById('discoveryGrid');
  const count = document.getElementById('resultCount');
  const loadMore = document.getElementById('loadMoreBtn');
  grid.querySelectorAll('.pack-viz img').forEach(image => {
    const timer = imageLoadTimers.get(image);
    if (timer) window.clearTimeout(timer);
    imageLoadTimers.delete(image);
  });
  const matches = filteredPacks();
  const visible = matches.slice(0, catalog.visibleCount);

  count.textContent = `${matches.length} ${matches.length === 1 ? 'pack' : 'packs'}`;
  loadMore.hidden = matches.length <= catalog.visibleCount;

  if (!visible.length) {
    grid.innerHTML = '<p class="empty-state">No packs match that search. Try another character, series, or resolution.</p>';
    return;
  }

  grid.innerHTML = visible.map((pack, itemIndex) => {
    const tags = pack.tags || {};
    const holidayEdition = pack.holidayEdition === true;
    const christmasEdition = isChristmasEdition(pack);
    const displayName = displayPackName(pack.name) || 'Untitled pack';
    const image = isSafeImageURL(pack.thumb) ? escapeHTML(pack.thumb) : '';
    const resolution = tags.res || 'Texture pack';
    const editions = [
      ...(pack.links?.j189 || pack.links?.j121 ? ['Java'] : []),
      ...(pack.links?.bedrock ? ['Bedrock'] : [])
    ].join(' + ') || 'Edition details soon';
    const hasFreeDownload = Boolean(pack.links?.j189 || pack.links?.bedrock);
    const hasPatreonAccess = Boolean(pack.links?.j121 || pack.links?.nsfw);
    const access = pack.links?.nsfw
      ? hasFreeDownload ? 'Free SFW · 18+ member' : 'Member 18+ edition'
      : hasFreeDownload && hasPatreonAccess
        ? 'Free SFW · member edition'
      : hasFreeDownload ? 'Free SFW edition' : 'Member edition';
    const detailURL = `pack.html?id=${encodeURIComponent(pack.id)}`;
    return `<article class="pack-item${holidayEdition ? ' pack-item-holiday' : ''}">
      <a class="pack-card-link" href="${detailURL}" aria-label="Open ${escapeHTML(displayName)} pack details">
        <div class="pack-artwork">
          ${image ? `<div class="pack-viz media-pending">
          <img src="${image}" alt="${escapeHTML(displayName)} texture pack preview" loading="${itemIndex < 9 ? 'eager' : 'lazy'}" fetchpriority="${itemIndex < 3 ? 'high' : 'auto'}" decoding="async">
          ${artworkFallback(pack)}
          </div>` : `<div class="pack-viz media-missing">${artworkFallback(pack, 'Artwork unavailable')}</div>`}
        </div>
        <div class="pack-meta">
          <div class="pack-title"><span>${escapeHTML(tags.origin || 'Original pack')}</span><h3>${escapeHTML(displayName)}</h3>${christmasEdition ? christmasEditionTag() : ''}</div>
          <div class="pack-tags"><p>${escapeHTML(resolution)} · ${escapeHTML(editions)}</p><p>${escapeHTML(access)}</p><span class="pack-arrow">See editions ↗</span></div>
        </div>
      </a>
      ${holidayEdition ? '<svg class="pack-holiday-hat" viewBox="0 0 52 38" aria-hidden="true" focusable="false"><path class="hat-shadow" d="M5 27C9 15 22 6 37 6l8 18c-10-3-24 0-37 7-4 2-6-1-3-4Z"/><path class="hat-red" d="M7 25C11 13 23 5 38 6c-4 8-2 14 7 18-11-2-24 1-37 7-4 1-5-2-1-6Z"/><path class="hat-fur" d="M5 27c12-6 28-8 40-3l2 7c-13-4-27-2-39 4-4 1-6-5-3-8Z"/><circle class="hat-pom" cx="40" cy="6" r="5"/></svg>' : ''}
    </article>`;
  }).join('');

  grid.querySelectorAll('.pack-viz img').forEach(image => {
    const frame = image.closest('.pack-viz');
    beginImageLoad(image, frame);
    watchImage(image, frame);
  });
}

async function initCatalog() {
  const grid = document.getElementById('discoveryGrid');
  try {
    const response = await fetch('packs.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    const packs = await response.json();
    if (!Array.isArray(packs)) throw new Error('Catalog data is not a list');

    catalog.packs = packs.filter(pack => pack && pack.name && pack.id);
    const uniqueCharacters = new Set(catalog.packs.map(pack => pack.tags?.char).filter(Boolean));
    document.getElementById('packsTotal').textContent = catalog.packs.length;
    document.getElementById('charTotal').textContent = uniqueCharacters.size;

    const featured = catalog.packs.find(pack => pack.id === 'Hayase Nagatoro Christmas' && isSafeImageURL(pack.thumb));
    if (featured) {
      catalog.featuredId = featured.id;
      const heroImage = document.getElementById('heroImage');
      const heroFrame = heroImage.closest('.hero-art');
      beginImageLoad(heroImage, heroFrame);
      heroImage.src = featured.thumb;
      if (heroImage.complete && heroImage.naturalWidth > 0) setImageState(heroImage, heroFrame, 'media-loaded');
      heroImage.alt = `${featured.name} pack preview`;
      document.getElementById('heroFeatureName').textContent = featured.name;
      document.getElementById('heroFeatureOrigin').textContent = featured.tags?.origin || 'Featured pack';
      document.getElementById('heroFeatureLink').href = `pack.html?id=${encodeURIComponent(featured.id)}`;
    }
    renderCatalog();
  } catch (error) {
    console.error('Unable to load pack catalog:', error);
    grid.innerHTML = '<p class="error-state">The catalog could not be loaded. Please refresh the page to try again.</p>';
    document.getElementById('resultCount').textContent = 'Catalog unavailable';
  }
}

document.getElementById('searchInput').addEventListener('input', event => {
  catalog.query = event.currentTarget.value;
  catalog.visibleCount = 9;
  renderCatalog();
});
document.getElementById('nsfwToggle').addEventListener('click', toggleNSFW);
document.getElementById('holidayToggle').addEventListener('click', toggleHoliday);
document.getElementById('loadMoreBtn').addEventListener('click', () => {
  catalog.visibleCount += 9;
  renderCatalog();
});
watchImage(document.getElementById('heroImage'), document.querySelector('.hero-art'));
document.querySelector('.nav-toggle').addEventListener('click', () => {
  const isOpen = document.querySelector('.top-nav').classList.contains('nav-open');
  setMenu(!isOpen);
});
document.querySelectorAll('.nav-actions a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setMenu(false);
});

initCatalog();
