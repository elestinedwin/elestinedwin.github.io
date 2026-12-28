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
const filterBar = document.querySelector("#gallery-filters");
const searchLayer = document.querySelector("#search-layer");
const searchInput = document.querySelector("#film-search");
const playerLayer = document.querySelector("#player-layer");
const playerFrame = document.querySelector("#player-frame");
const playerTitle = document.querySelector("#player-title");
const playerCategory = document.querySelector("#player-category");
const playerPosition = document.querySelector("#player-position");
const liveDriveConfig = window.DRIVE_GALLERY_CONFIG;
const SECTIONS=window.GallerySections;
let liveDriveFolders=SECTIONS.normalize({version:1,sections:SECTIONS.defaults});
let activeFilter = "all";
let galleryPage=0;
let gallerySize=galleryPageSize();
let swipeStart=null, suppressGalleryClickUntil=0;
let viewerIds = [];
let currentFilmIndex = 0;
let folderStatus = {};
let refreshing = false;
let lastFocus;

// Each page has three rows, matching the responsive CSS column count.
function galleryPageSize(){
  if(window.matchMedia?.("(max-width: 380px)").matches)return 3;
  if(window.matchMedia?.("(max-width: 760px)").matches)return 6;
  return 12;
}
function updatePagination(count){
  const total=Math.max(1,Math.ceil(count/gallerySize));
  galleryPage=Math.max(0,Math.min(galleryPage,total-1));
  const nav=document.querySelector("#gallery-pagination");
  nav.hidden=total<=1;
  document.querySelector("#gallery-prev").disabled=galleryPage===0;
  document.querySelector("#gallery-next").disabled=galleryPage>=total-1;
  document.querySelector("#gallery-page-label").textContent=`Page ${galleryPage+1} of ${total} · ${Math.min(count,galleryPage*gallerySize+1)}–${Math.min(count,(galleryPage+1)*gallerySize)} of ${count}`;
}
function changeGalleryPage(direction){
  const total=Math.ceil(filteredFilms().length/gallerySize);
  const next=Math.max(0,Math.min(galleryPage+direction,total-1));
  if(next===galleryPage)return;
  galleryPage=next;renderFilms(direction);
  grid.scrollIntoView?.({block:"start",behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
}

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
      q: `'${folder.folderId}' in parents and trashed = false`,
      fields: "nextPageToken,files(id,name,mimeType,createdTime,modifiedTime)",
      orderBy: "createdTime desc",
      pageSize: "100",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const headers=folder.resourceKey?{"X-Goog-Drive-Resource-Keys":folder.folderId+"/"+folder.resourceKey}:{};
    const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`,{headers});
    if (!response.ok) throw new Error(`Google Drive returned ${response.status}`);

    const result = await response.json();
    files.push(...(result.files || []));
    pageToken = result.nextPageToken || "";
  } while (pageToken);

  return files
    .filter((file) => SECTIONS.accepts(folder,file.mimeType) && /^[A-Za-z0-9_-]+$/.test(file.id))
    .map((file) => ({
      id: file.id,
      title: filmTitle(file.name),
      category: folder.key,
      display: folder.key==="reels"&&folder.name==="Reels"?"Reel":folder.name,
      folderId:folder.folderId,
      thumbnailVersion: file.modifiedTime,
      isPhoto: file.mimeType.startsWith("image/"),
    }));
}

async function refreshLiveDriveGallery() {
  if (refreshing) return;
  refreshing = true;
  try {
    // Sections are published in the repository. Keep the most recent valid list on network failure.
    const previousFolders=liveDriveFolders;
    try {
      const config=await fetch("sections.json",{cache:"no-store"});
      if(config.ok)liveDriveFolders=SECTIONS.normalize(await config.json());
    } catch {}
    const changed=JSON.stringify(previousFolders)!==JSON.stringify(liveDriveFolders);
    if(activeFilter!=="all"&&!liveDriveFolders.some(s=>s.key===activeFilter)){activeFilter="all";galleryPage=0;}
    if(changed)renderFilters();
    const groups=liveDriveConfig?.apiKey?await Promise.allSettled(liveDriveFolders.map(readDriveFolder)):liveDriveFolders.map(()=>({status:"rejected"}));
    const previousStatus=JSON.stringify(folderStatus);
    const nextStatus={};
    const updated=liveDriveFolders.flatMap((folder,index)=>{
      const result=groups[index];
      nextStatus[folder.key]=result.status==="fulfilled"?"ready":"unavailable";
      if(result.status==="fulfilled")return result.value;
      // Keep existing items only if the category still uses the same source folder and media type.
      const previous=previousFolders.find(x=>x.key===folder.key);
      if(!previous||previous.folderId!==folder.folderId||previous.media!==folder.media||previous.resourceKey!==folder.resourceKey)return [];
      return films.filter(film=>film.category===folder.key).map(film=>({...film,display:folder.key==="reels"&&folder.name==="Reels"?"Reel":folder.name}));
    });
    folderStatus=nextStatus;
    if(changed||JSON.stringify(updated)!==JSON.stringify(films)||JSON.stringify(folderStatus)!==previousStatus){
      films=updated;renderFilms();
    }
  } finally { refreshing=false; }
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

function renderFilters() {
  filterBar.innerHTML=[{key:"all",name:"All work"},...liveDriveFolders].map(section=>
    `<button class="filter${section.key===activeFilter?" active":""}" data-filter="${escapeHtml(section.key)}" type="button" aria-pressed="${section.key===activeFilter}">${escapeHtml(section.name)}</button>`
  ).join("");
}

function renderFilms(direction=0) {
  const visibleFilms = filteredFilms();
  updatePagination(visibleFilms.length);
  if(direction)grid.dataset.pageMotion=direction>0?"forward":"back";
  else delete grid.dataset.pageMotion;
  const section=liveDriveFolders.find(s=>s.key===activeFilter);
  const isWeddingView=section?.key==="wedding"&&section.name==="Wedding";
  const isPhotoView=section?.media==="image";
  workHeading.classList.toggle("is-wedding-view", isWeddingView);
  workTitle.textContent=section?SECTIONS.title(section):"Selected work";
  const photos = visibleFilms.filter((film) => film.isPhoto).length;
  const videos = visibleFilms.length - photos;
  const label = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  workCount.textContent = isPhotoView ? label(photos, "photo") : photos ? [videos && label(videos, "film"), label(photos, "photo")].filter(Boolean).join(" · ") : label(videos, "film");
  if (!visibleFilms.length) {
    let message = "No work matches that search.";
    if(section&&!searchInput.value.trim()){
      const status=folderStatus[section.key],kind=isPhotoView?"photos":"work";
      message=!status?"Loading "+kind+"…":status==="unavailable"?"This collection is temporarily unavailable.":isPhotoView?"New photos will appear here as they are uploaded.":"New work will appear here as it is uploaded.";
    }
    grid.innerHTML = `<p class="empty-state">${message}</p>`;
    return;
  }
  grid.innerHTML = visibleFilms.slice(galleryPage*gallerySize,(galleryPage+1)*gallerySize).map((film) => {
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
  galleryPage=0;
  renderFilms();
  lastFocus?.focus();
}

filterBar.addEventListener("click",event=>{
  const filter=event.target.closest("[data-filter]");
  if(!filter)return;
  activeFilter=filter.dataset.filter;
  galleryPage=0;
  filterBar.querySelectorAll(".filter").forEach(button=>{
    button.classList.toggle("active",button===filter);
    button.setAttribute("aria-pressed",String(button===filter));
  });
  renderFilms();
});

document.querySelector("#gallery-prev").addEventListener("click",()=>changeGalleryPage(-1));
document.querySelector("#gallery-next").addEventListener("click",()=>changeGalleryPage(1));
window.addEventListener?.("resize",()=>{
  const size=galleryPageSize();
  if(size===gallerySize)return;
  galleryPage=Math.floor(galleryPage*gallerySize/size);
  gallerySize=size;renderFilms();
});
grid.addEventListener("touchstart",event=>{
  swipeStart=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;
},{passive:true});
grid.addEventListener("touchmove",event=>{if(event.touches.length!==1)swipeStart=null;},{passive:true});
grid.addEventListener("touchcancel",()=>{swipeStart=null;},{passive:true});
grid.addEventListener("touchend",event=>{
  if(!swipeStart)return;
  const point=event.changedTouches[0],dx=point.clientX-swipeStart.x,dy=point.clientY-swipeStart.y;
  swipeStart=null;
  if(Math.abs(dx)<65||Math.abs(dx)<Math.abs(dy)*1.5)return;
  suppressGalleryClickUntil=Date.now()+450;
  changeGalleryPage(dx<0?1:-1);
},{passive:true});
grid.addEventListener("click", (event) => {
  if(Date.now()<suppressGalleryClickUntil){event.preventDefault();return;}
  const card = event.target.closest("[data-film-id]");
  if (card) openPlayer(card.dataset.filmId);
});
document.querySelector("#open-search").addEventListener("click", openSearch);
document.querySelector("#close-search").addEventListener("click", closeSearch);
document.querySelector("#close-player").addEventListener("click", closePlayer);
document.querySelector("#previous-film").addEventListener("click", () => stepFilm(-1));
document.querySelector("#next-film").addEventListener("click", () => stepFilm(1));
searchInput.addEventListener("input",()=>{galleryPage=0;renderFilms();});

[searchLayer, playerLayer].forEach((layer) => layer.addEventListener("click", (event) => {
  if (event.target === layer) layer === searchLayer ? closeSearch() : closePlayer();
}));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (playerLayer.classList.contains("open")) closePlayer();
    else if (searchLayer.classList.contains("open")) closeSearch();
  }
});

renderFilters();
renderFilms();
refreshLiveDriveGallery().catch(()=>{});
window.setInterval(()=>refreshLiveDriveGallery().catch(()=>{}),60*1000);
