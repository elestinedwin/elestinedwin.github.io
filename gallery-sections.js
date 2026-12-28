(function(root) {
  "use strict";
  const defaults = [
    {key:"wedding", name:"Wedding", folderId:"1Q9ggNqy97KpFJl_OSEyClvQ4CvUNb3eP", media:"video"},
    {key:"corporate", name:"Corporate", folderId:"17EIbqk4WS5Gt4HNpcT4DnZuGCc-tDxGg", media:"video"},
    {key:"reels", name:"Reels", folderId:"1YrBIR_c9jiumiudIZ8sDDsPxOk52tVQf", media:"video"},
    {key:"photo", name:"Photo", folderId:"1FRbBkAlsV2FaRX2GZwgPkmvccBlScM1R", media:"image"}
  ];
  const safeId=value=>typeof value==="string"&&/^[A-Za-z0-9_-]{10,160}$/.test(value);
  function parseFolder(value) {
    const url=new URL(String(value).trim());
    if(url.protocol!=="https:"||url.hostname!=="drive.google.com"||url.port||url.username||url.password)throw Error("Use a Google Drive folder link.");
    const match=url.pathname.match(/^\/drive\/(?:u\/\d+\/)?(?:mobile\/)?folders\/([A-Za-z0-9_-]+)\/?$/);
    if(!match||!safeId(match[1]))throw Error("Use a Google Drive folder link.");
    const resourceKey=url.searchParams.get("resourcekey")||"";
    if(resourceKey&&!safeId(resourceKey))throw Error("Invalid Drive resource key.");
    return {folderId:match[1],...(resourceKey?{resourceKey}:{})};
  }
  function normalize(data) {
    if(!data||data.version!==1||!Array.isArray(data.sections)||data.sections.length>40)throw Error("Invalid section list.");
    const keys=new Set();
    return data.sections.map(section=>{
      const key=String(section.key||""),name=String(section.name||"").trim(),media=section.media;
      if(!/^[a-z][a-z0-9-]{0,63}$/.test(key)||key==="all"||keys.has(key))throw Error("Each section needs a unique key.");
      if(!name||name.length>60||!safeId(section.folderId)||!["video","image","both"].includes(media))throw Error("Invalid section name, folder, or media type.");
      if(section.resourceKey&&!safeId(section.resourceKey))throw Error("Invalid resource key.");
      keys.add(key);
      return {key,name,folderId:section.folderId,media,...(section.resourceKey?{resourceKey:section.resourceKey}:{})};
    });
  }
  function folderUrl(section) {
    const url=new URL("https://drive.google.com/drive/folders/"+section.folderId);
    if(section.resourceKey)url.searchParams.set("resourcekey",section.resourceKey);
    return url.href;
  }
  function uniqueKey(name,sections) {
    let base=String(name).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,55);
    if(!/^[a-z]/.test(base)||base==="all")base="section-"+base;
    let key=base||"section",counter=2;
    while(sections.some(s=>s.key===key))key=base+"-"+counter++;
    return key;
  }
  function accepts(section,mime) {
    return typeof mime==="string"&&((section.media!=="image"&&mime.startsWith("video/"))||(section.media!=="video"&&mime.startsWith("image/")));
  }
  function title(section) {
    if(section.key==="wedding"&&section.name==="Wedding")return "Wedding films";
    if(section.key==="photo"&&section.name==="Photo")return "Photography";
    return section.name;
  }
  const api={defaults,parseFolder,normalize,folderUrl,uniqueKey,accepts,title};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GallerySections=api;
})(typeof window!=="undefined"?window:globalThis);
