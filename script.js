const DOCUMENTARY_URL = "";
const RELEASE = Date.parse("2026-12-05T18:00:00+01:00");
function countdownValues(now) {
  const seconds = Math.max(0, Math.ceil((RELEASE - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
let previousReleaseState = null;
function updateCountdown(now = Date.now()) {
  countdownValues(now).forEach((value, i) => { document.getElementById(["days","hours","minutes","seconds"][i]).textContent = String(value).padStart(2,"0"); });
  const released = now >= RELEASE;
  const countdown = document.getElementById('countdown');
  countdown.classList.toggle('final-ten', !released && RELEASE-now <= 10000);
  if (released && previousReleaseState === false) celebrateRelease();
  previousReleaseState = released;
  document.querySelector('#release .section-kicker').textContent = released ? 'Het is zover!' : 'Het is bijna zo ver:';

  document.getElementById("countdown").hidden = released;
  document.getElementById("release-status").textContent = released ? (DOCUMENTARY_URL ? "De documentaire is nu te bekijken." : "Het releasemoment is aangebroken. De kijklink volgt.") : "";
  document.getElementById("release-status").hidden = !released;
  const link = document.getElementById("film-link");
  link.hidden = !(released && DOCUMENTARY_URL);
  if (released && DOCUMENTARY_URL) link.href = DOCUMENTARY_URL;
}
function celebrateRelease() {
  const overlay = document.createElement('div');
  overlay.className = 'release-celebration';
  overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true'); overlay.setAttribute('aria-label','Het is zover!');
  overlay.innerHTML = `<div class="release-confetti" aria-hidden="true"></div><div class="release-celebration-content"><img src="logo.png" alt="Brazilië Buiten Beeld"><p>DE ONLINE PREMIÈRE</p><h2>HET IS ZOVER!</h2><a href="${DOCUMENTARY_URL || 'https://www.youtube.com/@floriandd'}" target="_blank" rel="noopener noreferrer">▶ ${DOCUMENTARY_URL ? 'Bekijk de documentaire' : 'Naar YouTube'}</a><button type="button">Verder naar de website</button></div>`;
  const oldFocus = document.activeElement;
  document.body.append(overlay);
  const siblings = [...document.body.children].filter(el=>el!==overlay && !el.inert && el.tagName!=='SCRIPT');
  siblings.forEach(el=>el.inert=true);
  const close = () => {overlay.remove(); siblings.forEach(el=>el.inert=false); oldFocus?.focus();};
  overlay.querySelector('button').addEventListener('click',close);
  overlay.addEventListener('keydown',e=>{if(e.key==='Escape')close(); if(e.key==='Tab'){const a=overlay.querySelector('a'),b=overlay.querySelector('button');if((e.shiftKey&&document.activeElement===a)||(!e.shiftKey&&document.activeElement===b)){e.preventDefault();(e.shiftKey?b:a).focus();}}});
  overlay.querySelector('a').focus();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for(let i=0;i<85;i++){
    const piece=document.createElement('i');piece.style.cssText=`--x:${Math.random()*100}%;--drift:${Math.random()*180-90}px;--delay:${Math.random()*1.8}s;--spin:${Math.random()*900-450}deg;--color:${['#ffc51b','#e9d79a','#43865b'][i%3]}`;overlay.firstElementChild.append(piece);
  }
}
if (typeof document !== "undefined") {
  updateCountdown(); setInterval(updateCountdown, 1000);
  document.addEventListener("visibilitychange", () => updateCountdown());
  document.getElementById("year").textContent = new Date().getFullYear();
  const form = document.getElementById("reminder-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); const status = document.getElementById("form-status");
    const button = form.querySelector("button"); button.disabled = true;
    try { const response = await fetch("/api/reminder", {method:"POST", body:new URLSearchParams(new FormData(form))}); if(!response.ok) throw Error(); status.textContent="Je inschrijving is opgeslagen."; form.reset(); }
    catch { status.textContent="Inschrijven lukt momenteel niet. Probeer later opnieuw."; }
    finally {button.disabled=false;}
  });
}
// V9 carousel controls and release channel
const promo = document.querySelector('.promo-grid');
if(promo){document.querySelectorAll('[data-slide]').forEach(b=>b.addEventListener('click',()=>promo.scrollBy({left:Number(b.dataset.slide)*promo.clientWidth,behavior:'smooth'})));promo.addEventListener('scroll',()=>{document.getElementById('promo-position').textContent=`${Math.min(2,Math.round(promo.scrollLeft/promo.clientWidth)+1)} / 2`;},{passive:true});}
const gallery=document.querySelector('.premiere-gallery');
if(gallery)document.querySelectorAll('[data-gallery]').forEach(b=>b.addEventListener('click',()=>gallery.scrollBy({left:Number(b.dataset.gallery)*gallery.clientWidth*.75,behavior:'smooth'})));
const CHANNEL_URL='https://www.youtube.com/@floriandd';
function updateChannel(){const b=document.getElementById('channel-button');if(Date.now()>=RELEASE){b.disabled=false;b.textContent='▶ Naar mijn YouTube-kanaal';}}
updateChannel();setInterval(updateChannel,1000);document.getElementById('channel-button').addEventListener('click',()=>window.open(CHANNEL_URL,'_blank','noopener,noreferrer'));
const header=document.querySelector('.topbar');
const navLinks=[...header.querySelectorAll('nav a')];
const navSections=navLinks.map(a=>document.querySelector(a.hash));
function activeChapter(){const h=header.getBoundingClientRect().height;document.documentElement.style.setProperty('--header-height',`${h+12}px`);let active=-1;navSections.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=h+Math.min(150,innerHeight*.25))active=i;});navLinks.forEach((a,i)=>{a.classList.toggle('active',i===active);if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
addEventListener('scroll',activeChapter,{passive:true});addEventListener('resize',activeChapter);new ResizeObserver(activeChapter).observe(header);activeChapter();
if(gallery){let start=null,initial=0;gallery.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;start=e.clientX;initial=gallery.scrollLeft;gallery.setPointerCapture(e.pointerId);gallery.classList.add('dragging');});gallery.addEventListener('pointermove',e=>{if(start!==null)gallery.scrollLeft=initial+start-e.clientX;});for(const event of ['pointerup','pointercancel','lostpointercapture'])gallery.addEventListener(event,()=>{start=null;gallery.classList.remove('dragging');});}
const contact=document.getElementById('contact-form');contact.addEventListener('submit',async e=>{e.preventDefault();const status=document.getElementById('contact-status'),button=contact.querySelector('button');button.disabled=true;status.textContent='Bericht verzenden…';try{const r=await fetch('/api/contact',{method:'POST',body:new URLSearchParams(new FormData(contact))});if(!r.ok)throw Error();status.textContent='Bedankt! Je bericht is verzonden.';contact.reset();}catch{status.textContent='Verzenden lukt momenteel niet. Probeer later opnieuw of mail ons rechtstreeks.';}finally{button.disabled=false;}});

;(()=>{const toggle=document.getElementById('theme-toggle');const root=document.documentElement;const logo=document.querySelector('.brand img');const meta=document.querySelector('meta[name="theme-color"]');toggle.addEventListener('click',()=>{const light=root.dataset.theme!=='light';root.dataset.theme=light?'light':'dark';logo.src=light?'logo-light.png':'logo.png';meta.content=light?'#ffffff':'#111513';toggle.setAttribute('aria-pressed',String(light));const label=light?'Donkere modus inschakelen':'Lichte modus inschakelen';toggle.setAttribute('aria-label',label);toggle.title=label;});})();
