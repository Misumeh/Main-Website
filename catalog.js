const catalog = {
  packs: [],
  nsfwOnly: false,
  visibleCount: 9,
  query: '',
  featuredId: null,
  visiblePacks: [],
  previewIndex: 0
};
const imageLoadTimers = new WeakMap();

const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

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
  if (frame.matches('.preview-trigger')) {
    const name = image.alt.replace(/ texture pack preview$/, '');
    frame.disabled = state === 'media-missing';
    frame.setAttribute('aria-label', state === 'media-missing' ? 'Preview unavailable' : `Quick preview: ${name}`);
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
    <span class="media-fallback-content"><strong>${escapeHTML(pack.name)}</strong><span>${escapeHTML(origin)} · ${escapeHTML(resolution)}</span><small class="media-fallback-status">${escapeHTML(status)}</small></span>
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

function filteredPacks() {
  const query = catalog.query.trim().toLocaleLowerCase();
  return catalog.packs.filter(pack => {
    const tags = pack.tags || {};
    const values = [pack.name, pack.id, ...Object.values(tags)].map(value => String(value || '').toLocaleLowerCase());
    return (!query || values.some(value => value.includes(query))) && (!catalog.nsfwOnly || Boolean(pack.links?.nsfw));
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
  catalog.visiblePacks = visible.filter(pack => isSafeImageURL(pack.thumb));

  count.textContent = `${matches.length} ${matches.length === 1 ? 'pack' : 'packs'}`;
  loadMore.hidden = matches.length <= catalog.visibleCount;

  if (!visible.length) {
    grid.innerHTML = '<p class="empty-state">No packs match that search. Try another character, series, or resolution.</p>';
    return;
  }

  grid.innerHTML = visible.map(pack => {
    const tags = pack.tags || {};
    const image = isSafeImageURL(pack.thumb) ? escapeHTML(pack.thumb) : '';
    const resolution = tags.res || 'Texture pack';
    const editions = [
      ...(pack.links?.j189 || pack.links?.j121 ? ['Java'] : []),
      ...(pack.links?.bedrock ? ['Bedrock'] : [])
    ].join(' + ') || 'Edition details soon';
    const hasFreeDownload = Boolean(pack.links?.j189 || pack.links?.bedrock);
    const hasPatreonAccess = Boolean(pack.links?.j121 || pack.links?.nsfw);
    const access = pack.links?.nsfw
      ? hasFreeDownload ? 'Free + Nightly 18+' : 'Nightly · free 18+'
      : hasFreeDownload && hasPatreonAccess
        ? 'Free + member'
      : hasFreeDownload ? 'Free · ad-supported' : 'Member edition';
    const previewIndex = catalog.visiblePacks.findIndex(item => String(item.id) === String(pack.id));
    return `<article class="pack-item">
      ${image ? `<button class="preview-trigger pack-viz media-pending" type="button" data-preview-index="${previewIndex}" aria-label="Quick preview: ${escapeHTML(pack.name)}">
        <img src="${image}" alt="${escapeHTML(pack.name)} texture pack preview" loading="lazy" decoding="async">
        ${artworkFallback(pack)}
      </button>` : `<div class="pack-viz media-missing" role="img" aria-label="Preview unavailable">${artworkFallback(pack, 'Artwork unavailable')}</div>`}
      <div class="pack-meta">
        <div class="pack-title"><span>${escapeHTML(tags.origin || 'Original pack')}</span><h3><a class="pack-detail-link" href="pack.html?id=${encodeURIComponent(pack.id)}">${escapeHTML(pack.name || 'Untitled pack')}</a></h3></div>
        <div class="pack-tags"><p>${escapeHTML(resolution)} · ${escapeHTML(editions)}</p><p>${escapeHTML(access)}</p><a class="pack-arrow" href="pack.html?id=${encodeURIComponent(pack.id)}" aria-label="See downloads for ${escapeHTML(pack.name)}">See editions ↗</a></div>
      </div>
    </article>`;
  }).join('');

  grid.querySelectorAll('.pack-viz img').forEach(image => {
    const frame = image.closest('.pack-viz');
    beginImageLoad(image, frame);
    watchImage(image, frame);
  });
}

function showPreview(index) {
  const packs = catalog.visiblePacks;
  if (!packs.length) return;
  catalog.previewIndex = (index + packs.length) % packs.length;
  const pack = packs[catalog.previewIndex];
  const dialog = document.getElementById('previewDialog');
  const image = document.getElementById('previewImage');
  const frame = image.closest('.preview-image-wrap');
  beginImageLoad(image, frame);
  image.src = pack.thumb;
  if (image.complete && image.naturalWidth > 0) setImageState(image, frame, 'media-loaded');
  image.alt = `${pack.name} Minecraft texture pack preview`;
  document.getElementById('previewTitle').textContent = pack.name;
  document.getElementById('previewOrigin').textContent = [pack.tags?.origin, pack.tags?.res].filter(Boolean).join(' · ');
  document.getElementById('previewPackLink').href = `pack.html?id=${encodeURIComponent(pack.id)}`;
  document.getElementById('previewPrevious').disabled = packs.length < 2;
  document.getElementById('previewNext').disabled = packs.length < 2;
  if (!dialog.open) dialog.showModal();
}

function stepPreview(direction) {
  showPreview(catalog.previewIndex + direction);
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

    const featured = catalog.packs.find(pack => isSafeImageURL(pack.thumb));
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
document.getElementById('loadMoreBtn').addEventListener('click', () => {
  catalog.visibleCount += 9;
  renderCatalog();
});
document.getElementById('discoveryGrid').addEventListener('click', event => {
  const trigger = event.target.closest('.preview-trigger');
  if (trigger) showPreview(Number(trigger.dataset.previewIndex));
});
document.getElementById('previewClose').addEventListener('click', () => document.getElementById('previewDialog').close());
document.getElementById('previewPrevious').addEventListener('click', () => stepPreview(-1));
document.getElementById('previewNext').addEventListener('click', () => stepPreview(1));
document.getElementById('previewDialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
watchImage(document.getElementById('heroImage'), document.querySelector('.hero-art'));
watchImage(document.getElementById('previewImage'), document.querySelector('.preview-image-wrap'));
document.querySelector('.nav-toggle').addEventListener('click', () => {
  const isOpen = document.querySelector('.top-nav').classList.contains('nav-open');
  setMenu(!isOpen);
});
document.querySelectorAll('.nav-actions a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setMenu(false);
  if (document.getElementById('previewDialog').open && event.key === 'ArrowLeft') stepPreview(-1);
  if (document.getElementById('previewDialog').open && event.key === 'ArrowRight') stepPreview(1);
});

initCatalog();
