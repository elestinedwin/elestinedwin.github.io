(() => {
"use strict";
const S=window.GallerySections;
const $=id=>document.getElementById(id);
const API="https://api.github.com";
const OWNER="elestinedwin";
const CONFIG="/repos/elestinedwin/elestinedwin.github.io/contents/sections.json";
let token="", sections=[], baseline="", sha="", editing=-1, session=0, saving=false;
const encode=s=>btoa(Array.from(new TextEncoder().encode(s),c=>String.fromCharCode(c)).join(""));
const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,"")),c=>c.charCodeAt(0)));
const serialized=()=>JSON.stringify({version:1,sections:S.normalize({version:1,sections})},null,2)+"\n";
function message(id,text){$(id).textContent=text;}
async function request(path,key,method="GET",body){
 const response=await fetch(API+path,{method,cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+key,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok){const err=new Error(response.status===401?"Token invalid or expired.":response.status===403?"This token needs Contents: Read and write access for Elestin’s repository.":response.status===409||response.status===422?"The section list changed. Sign out and unlock again before saving.":"GitHub could not complete this request ("+response.status+").");err.status=response.status;throw err;}
 return response.json();
}
function updateDraft(){
 let dirty=false;try{dirty=serialized()!==baseline;}catch{}
 $("publish").disabled=!dirty||saving;
 message("draft-state",dirty?"Unpublished changes":"All changes saved");
}
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function btn(text,action,disabled=false){
 const b=node("button",text,"ghost");b.type="button";b.disabled=disabled;b.addEventListener("click",action);return b;
}
function render(){
 const list=$("section-list");list.replaceChildren();message("section-count",String(sections.length));
 for(const [index,s] of sections.entries()){
  const card=node("article",undefined,"card"),row=node("div",undefined,"card-title");
  card.append(node("span",String(index+1).padStart(2,"0")+" / COLLECTION","card-index"));
  row.append(node("h2",s.name),node("span",{video:"VIDEO",image:"PHOTO",both:"MIXED"}[s.media],"badge"));card.append(row);
  card.append(node("p","Connected Google Drive folder","folder-label"));
  const actions=node("div",undefined,"card-actions");
  const link=node("a","Open Drive / upload ↗","primary");link.href=S.folderUrl(s);link.target="_blank";link.rel="noopener noreferrer";
  const up=btn("↑",()=>move(index,-1),index===0),down=btn("↓",()=>move(index,1),index===sections.length-1);up.setAttribute("aria-label","Move "+s.name+" up");down.setAttribute("aria-label","Move "+s.name+" down");
  actions.append(link,btn("Edit",()=>openEditor(index)),up,down,btn("Remove",()=>{
   if(!window.confirm("Remove "+s.name+" from the website? Its Drive folder and files will stay in place."))return;
   sections.splice(index,1);render();
  }));card.append(actions);list.append(card);
 }
 if(!sections.length)list.append(node("p","No sections yet. Add a section to connect your first Drive folder."));
 updateDraft();
}
function move(i,delta){const j=i+delta;if(j<0||j>=sections.length)return;[sections[i],sections[j]]=[sections[j],sections[i]];render();}
function openEditor(i=-1){
 editing=i;const s=sections[i];message("editor-title",s?"Edit section":"Add section");$("section-name").value=s?.name||"";$("section-folder").value=s?S.folderUrl(s):"";$("section-media").value=s?.media||"video";message("editor-error","");$("editor").showModal();$("section-name").focus();
}
function lock(){
 session++;token="";sections=[];baseline="";sha="";saving=false;$("access-key").value="";$("unlock").disabled=false;$("publish").disabled=true;$("login-panel").hidden=false;$("studio-panel").hidden=true;$("lock").hidden=true;$("section-list").replaceChildren();if($("editor").open)$("editor").close();message("login-status","Signed out.");
}
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();const candidate=$("access-key").value.trim();$("access-key").value="";
 if(!candidate.startsWith("github_pat_")){message("login-status","Use a fine-grained GitHub access token from Elestin’s account.");return;}
 const id=++session;$("unlock").disabled=true;message("login-status","Checking GitHub access…");
 try{
  const user=await request("/user",candidate);
  if(String(user.login).toLowerCase()!==OWNER)throw Error("Use the Elestin GitHub account to manage this portfolio.");
  const file=await request(CONFIG+"?ref=main",candidate);
  const list=S.normalize(JSON.parse(decode(file.content)));
  if(id!==session)return;
  token=candidate;sections=list;sha=file.sha;baseline=serialized();message("account",user.login);
  $("login-panel").hidden=true;$("studio-panel").hidden=false;$("lock").hidden=false;message("login-status","");message("save-status","");render();
 }catch(err){if(id===session)message("login-status",err.message||"Could not unlock Studio.");}
 finally{if(id===session)$("unlock").disabled=false;}
});
$("lock").addEventListener("click",()=>{if(baseline&&serialized()!==baseline&&!window.confirm("Discard unpublished changes and sign out?"))return;lock();});
$("add").addEventListener("click",()=>openEditor());
$("cancel-editor").addEventListener("click",()=>$("editor").close());
$("section-form").addEventListener("submit",e=>{
 e.preventDefault();if(!token)return;
 try{
  const name=$("section-name").value.trim(),folder=S.parseFolder($("section-folder").value),media=$("section-media").value;
  const key=editing>=0?sections[editing].key:S.uniqueKey(name,sections);
  const next={key,name,...folder,media},proposed=sections.slice();
  if(editing>=0)proposed[editing]=next;else proposed.push(next);
  sections=S.normalize({version:1,sections:proposed});$("editor").close();render();
 }catch(err){message("editor-error",err.message||"Enter a valid section.");}
});
$("publish").addEventListener("click",async()=>{
 if(!token||saving)return;
 const content=serialized();if(content===baseline)return;
 if(!window.confirm("Publish these section changes to the public portfolio?"))return;
 const id=session;saving=true;updateDraft();message("save-status","Publishing to GitHub…");
 try{
  const result=await request(CONFIG,token,"PUT",{message:"Update portfolio sections from Elestin Studio",content:encode(content),sha,branch:"main"});
  if(id!==session)return;
  sha=result.content.sha;baseline=content;message("save-status","Published. GitHub Pages will refresh shortly.");
 }catch(err){if(id===session)message("save-status",err.message||"Could not publish. Your changes are still in this tab.");}
 finally{if(id===session){saving=false;updateDraft();}}
});
window.addEventListener("beforeunload",e=>{if(token&&baseline&&serialized()!==baseline){e.preventDefault();e.returnValue="";}});
})();
