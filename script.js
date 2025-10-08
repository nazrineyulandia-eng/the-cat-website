const generateBtn = document.getElementById('generateBtn');
const catImage = document.getElementById('catImage');
const catFact = document.getElementById('catFact');
let downloadBtn = document.getElementById('downloadBtn');
// theme toggle removed
const breedSearch = document.getElementById('breedSearch');
const searchRow = document.querySelector('.search-row');
const breedsList = document.getElementById('breedsList');
const breedSearchBtn = document.getElementById('breedSearchBtn');
const breedCard = document.getElementById('breedCard');
const breedTitle = document.getElementById('breedTitle');
const breedMainImage = document.getElementById('breedMainImage');
const breedDesc = document.getElementById('breedDesc');
const breedMeta = document.getElementById('breedMeta');
const breedWiki = document.getElementById('breedWiki');
const breedDots = document.getElementById('breedDots');
let breeds = [];
let currentBreedImages = []; // array of { url, breeds }
let currentImageIndex = 0;
// Breed slideshow
let breedSlideshowInterval = null;
let breedSlideshowIndex = 0;
const BREED_SLIDE_DELAY = 4000; // ms per breed image

function normalizeText(s) {
  if (!s) return '';
  try {
    // remove diacritics and normalize case
    return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  } catch (e) {
    return s.toLowerCase();
  }
}

let lastImageUrl = '';

// Autoplay media (GIFs / videos / photos) for Home
let mediaList = [];
let autoplayIntervalId = null;
let autoplayIndex = 0;
const AUTOPLAY_DELAY = 6000; // ms per item

async function fetchRandomMedia(count = 10) {
  try {
    // Request a batch of images/videos/gifs. TheCatAPI may return a mix.
    const resp = await fetch(`https://api.thecatapi.com/v1/images/search?limit=${count}`);
    if (!resp.ok) throw new Error('Failed fetching media');
    const data = await resp.json();
    // map to simple objects
    return data.map(d => ({ url: d.url, mime: d.mime_type || inferMimeFromUrl(d.url) }));
  } catch (e) {
    console.error('fetchRandomMedia error', e);
    return [];
  }
}

function inferMimeFromUrl(url) {
  if (!url) return '';
  const u = url.split('?')[0].toLowerCase();
  if (u.endsWith('.mp4') || u.endsWith('.webm')) return 'video';
  if (u.endsWith('.gif')) return 'gif';
  // default assume image
  return 'image';
}

function clearMediaContainer() {
  const wrap = document.querySelector('.image-wrap');
  if (!wrap) return;
  // remove any video elements
  const vid = wrap.querySelector('video');
  if (vid) {
    try { vid.pause(); } catch (e) { }
    vid.remove();
  }
}

function showMediaAt(index) {
  const wrap = document.querySelector('.image-wrap');
  if (!wrap) return;
  const item = mediaList[index];
  if (!item) return;
  // remove previous video if any
  clearMediaContainer();
  // if media is video
  if (item.mime === 'video' || item.url.match(/\.(mp4|webm)(?:\?|$)/i)) {
    const video = document.createElement('video');
    video.src = item.url;
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.style.width = '100%';
    video.style.height = '100%';
    video.style.objectFit = 'cover';
    video.style.objectPosition = 'center center';
    video.addEventListener('error', () => { /* ignore and continue */ });
    wrap.appendChild(video);
    // also update lastImageUrl for favorites
    lastImageUrl = item.url;
    // ensure any static img element is hidden
    const imgEl = document.getElementById('catImage');
    if (imgEl) imgEl.style.display = 'none';
  } else {
    // show as image (GIF or static)
    const imgEl = document.getElementById('catImage');
    if (imgEl) {
      imgEl.style.display = 'block';
      imgEl.src = item.url;
      imgEl.alt = 'Random cat';
    } else {
      const newImg = document.createElement('img');
      newImg.id = 'catImage';
      newImg.src = item.url;
      newImg.alt = 'Random cat';
      newImg.style.width = '100%';
      newImg.style.height = '100%';
      newImg.style.objectFit = 'cover';
      newImg.style.objectPosition = 'center center';
      wrap.appendChild(newImg);
    }
    lastImageUrl = item.url;
  }
  // update favBtn state
  if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
}

async function startHomeAutoplay() {
  // prevent multiple intervals
  stopHomeAutoplay();
  mediaList = await fetchRandomMedia(12);
  if (!mediaList.length) return;
  autoplayIndex = 0;
  showMediaAt(autoplayIndex);
  autoplayIntervalId = setInterval(() => {
    autoplayIndex = (autoplayIndex + 1) % mediaList.length;
    showMediaAt(autoplayIndex);
  }, AUTOPLAY_DELAY);
}

function stopHomeAutoplay() {
  if (autoplayIntervalId) {
    clearInterval(autoplayIntervalId);
    autoplayIntervalId = null;
  }
  // pause any playing video
  const wrap = document.querySelector('.image-wrap');
  if (!wrap) return;
  const vid = wrap.querySelector('video');
  if (vid) try { vid.pause(); } catch (e) { }
}

// Favorites
const favBtn = document.getElementById('favBtn');
const favoritesSection = document.getElementById('favoritesSection');
const favoritesList = document.getElementById('favoritesList');
let favorites = [];

// Menu elements (three-dots)
const menuBtn = document.getElementById('menuBtn');
const menuDropdown = document.getElementById('menuDropdown');
const menuDownload = document.getElementById('menuDownload');
const menuFav = document.getElementById('menuFav');

// Theme toggle
// theme functions removed

// Favorites functions
function loadFavorites() {
  try {
    favorites = JSON.parse(localStorage.getItem('catFavorites') || '[]');
  } catch (e) {
    favorites = [];
  }
  renderFavorites();
}

function saveFavorites() {
  localStorage.setItem('catFavorites', JSON.stringify(favorites));
}

function renderFavorites() {
  favoritesList.innerHTML = '';
  // Only show the favorites panel when the Favorites tab is active
  const active = document.querySelector('.nav-item.active');
  const isFavTab = active && active.dataset && active.dataset.action === 'favorite';
  if (!favorites.length || !isFavTab) {
    // keep favorites hidden unless user is on the Favorites page
    favoritesSection.classList.add('hidden');
    if (favBtn) favBtn.classList.remove('added');
    // still populate the internal list so it's ready when user opens Favorites
    favorites.forEach((f, idx) => {
      const div = document.createElement('div');
      div.className = 'fav-item';
      div.innerHTML = `
      <button class="fav-remove" data-idx="${idx}" title="Hapus favorit" aria-label="Hapus favorit">✕</button>
      <img src="${f.url}" alt="fav-${idx}" />
      <div class="meta">
      </div>
    `;
      // click image to open detail view (fact + breed info)
      div.querySelector('img').addEventListener('click', () => {
        showDetailFromFavorite(f);
      });
      // remove button
      div.querySelector('.fav-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        const i = Number(e.currentTarget.dataset.idx);
        favorites.splice(i, 1);
        saveFavorites();
        renderFavorites();
      });
      favoritesList.appendChild(div);
    });
    return;
  }
  // If we're on the Favorites tab and have items, show the section
  favoritesSection.classList.remove('hidden');
  favorites.forEach((f, idx) => {
    const div = document.createElement('div');
    div.className = 'fav-item';
    div.innerHTML = `
      <button class="fav-remove" data-idx="${idx}" title="Hapus favorit" aria-label="Hapus favorit">✕</button>
      <img src="${f.url}" alt="fav-${idx}" />
      <div class="meta">
      </div>
    `;
    // click image to open detail view (fact + breed info)
    div.querySelector('img').addEventListener('click', () => {
      showDetailFromFavorite(f);
    });
    // remove button
    div.querySelector('.fav-remove').addEventListener('click', (e) => {
      e.stopPropagation();
      const i = Number(e.currentTarget.dataset.idx);
      favorites.splice(i, 1);
      saveFavorites();
      renderFavorites();
    });
    favoritesList.appendChild(div);
  });
  // update favBtn state
  if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
}

function addOrRemoveFavorite() {
  if (!lastImageUrl) return;
  const exists = favorites.findIndex(f => f.url === lastImageUrl);
  if (exists >= 0) {
    favorites.splice(exists, 1);
  } else {
    // try to grab breed metadata for the currently shown breed image
    let metaBreeds = [];
    const ci = currentBreedImages && currentBreedImages.find(i => i.url === lastImageUrl);
    if (ci && ci.breeds) metaBreeds = ci.breeds;
    favorites.unshift({ url: lastImageUrl, addedAt: Date.now(), breeds: metaBreeds });
    // keep max 50
    if (favorites.length > 50) favorites.pop();
  }
  saveFavorites();
  renderFavorites();
}

if (favBtn) favBtn.addEventListener('click', addOrRemoveFavorite);

// Menu interactions
function toggleMenu(open) {
  const isOpen = typeof open === 'boolean' ? open : menuDropdown.classList.contains('hidden');
  if (isOpen) {
    menuDropdown.classList.remove('hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
  } else {
    menuDropdown.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
}

menuBtn && menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMenu();
});

// menu item actions
menuDownload && menuDownload.addEventListener('click', (e) => {
  e.stopPropagation();
  const active = document.querySelector('.nav-item.active');
  const action = active && active.dataset ? active.dataset.action : null;
  const url = getUrlForActiveTab(action);
  if (url) {
    const filename = (url.split('/').pop().split('?')[0]) || 'cat.jpg';
    // show immediate feedback
    showToast('Downloading...');
    // Try fetch-as-blob so we can confirm completion, fallback to anchor click if CORS blocks fetch
    fetchAndDownload(url, filename).catch(() => {
      // fallback: simple anchor click
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Download started');
    });
  } else {
    console.log('No downloadable media for current tab');
  }
  toggleMenu(false);
});

// Try to fetch the resource as a blob and download it; returns a Promise
async function fetchAndDownload(url, filename) {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Network response was not ok');
    const blob = await resp.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // revoke after a short delay to ensure download started
    setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
    showToast('Download complete');
  } catch (err) {
    console.warn('fetchAndDownload failed', err);
    throw err;
  }
}

menuFav && menuFav.addEventListener('click', (e) => {
  e.stopPropagation();
  const active = document.querySelector('.nav-item.active');
  const action = active && active.dataset ? active.dataset.action : null;
  const url = getUrlForActiveTab(action);
  if (url) {
    toggleFavoriteByUrl(url);
  } else {
    console.log('No media to favorite on this tab');
  }
  toggleMenu(false);
});

// Helper: return the relevant media URL for a given tab action
function getUrlForActiveTab(action) {
  if (!action) return null;
  if (action === 'home') {
    const wrap = document.querySelector('.image-wrap');
    if (!wrap) return null;
    const vid = wrap.querySelector('video');
    if (vid && vid.src) return vid.src;
    const img = document.getElementById('catImage');
    if (img && img.src) return img.src;
    return lastImageUrl || null;
  }
  if (action === 'search') {
    if (breedMainImage && breedMainImage.src) return breedMainImage.src;
    return null;
  }
  // for other tabs, return null (no action)
  return null;
}

// Helper: toggle favorite for a specific URL
function toggleFavoriteByUrl(url) {
  if (!url) return;
  const idx = favorites.findIndex(f => f.url === url);
  if (idx >= 0) {
    favorites.splice(idx, 1);
    showToast('Removed from favorites');
  } else {
    // insert minimal metadata placeholder; breeds may be undefined here
    favorites.unshift({ url, addedAt: Date.now(), breeds: [] });
    if (favorites.length > 50) favorites.pop();
    showToast('Added to favorites');
  }
  saveFavorites();
  renderFavorites();
  // keep lastImageUrl in sync if appropriate
  lastImageUrl = url;
}

// Show detail view (breedCard) for a given favorite image url
async function showDetailFromFavorite(fav) {
  if (!fav || !fav.url) return;
  // Use modal to show detail view for favorites
  const modal = document.getElementById('detailModal');
  const modalImg = document.getElementById('modalImage');
  const modalTitle = document.getElementById('modalTitle');
  const modalFact = document.getElementById('modalFact');
  const modalBreedDesc = document.getElementById('modalBreedDesc');
  const modalBreedMeta = document.getElementById('modalBreedMeta');
  const modalBreedWiki = document.getElementById('modalBreedWiki');

  const url = fav.url;
  if (modalImg) modalImg.src = url;
  lastImageUrl = url;

  // Try to use cached fact stored on favorite, otherwise fetch and cache it
  if (fav.fact) {
    modalFact.textContent = fav.fact;
  } else {
    try {
      const fact = await fetchCatFact();
      modalFact.textContent = fact;
      fav.fact = fact; // cache on the favorite object in memory
      saveFavorites(); // persist cached fact
    } catch (e) {
      modalFact.textContent = '';
    }
  }

  // Breed metadata: use cached breeds in favorite if available otherwise try a light lookup
  let breedsInfo = fav.breeds || [];
  if ((!breedsInfo || !breedsInfo.length)) {
    try {
      const resp = await fetch(`https://api.thecatapi.com/v1/images/search?limit=1&mime_types=jpg,gif,png&size=small&url=${encodeURIComponent(url)}`);
      if (resp.ok) {
        const d = await resp.json();
        if (Array.isArray(d) && d[0] && d[0].breeds) breedsInfo = d[0].breeds;
      }
    } catch (e) {
      // ignore
    }
  }

  if (breedsInfo && breedsInfo.length) {
    const b = breedsInfo[0];
    modalTitle.textContent = `${b.name} (${b.origin || ''})`;
    modalBreedDesc.textContent = b.description || '';
    modalBreedMeta.textContent = `Temperament: ${b.temperament || 'N/A'} • Life span: ${b.life_span || 'N/A'}`;
    modalBreedWiki.href = b.wikipedia_url || '#';
    modalBreedWiki.target = b.wikipedia_url ? '_blank' : '_self';
    // cache back to favorite object
    fav.breeds = breedsInfo;
    saveFavorites();
  } else {
    modalTitle.textContent = 'Unknown Breed';
    modalBreedDesc.textContent = '';
    modalBreedMeta.textContent = '';
    modalBreedWiki.href = '#';
  }

  if (modal) {
    modal.classList.remove('hidden');
    // attach close handlers
    const overlay = modal.querySelector('.modal-overlay');
    const closeBtn = modal.querySelector('.modal-close');
    const close = () => {
      modal.classList.add('hidden');
    };
    overlay && overlay.addEventListener('click', close, { once: true });
    closeBtn && closeBtn.addEventListener('click', close, { once: true });
    document.addEventListener('keydown', function escListener(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', escListener); }
    });
  }
}

// Toast helper
function showToast(message, ms = 2200) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = message;
  t.classList.remove('hidden');
  // trigger show animation
  requestAnimationFrame(() => t.classList.add('show'));
  // hide after delay
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.classList.add('hidden'), 250);
  }, ms);
}

// close menu when clicking outside or pressing Escape
document.addEventListener('click', (e) => {
  if (!e.target.closest || !menuDropdown) return;
  if (!e.target.closest('#menuDropdown') && !e.target.closest('#menuBtn')) {
    menuDropdown.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    menuDropdown.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
});

// --- Breed search & display ---
async function loadBreeds() {
  try {
    const res = await fetch('https://api.thecatapi.com/v1/breeds');
    breeds = await res.json();
    // populate datalist
    breedsList.innerHTML = '';
    breeds.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.name;
      breedsList.appendChild(opt);
    });
  } catch (e) {
    console.error('Failed loading breeds', e);
  }
}

async function fetchImagesByBreed(breedId, limit = 6) {
  const resp = await fetch(`https://api.thecatapi.com/v1/images/search?breed_id=${breedId}&limit=${limit}`);
  if (!resp.ok) throw new Error('Failed to fetch breed images');
  const data = await resp.json();
  // return objects so we keep breed metadata when available
  return data.map(d => ({ url: d.url, breeds: d.breeds || [] })).filter(o => o.url);
}

function renderBreedImages(items) {
  // items: array of { url, breeds }
  currentBreedImages = items || [];
  currentImageIndex = 0;
  if (!currentBreedImages.length) {
    breedMainImage.src = '';
    breedDots.innerHTML = '';
    stopBreedSlideshow();
    return;
  }
  breedMainImage.src = currentBreedImages[0].url;
  // ensure favorites and lastImageUrl reflect the displayed breed image
  lastImageUrl = currentBreedImages[0].url;
  if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
  breedDots.innerHTML = '';
  currentBreedImages.forEach((obj, i) => {
    const u = obj.url;
    const dot = document.createElement('div');
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', () => {
      currentImageIndex = i;
      breedMainImage.src = u;
      // update last image for favorites
      lastImageUrl = u;
      if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
      updateDots();
      // when user manually selects, restart slideshow timer
      breedSlideshowIndex = i;
      restartBreedSlideshow();
    });
    breedDots.appendChild(dot);
  });
  // start slideshow if there are multiple images
  if (currentBreedImages.length > 1) {
    breedSlideshowIndex = 0;
    startBreedSlideshow();
  } else {
    stopBreedSlideshow();
  }
}

function startBreedSlideshow() {
  stopBreedSlideshow();
  if (!currentBreedImages || currentBreedImages.length <= 1) return;
  breedSlideshowInterval = setInterval(() => {
    breedSlideshowIndex = (breedSlideshowIndex + 1) % currentBreedImages.length;
    currentImageIndex = breedSlideshowIndex;
    const url = currentBreedImages[breedSlideshowIndex].url;
    if (breedMainImage) breedMainImage.src = url;
    lastImageUrl = url;
    updateDots();
    if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
  }, BREED_SLIDE_DELAY);
}

function stopBreedSlideshow() {
  if (breedSlideshowInterval) {
    clearInterval(breedSlideshowInterval);
    breedSlideshowInterval = null;
  }
}

function restartBreedSlideshow() {
  stopBreedSlideshow();
  // small timeout so user sees their manual selection before auto-advance
  breedSlideshowInterval = setInterval(() => {
    breedSlideshowIndex = (breedSlideshowIndex + 1) % currentBreedImages.length;
    currentImageIndex = breedSlideshowIndex;
    const url = currentBreedImages[breedSlideshowIndex].url;
    if (breedMainImage) breedMainImage.src = url;
    lastImageUrl = url;
    updateDots();
    if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
  }, BREED_SLIDE_DELAY);
}

function updateDots() {
  Array.from(breedDots.children).forEach((d, i) => {
    d.classList.toggle('active', i === currentImageIndex);
  });
}

async function searchBreed() {
  const q = breedSearch.value.trim();
  if (!q) return;
  // clear previous messages
  catFact.textContent = '';
  // try exact normalized match, then partial normalized match
  const nq = normalizeText(q);
  let found = breeds.find(b => normalizeText(b.name) === nq);
  if (!found) {
    found = breeds.find(b => normalizeText(b.name).includes(nq));
  }
  if (!found) {
    // show friendly message in the fact area instead of alert
    catFact.textContent = 'Breed not found. Try a different spelling or type part of the name.';
    breedCard.classList.add('hidden');
    return;
  }
  // show breed info
  breedTitle.textContent = `${found.name} (${found.origin || ''})`;
  breedDesc.textContent = found.description || '';
  breedMeta.textContent = `Temperament: ${found.temperament || 'N/A'} • Life span: ${found.life_span || 'N/A'}`;
  breedWiki.href = found.wikipedia_url || '#';
  breedWiki.target = found.wikipedia_url ? '_blank' : '_self';
  breedCard.classList.remove('hidden');
  try {
    const imgs = await fetchImagesByBreed(found.id, 8);
    renderBreedImages(imgs);
    // also fetch a cat fact to accompany
    const fact = await fetchCatFact();
    catFact.textContent = fact;
  } catch (e) {
    console.error(e);
  }
}

breedSearchBtn.addEventListener('click', searchBreed);
breedSearch.addEventListener('keydown', (e) => { if (e.key === 'Enter') searchBreed(); });

// ...existing code...

async function fetchCatImage() {
  // TheCatAPI: returns an array with at least one object that has a url
  const resp = await fetch('https://api.thecatapi.com/v1/images/search');
  if (!resp.ok) throw new Error('Failed to fetch cat image');
  const data = await resp.json();
  if (!Array.isArray(data) || !data[0] || !data[0].url) throw new Error('Unexpected image response');
  return data[0].url;
}

async function fetchCatFact() {
  // catfact.ninja returns { fact: string }
  const resp = await fetch('https://catfact.ninja/fact');
  if (!resp.ok) throw new Error('Failed to fetch cat fact');
  const data = await resp.json();
  if (!data.fact) throw new Error('Unexpected fact response');
  return data.fact;
}

async function generate() {
  if (generateBtn) { generateBtn.disabled = true; generateBtn.textContent = 'Loading...'; }
  catFact.textContent = 'Loading fact...';
  try {
    // parallel requests to save time
    const [imgUrl, fact] = await Promise.all([fetchCatImage(), fetchCatFact()]);
    lastImageUrl = imgUrl;
    catImage.src = imgUrl;
    catImage.alt = 'A random cat image';
    catFact.textContent = fact;

    // enable download link (if present)
    if (downloadBtn) { downloadBtn.href = imgUrl; downloadBtn.classList.remove('hidden'); }
    // update favorite button state (if present)
    if (favBtn) favBtn.classList.toggle('added', favorites.some(f => f.url === lastImageUrl));
  } catch (err) {
    console.error(err);
    catFact.textContent = 'Sorry, could not load a cat right now. Try again.';
  } finally {
    if (generateBtn) { generateBtn.disabled = false; generateBtn.textContent = 'Generate Cat'; }
  }
}

// initial fetch on load
window.addEventListener('load', () => {
  loadFavorites();
  // load breeds for search then pre-load one cat
  loadBreeds().then(() => {
    // start autoplay on Home tab
    const active = document.querySelector('.nav-item.active');
    if (active) {
      if (active.dataset.action === 'home') {
        startHomeAutoplay();
        if (searchRow) searchRow.classList.add('hidden');
      } else if (active.dataset.action === 'search') {
        if (searchRow) searchRow.classList.remove('hidden');
      } else {
        if (searchRow) searchRow.classList.add('hidden');
      }
    }
  }).catch(() => {
    const active = document.querySelector('.nav-item.active');
    if (active) {
      if (active.dataset.action === 'home') {
        startHomeAutoplay();
        if (searchRow) searchRow.classList.add('hidden');
      } else if (active.dataset.action === 'search') {
        if (searchRow) searchRow.classList.remove('hidden');
      } else {
        if (searchRow) searchRow.classList.add('hidden');
      }
    }
  });
});

// nav items in panel header
document.addEventListener('click', (e) => {
  const ni = e.target.closest('.nav-item');
  if (!ni) return;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  ni.classList.add('active');
  const action = ni.dataset.action;
  if (action === 'favorite') {
    // scroll to favorites section and show it
    document.getElementById('favoritesSection').classList.remove('hidden');
    document.getElementById('breedCard').classList.add('hidden');
    // hide cat fact on favs
    const cf = document.getElementById('catFact'); if (cf) cf.classList.add('hidden');
    // hide main random cat area on favs
    const imgWrapF = document.querySelector('.image-wrap'); if (imgWrapF) imgWrapF.classList.add('hidden');
    const infoF = document.querySelector('.info'); if (infoF) infoF.classList.add('hidden');
    // stop autoplay when viewing favorites
    stopHomeAutoplay();
    // stop any breed slideshow when leaving search
    stopBreedSlideshow();
    // hide search row
    if (searchRow) searchRow.classList.add('hidden');
  } else if (action === 'search') {
    document.getElementById('favoritesSection').classList.add('hidden');
    // focus search input for convenience
    const inp = document.getElementById('breedSearch');
    if (inp) inp.focus();
    // hide cat fact on search
    const cf2 = document.getElementById('catFact'); if (cf2) cf2.classList.add('hidden');
    // hide main random cat area on search
    const imgWrapS = document.querySelector('.image-wrap'); if (imgWrapS) imgWrapS.classList.add('hidden');
    const infoS = document.querySelector('.info'); if (infoS) infoS.classList.add('hidden');
    // stop autoplay when searching
    stopHomeAutoplay();
    // if we already have breed images loaded, start slideshow
    if (currentBreedImages && currentBreedImages.length > 1) startBreedSlideshow();
    // show search row
    if (searchRow) searchRow.classList.remove('hidden');
  } else if (action === 'home') {
    // show main image area, hide breed card and favorites
    document.getElementById('favoritesSection').classList.add('hidden');
    document.getElementById('breedCard').classList.add('hidden');
    // show cat fact on home
    const cf3 = document.getElementById('catFact'); if (cf3) cf3.classList.remove('hidden');
    // show main random cat area on home
    const imgWrapH = document.querySelector('.image-wrap'); if (imgWrapH) imgWrapH.classList.remove('hidden');
    const infoH = document.querySelector('.info'); if (infoH) infoH.classList.remove('hidden');
    // start home autoplay
    startHomeAutoplay();
    // stop breed slideshow when returning to home
    stopBreedSlideshow();
    // hide search row on home
    if (searchRow) searchRow.classList.add('hidden');
  }
});

if (generateBtn) generateBtn.addEventListener('click', generate);
