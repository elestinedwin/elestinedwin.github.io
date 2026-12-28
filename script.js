let films = [
  { id: "1GHPriOUqiOhudraP3o0Z_BkRGoj3zdGI", title: "Jacque & Georgiana", category: "wedding", display: "Wedding" },
  { id: "1vz0wHX5EdcLpxkm7GvYhNmIExgsFH16M", title: "Patrick & Vanessa — Full Film", category: "wedding", display: "Wedding" },
  { id: "1WUR0P8pzDcHoH0EBpWYH-4cKVt0pgsN7", title: "A quiet celebration", category: "wedding", display: "Wedding" },
  { id: "16EtORfNixwTc_o_RngTuixvDLMPOhpDe", title: "Fazrol & Zurriah", category: "wedding", display: "Wedding" },
  { id: "1pANhxObdkaBDVR7d9PA26PqQTcRqvnC0", title: "A day to remember", category: "wedding", display: "Wedding" },
  { id: "1lS1J17no1z8V20T3rPblG1l1cAhMZaGZ", title: "Vincent & Affydyren", category: "wedding", display: "Wedding" },
  { id: "1JUaD3Maiqs0MeegCYQfH3GWeNTa1RJTb", title: "McWalter & Annastasia", category: "wedding", display: "Wedding" },
  { id: "1a1vWOMmbI0lHiHrfl1D4b5RNim6nuv4r", title: "Mike & Janice", category: "wedding", display: "Wedding" },
  { id: "1WpTHuGUVSdZHWJKUK6m0aPPFSM9XQZcV", title: "Gary & Rowena", category: "wedding", display: "Wedding" },
  { id: "1p2cWM_kEbfBh8_EEfzuu1p-788ZfHdTn", title: "Patrick & Vanessa — Teaser", category: "wedding", display: "Wedding" },
  { id: "1dJbNbVyP8Sm2dQb1AIbhfKWQcZq3jpzo", title: "Wedding moments", category: "wedding", display: "Wedding" },
  { id: "1ibvrTYSBANsrrUnTqRrB5kcmVyzkWZqy", title: "A new chapter", category: "wedding", display: "Wedding" },
  { id: "14dIyWfZkyFHYA7AFNd8WpWyuAPgW_OIv", title: "HPU", category: "corporate", display: "Corporate" },
  { id: "1ZSgAbeL7PCESfZEE8rERS-7-ATJzRj6-", title: "Christmas Gathering, Bukit Saban", category: "corporate", display: "Corporate" },
  { id: "14Vyx8kYHLWCl7IxCQU1TZq09WJfzkb6_", title: "Household LPG: What You Need To Know", category: "corporate", display: "Corporate" },
  { id: "1M9HrRC1PrhUTlwZ1_UJAE_PIfeUwUdqx", title: "For the Family That We Love", category: "corporate", display: "Corporate" },
  { id: "10gW6LolRcqDNNs-ckJpyK9WiWDodV3Ea", title: "Kia Opening", category: "reels", display: "Reel" },
  { id: "1uhKcK1NYUfb1ijpWeYWC6X7iDQQJ6aqn", title: "Reels Video", category: "reels", display: "Reel" },
  { id: "1Ph9mdbA4QkK-n4rv3bI5x65Swm3w2HOe", title: "Viviana Lin & Winston Watson — Gawai", category: "reels", display: "Reel" },
];

const grid = document.querySelector("#film-grid");
const workHeading = document.querySelector(".section-heading");
const workTitle = document.querySelector("#work-title");
const workCount = document.querySelector("#work-count");
const filters = document.querySelectorAll(".filter");
const searchLayer = document.querySelector("#search-layer");
const searchInput = document.querySelector("#film-search");
const playerLayer = document.querySelector("#player-layer");
const playerFrame = document.querySelector("#player-frame");
const playerTitle = document.querySelector("#player-title");
const playerCategory = document.querySelector("#player-category");
const playerPosition = document.querySelector("#player-position");
const liveDriveConfig = window.DRIVE_GALLERY_CONFIG;
const photoFolder = { id: "1FRbBkAlsV2FaRX2GZwgPkmvccBlScM1R", category: "photo", display: "Photo", mimePrefix: "image/" };
const liveDriveFolders = [
  { id: "1Q9ggNqy97KpFJl_OSEyClvQ4CvUNb3eP", category: "wedding", display: "Wedding" },
  { id: "17EIbqk4WS5Gt4HNpcT4DnZuGCc-tDxGg", category: "corporate", display: "Corporate" },
  { id: "1YrBIR_c9jiumiudIZ8sDDsPxOk52tVQf", category: "reels", display: "Reel" },
  photoFolder,
];
let activeFilter = "all";
let viewerIds = [];
let currentFilmIndex = 0;
let photoStatus = liveDriveConfig?.apiKey ? "loading" : "unavailable";
let refreshing = false;
let lastFocus;

function filteredFilms() {
  const query = searchInput.value.trim().toLowerCase();
  return films.filter((film) => (activeFilter === "all" || film.category === activeFilter) && film.title.toLowerCase().includes(query));
}

function thumbUrl(id, version = "", size = "w1000") {
  const params = new URLSearchParams({ id, sz: size });
  if (version) params.set("v", version);
  return `https://drive.google.com/thumbnail?${params}`;
}

function generatedThumbUrl(film) {
  const version = film.thumbnailVersion ? `?v=${encodeURIComponent(film.thumbnailVersion)}` : "";
  return `assets/live-thumbnails/${film.id}.jpg${version}`;
}

function filmTitle(filename) {
  return filename
    .replace(/\.[^/.]+$/, "")
    .trim();
}

async function readDriveFolder(folder) {
  const files = [];
  let pageToken = "";

  do {
    const params = new URLSearchParams({
      key: liveDriveConfig.apiKey,
      q: `'${folder.id}' in parents and trashed = false`,
      fields: "nextPageToken,files(id,name,mimeType,createdTime,modifiedTime)",
      orderBy: "createdTime desc",
      pageSize: "100",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
    if (!response.ok) throw new Error(`Google Drive returned ${response.status}`);

    const result = await response.json();
    files.push(...(result.files || []));
    pageToken = result.nextPageToken || "";
  } while (pageToken);

  return files
    .filter((file) => file.mimeType?.startsWith(folder.mimePrefix || "video/") && /^[A-Za-z0-9_-]+$/.test(file.id))
    .map((file) => ({
      id: file.id,
      title: filmTitle(file.name),
      category: folder.category,
      display: folder.display,
      thumbnailVersion: file.modifiedTime,
      isPhoto: folder.category === "photo",
    }));
}

async function refreshLiveDriveGallery() {
  if (!liveDriveConfig?.apiKey || refreshing) return;
  refreshing = true;
  try {
    const groups = await Promise.allSettled(liveDriveFolders.map(readDriveFolder));
    const previousStatus = photoStatus;
    const updated = liveDriveFolders.flatMap((folder, index) => {
      const result = groups[index];
      if (folder.category === "photo") photoStatus = result.status === "fulfilled" ? "ready" : "unavailable";
      // A failure in one folder must never remove the other collections.
      return result.status === "fulfilled" ? result.value : films.filter((film) => film.category === folder.category);
    });
    if (JSON.stringify(updated) !== JSON.stringify(films) || photoStatus !== previousStatus) {
      films = updated;
      renderFilms();
    }
  } finally {
    refreshing = false;
  }
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

function renderFilms() {
  const visibleFilms = filteredFilms();
  const isWeddingView = activeFilter === "wedding";
  const isPhotoView = activeFilter === "photo";
  workHeading.classList.toggle("is-wedding-view", isWeddingView);
  workTitle.textContent = isWeddingView ? "Wedding films" : isPhotoView ? "Photography" : "Selected work";
  document.querySelector("#photo-source").hidden = !isPhotoView;
  const photos = visibleFilms.filter((film) => film.isPhoto).length;
  const videos = visibleFilms.length - photos;
  const label = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  workCount.textContent = isPhotoView ? label(photos, "photo") : photos ? [videos && label(videos, "film"), label(photos, "photo")].filter(Boolean).join(" · ") : label(videos, "film");
  if (!visibleFilms.length) {
    let message = "No work matches that search.";
    if (isPhotoView && !searchInput.value.trim()) {
      message = photoStatus === "loading" ? "Loading photos…" : photoStatus === "unavailable" ? "Photos are temporarily unavailable. You can open the Drive folder above." : "New photos will appear here as they are uploaded.";
    }
    grid.innerHTML = `<p class="empty-state">${message}</p>`;
    return;
  }
  grid.innerHTML = visibleFilms.map((film) => {
    const isPhoto = film.isPhoto;
    const title = escapeHtml(film.title);
    const thumb = thumbUrl(film.id, film.thumbnailVersion);
    return `
    <button class="film-card film-card--${film.category}" data-film-id="${escapeHtml(film.id)}" type="button" aria-label="${isPhoto ? "View" : "Play"} ${title}">
      <img src="${escapeHtml(isPhoto ? thumb : generatedThumbUrl(film))}" ${isPhoto ? "" : `data-fallback-src="${escapeHtml(thumb)}"`} alt="" loading="lazy" />
      <span class="card-play" aria-hidden="true">${isPhoto ? '<span class="photo-zoom">+</span>' : '<span class="play-symbol"></span>'}</span>
      <span class="film-card-content">
        <span class="film-card-type">${escapeHtml(film.display)}</span>
        <span class="film-card-title">${title}</span>
      </span>
    </button>`;
  }).join("");

  grid.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => {
      const fallback = image.dataset.fallbackSrc;
      if (fallback) {
        delete image.dataset.fallbackSrc;
        image.src = fallback;
        return;
      }
      image.closest(".film-card").classList.add("no-image");
      image.hidden = true;
    });
  });
}

function openPlayer(id, stepping = false) {
  const film = films.find((item) => item.id === id);
  if (!film) return;
  if (!stepping) {
    lastFocus = document.activeElement;
    // Photos browse only photos; videos keep their original video navigation.
    const collection = film.isPhoto ? filteredFilms().filter((item) => item.isPhoto) : films.filter((item) => !item.isPhoto);
    viewerIds = collection.map((item) => item.id);
  }
  currentFilmIndex = viewerIds.indexOf(id);
  playerTitle.textContent = film.title;
  playerCategory.textContent = film.display.toUpperCase();
  playerPosition.textContent = `${currentFilmIndex + 1} / ${viewerIds.length}`;
  playerFrame.classList.toggle("photo-frame", !!film.isPhoto);
  if (film.isPhoto) {
    const src = thumbUrl(film.id, film.thumbnailVersion, "w2000");
    const href = `https://drive.google.com/file/d/${encodeURIComponent(film.id)}/view`;
    playerFrame.innerHTML = `<img class="photo-preview" src="${escapeHtml(src)}" alt="${escapeHtml(film.title)}" /><a class="photo-original" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Open original in Drive ↗</a>`;
    const image = playerFrame.querySelector("img");
    image.addEventListener("error", () => { image.hidden = true; });
  } else {
    playerFrame.innerHTML = `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(film.id)}/preview" title="${escapeHtml(film.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  }
  playerLayer.classList.add("open");
  playerLayer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.querySelector("#close-player").focus();
}

function closePlayer() {
  playerLayer.classList.remove("open");
  playerLayer.setAttribute("aria-hidden", "true");
  playerFrame.innerHTML = "";
  playerFrame.classList.remove("photo-frame");
  document.body.style.overflow = "";
  lastFocus?.focus();
}

function stepFilm(direction) {
  viewerIds = viewerIds.filter((id) => films.some((film) => film.id === id));
  if (!viewerIds.length) { closePlayer(); return; }
  currentFilmIndex = (currentFilmIndex + direction + viewerIds.length) % viewerIds.length;
  openPlayer(viewerIds[currentFilmIndex], true);
}

function openSearch() {
  lastFocus = document.activeElement;
  searchLayer.classList.add("open");
  searchLayer.setAttribute("aria-hidden", "false");
  searchInput.focus();
}

function closeSearch() {
  searchLayer.classList.remove("open");
  searchLayer.setAttribute("aria-hidden", "true");
  searchInput.value = "";
  renderFilms();
  lastFocus?.focus();
}

filters.forEach((filter) => filter.addEventListener("click", () => {
  activeFilter = filter.dataset.filter;
  filters.forEach((button) => button.classList.toggle("active", button === filter));
  renderFilms();
}));

grid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-film-id]");
  if (card) openPlayer(card.dataset.filmId);
});
document.querySelector("#open-search").addEventListener("click", openSearch);
document.querySelector("#close-search").addEventListener("click", closeSearch);
document.querySelector("#close-player").addEventListener("click", closePlayer);
document.querySelector("#previous-film").addEventListener("click", () => stepFilm(-1));
document.querySelector("#next-film").addEventListener("click", () => stepFilm(1));
searchInput.addEventListener("input", renderFilms);

[searchLayer, playerLayer].forEach((layer) => layer.addEventListener("click", (event) => {
  if (event.target === layer) layer === searchLayer ? closeSearch() : closePlayer();
}));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (playerLayer.classList.contains("open")) closePlayer();
    else if (searchLayer.classList.contains("open")) closeSearch();
  }
});

renderFilms();

if (liveDriveConfig?.apiKey) {
  refreshLiveDriveGallery().catch((error) => console.warn("Live Drive gallery was not refreshed:", error));
  window.setInterval(() => {
    refreshLiveDriveGallery().catch((error) => console.warn("Live Drive gallery was not refreshed:", error));
  }, 60 * 1000);
}

