import './style.css';
import { Game } from './world.js';
import { normalizeSettings } from './settings.js';
import { AudioSystem } from './audio.js';
import { openWorldMap, PLACES } from './world-map.js';
import { readSave } from './save.js';

const app = document.querySelector('#app');
const saveStatus = () => { try { return readSave(localStorage); } catch { return {status:'unavailable',value:null}; } };
const saved = () => saveStatus().value;
const settings = (() => { try { return normalizeSettings(JSON.parse(localStorage.getItem('blackops-settings'))); } catch { return normalizeSettings(); } })();
const audio = new AudioSystem(settings);
let game;
let screen = 'menu';
let installPrompt = null;
let installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); installPrompt = event;
  if(!document.querySelector('#panel')?.classList.contains('hidden') && document.querySelector('#install-options')) renderInstallOptions();
});
window.addEventListener('appinstalled', () => {
  installPrompt=null; installed=true;
  if(document.querySelector('#install-options'))renderInstallOptions();
});

app.innerHTML = `
<div id="menu" class="menu">
  <div class="menu-image"></div><div class="menu-shade"></div><div class="grain"></div>
  <header class="topbar"><div class="brand"><span class="brand-mark">✦</span><span>BLACK<span class="brand-light">OPS</span></span><i></i><small>OPÉRATION SILLAGE</small></div><div class="top-right"><span class="online-dot"></span> PROTOTYPE JOUABLE <span class="top-divider"></span> V1.0</div></header>
  <main class="menu-content"><div class="eyebrow"><span></span> CAMPAGNE SOLO <b>/</b> MÉDITERRANÉE</div><h1>BLACK<span> OPS</span><sup>™</sup></h1><div class="title-rule"><span></span></div><p class="tagline">DANS L’OMBRE.<br/><strong>POUR LA MISSION.</strong></p><p class="description">Une île. Une mission. Chaque décision compte.<br/>Entrez dans la peau d’un commando marine.</p>
  <nav class="menu-actions"><button class="primary" id="new-game"><span class="play-icon">▶</span><span>NOUVELLE PARTIE</span><span class="arrow">↗</span></button><button class="secondary" id="continue"><span class="continue-icon">◷</span><span>CONTINUER</span><span class="arrow">→</span></button></nav><p id="save-warning" role="status" class="save-warning"></p>
  <div class="minor-actions"><button data-panel="settings">PARAMÈTRES</button><span></span><button data-panel="controls">COMMANDES</button><span></span><button data-panel="credits">CRÉDITS</button><span></span><button data-panel="install">INSTALLER</button></div></main>
  <aside class="location"><div class="location-icon">⌖</div><div><small>ZONE D’OPÉRATION</small><strong>ÎLE DE KALLISTI</strong><span>MER MÉDITERRANÉE &nbsp; / &nbsp; 06:40</span></div></aside>
  <footer class="menu-footer"><span>© 2026 BLACK OPS <b> / </b> PROJET INDÉPENDANT</span><span class="footer-center"><i></i> SYSTÈMES OPÉRATIONNELS</span><span>CONÇU POUR L’EXPLORATION <b>✦</b></span></footer>
</div>
<div id="panel" class="overlay hidden"><section class="dialog"><button class="close" aria-label="Fermer">×</button><div id="panel-content"></div></section></div>
<div id="intro" class="overlay intro hidden"><div class="intro-content"><div class="eyebrow"><span></span> DOSSIER DE MISSION &nbsp; / &nbsp; 01</div><h2>OPÉRATION<br/><em>SILLAGE</em></h2><div class="intro-line"></div><p>ÎLE DE KALLISTI, MÉDITERRANÉE</p><p class="intro-copy">Une transmission inhabituelle a été interceptée au large de Kallisti. Vous êtes déployé à la base avancée pour établir le contact et rejoindre le point d’observation côtier.</p><p class="intro-copy">Vous êtes <strong>l’opérateur Le Goff</strong>, commando marine. Objectifs : utiliser la radio de la base, observer la côte depuis le belvédère puis inspecter la balise du port.</p><button id="deploy" class="primary">COMMENCER LA MISSION <span class="arrow">→</span></button><button id="skip" class="text-button">PASSER L’INTRODUCTION ↗</button></div></div>
<div id="game" class="game hidden"><div id="canvas"></div><div class="game-vignette"></div><div class="hud-top"><div class="hud-brand"><span>✦</span> BLACK OPS <small> / OPÉRATION SILLAGE</small></div><button id="pause" class="hud-button">Ⅱ <span>PAUSE</span></button></div><div class="objective" aria-live="polite"><div class="objective-label"><span>◆</span> OBJECTIF ACTUEL <b id="objective-step">01 / 03</b></div><strong id="objective-title">Établir le contact</strong><p id="objective-copy">Rejoignez la radio dans la base.</p><div class="objective-progress"><i id="progress"></i></div></div><div class="compass"><span>O</span><span>NO</span><b>N</b><span>NE</span><span>E</span><div class="compass-tick"></div></div><div class="minimap"><div class="map-grid"></div><div id="map-target" class="map-target">◆</div><div class="map-player">▲</div><span class="map-n">N</span></div><div class="map-caption">RADAR <span> / OBJECTIF RELATIF</span><div id="destination-hud"></div></div><div class="crosshair" id="crosshair"><i></i><i></i></div><div class="hit-marker" id="hit-marker" aria-hidden="true">×</div><div id="prompt" class="prompt hidden"></div><div id="toast" class="toast hidden" role="status"></div><div class="hud-bottom"><div class="field-status"><small>STATUT DE MISSION</small><strong>RECONNAISSANCE</strong><span>ZONE DE KALLISTI</span></div><div class="hud-hint">ZQSD <span>SE DÉPLACER</span> &nbsp; · &nbsp; CLIC <span>TIRER</span> &nbsp; · &nbsp; R <span>RECHARGER</span> &nbsp; · &nbsp; E <span>INTERAGIR</span></div><div class="equipment"><small>ÉQUIPEMENT</small><strong id="equipment-name">CARABINE S-01</strong><div class="ammo"><span id="ammo-count">30</span><em> / <span id="ammo-reserve">120</span></em></div><p id="reload-status">R &nbsp; RECHARGER &nbsp; · &nbsp; 1 / 2 &nbsp; ÉQUIPEMENT</p><div class="reload-track"><i id="reload-progress"></i></div></div></div><div id="lock-hint" class="lock-hint">CLIQUEZ POUR REPRENDRE LE CONTRÔLE</div><div class="mobile-controls"><div id="joystick" class="joystick"><div id="stick"></div></div><div class="touch-weapons"><button id="touch-fire" aria-label="Tirer, maintenir pour la carabine">TIR</button><button id="touch-reload">R</button><button id="touch-switch">1 / 2</button></div><div class="touch-buttons"><button id="touch-interact">E<br/><small>INTERAGIR</small></button><button id="touch-jump">↑<br/><small>SAUTER</small></button><button id="touch-sprint">⇈<br/><small>COURIR</small></button><button id="touch-crouch">⌄<br/><small>BAISSER</small></button></div></div><div id="afk-ui" class="afk-ui hidden" tabindex="-1" aria-label="Mode cinématique"><div class="afk-brand"><b>✦ &nbsp;BLACK OPS</b><span>AFK MODE <i></i> OPÉRATION SILLAGE</span></div><button id="afk-resume">RESUME GAME <span>→</span></button></div></div>
<div id="loading" class="overlay loading hidden" role="status"><div><div class="eyebrow"><span></span> OPÉRATION SILLAGE</div><h2>PRÉPARATION DE LA MISSION</h2><p>Chargement de l’équipement et du terrain…</p></div></div>
<div id="pause-overlay" class="overlay hidden"><section class="dialog pause-dialog"><div class="eyebrow"><span></span> MISSION EN COURS</div><h2>PAUSE<span>.</span></h2><p>Votre progression est sauvegardée localement.</p><button id="resume" class="primary">REPRENDRE <span class="arrow">→</span></button><button id="afk-start" class="secondary afk-entry">AFK MODE <span class="afk-tag">SÉQUENCE CINÉMATIQUE</span><span class="arrow">→</span></button><button class="secondary" data-panel="map">CARTE LOCALE <span class="arrow">→</span></button><button class="secondary" data-panel="briefing">DOSSIER DE MISSION <span class="arrow">→</span></button><button class="secondary" data-panel="settings">PARAMÈTRES <span class="arrow">→</span></button><button class="secondary" data-panel="controls">COMMANDES <span class="arrow">→</span></button><button id="quit" class="secondary">QUITTER LA MISSION <span class="arrow">→</span></button></section></div>`;

let lastUiSound=0;
function uiSound(name,force=false){const now=performance.now();if(!force&&now-lastUiSound<100)return;lastUiSound=now;audio.play(name,{category:'ui',gain:.32});}
document.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&b.closest('#menu,#intro,#panel,#pause-overlay,#afk-ui')&&e.pointerType!=='touch'&&!b.contains(e.relatedTarget))uiSound('uiHover');});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!b.closest('#menu,#intro,#panel,#pause-overlay,#afk-ui'))return;const id=b.id;uiSound(id==='new-game'||id==='deploy'||id==='continue'||id==='resume'||id==='afk-resume'?'uiConfirm':b.classList.contains('close')||id==='quit'?'uiClose':b.dataset.panel||id==='afk-start'?'uiOpen':'uiClick',true);});
document.addEventListener('input',e=>{if(e.target.closest('#panel')&&e.target.matches('input,select'))uiSound('uiToggle');});
document.addEventListener('change',e=>{if(e.target.closest('#panel')&&e.target.matches('select'))uiSound('uiTab');});
const $ = (s) => document.querySelector(s);
const show = (id) => $(id).classList.remove('hidden');
const hide = (id) => $(id).classList.add('hidden');
function updateContinue() { const result=saveStatus(),button=$('#continue');button.disabled=result.status!=='valid';button.title=result.status==='valid'?'Reprendre votre progression sauvegardée':result.status==='invalid'?'Sauvegarde illisible conservée':'Aucune sauvegarde locale';$('#save-warning').textContent=result.status==='invalid'?'Sauvegarde illisible conservée. Une nouvelle partie la remplacera.':result.status==='unavailable'?'Stockage local indisponible : la progression ne pourra pas être enregistrée.':''; }
updateContinue();
function openPanel(name) {
  const content = $('#panel-content');
  const guide = `<div class="control-guide"><b>COMMANDES</b><p>ZQSD / WASD — Se déplacer<br>Souris — Regarder autour<br>Shift — Courir &nbsp; · &nbsp; Espace — Sauter<br>C — S’accroupir &nbsp; · &nbsp; E — Interagir<br>Clic gauche — Tirer (maintenir pour la carabine) &nbsp; · &nbsp; R — Recharger<br>1 / 2 — Changer d’équipement &nbsp; · &nbsp; Échap — Pause</p><p>Sur mobile : joystick à gauche, regard à droite, maintenir TIR pour la carabine.</p></div>`;
  if(name==='install'){content.innerHTML=`<div class="eyebrow"><span></span> APPLICATION</div><h2>INSTALLER<span>.</span></h2><div id="install-options"></div>`;renderInstallOptions();}
  else if(name==='map' && game){openWorldMap(content,game);}
  else if(name==='briefing' && game){openBriefing(content,game);}
  else if (name === 'settings') {
    content.innerHTML = `<div class="eyebrow"><span></span> CONFIGURATION</div><h2>PARAMÈTRES<span>.</span></h2><p>Les changements s’appliquent immédiatement. L’anticrénelage dépend du prochain lancement.</p><div class="settings-grid">
      <label>QUALITÉ GRAPHIQUE <select id="quality"><option value="low">POTATO — Basse</option><option value="medium">BALANCED — Équilibrée</option><option value="high">OVERRIDE — Élevée</option></select></label>
      <label>ÉCHELLE DE RENDU <select id="render-scale"><option value="0.5">50 %</option><option value="0.75">75 %</option><option value="1">100 %</option></select></label>
      <label>SENSIBILITÉ <input id="sensitivity" type="range" min="0.5" max="2" step="0.1" value="${settings.sensitivity}"></label>
      <label>VOLUME GÉNÉRAL <input id="volume" type="range" min="0" max="1" step="0.05" value="${settings.volume}"></label>
      <label>VOLUME MUSIQUE <input id="music-volume" type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}"></label>
      <label>VOLUME EFFETS <input id="sfx-volume" type="range" min="0" max="1" step="0.05" value="${settings.sfxVolume}"></label>
      <label>VOLUME AMBIANCE <input id="ambience-volume" type="range" min="0" max="1" step="0.05" value="${settings.ambienceVolume}"></label>
      <label>VOLUME INTERFACE <input id="ui-volume" type="range" min="0" max="1" step="0.05" value="${settings.uiVolume}"></label>
      <label>VOLUME VOIX — AUCUNE VOIX DANS CE PROTOTYPE <input id="voice-volume" type="range" min="0" max="1" step="0.05" value="${settings.voiceVolume}"></label>
      <label class="check-option"><input id="listening-music" type="checkbox" ${settings.listeningMusic?'checked':''}> I’M LISTENING TO MUSIC — COUPER L’AUDIO DU JEU</label>
      <label>CHAMP DE VISION <input id="fov" type="range" min="55" max="85" step="1" value="${settings.fov}"></label>
      <label class="check-option"><input id="camera-motion" type="checkbox" ${settings.cameraMotion?'checked':''}> MOUVEMENTS DE CAMÉRA</label></div><p id="settings-message" role="status"></p>${guide}`;
    $('#quality').value=settings.quality;$('#render-scale').value=String(settings.renderScale);
    const apply = () => {
      const previousQuality=settings.quality;
      Object.assign(settings,normalizeSettings({quality:$('#quality').value,renderScale:Number($('#render-scale').value),sensitivity:Number($('#sensitivity').value),volume:Number($('#volume').value),musicVolume:Number($('#music-volume').value),sfxVolume:Number($('#sfx-volume').value),ambienceVolume:Number($('#ambience-volume').value),uiVolume:Number($('#ui-volume').value),voiceVolume:Number($('#voice-volume').value),listeningMusic:$('#listening-music').checked,fov:Number($('#fov').value),cameraMotion:$('#camera-motion').checked}));
      if(game)game.applySettings({rebuild:previousQuality!==settings.quality});else audio.setVolume();
      try { localStorage.setItem('blackops-settings', JSON.stringify(settings)); } catch { $('#settings-message').textContent = 'Enregistrement des paramètres indisponible sur cet appareil.'; }
    };
    for(const input of content.querySelectorAll('input, select'))input.addEventListener(input.tagName==='SELECT'||input.type==='checkbox'?'change':'input',apply);
  } else if(name==='controls') content.innerHTML=`<div class="eyebrow"><span></span> GUIDE DE TERRAIN</div><h2>COMMANDES<span>.</span></h2>${guide}`;
  else content.innerHTML = `<div class="eyebrow"><span></span> À PROPOS</div><h2>CRÉDITS<span>.</span></h2><p>BLACK OPS — Opération Sillage</p><div class="control-guide"><b>UN PROTOTYPE INDÉPENDANT</b><p>Une expérience de reconnaissance sur l’île fictive de Kallisti, conçue avec Three.js et WebGL.</p><p>Bras et animations : <a href="https://sketchfab.com/3d-models/fps-pistol-animations-0d7a343dcb6f401197a73c91aee93f6d" target="_blank" rel="noopener noreferrer">Cransh</a>, bumstrum et raimeiyonke ; carabine : <a href="https://sketchfab.com/3d-models/m4a1-40d8ef818c7549a896371cbb1f64fec6" target="_blank" rel="noopener noreferrer">Firewarden</a>, bras bumstrum et rig Cransh. Assets adaptés, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Commando AFK : <a href="https://sketchfab.com/3d-models/military-tactical-suit-lowpolygameready-ef698ce36b1545a78ce592dd3db4c7ed" target="_blank" rel="noopener noreferrer">DanlyVostok</a> et animations issues du rig de <a href="https://sketchfab.com/3d-models/free-military-soldier-rigged-e9c56308a67d4a3db62e914fafa4d198" target="_blank" rel="noopener noreferrer">BAMEN</a>, CC BY 4.0 ; animations Quaternius CC0. Autres ressources : ASSET-CREDITS.md.</p></div>`;
  show('#panel');
}
function renderInstallOptions() {
  const target=$('#install-options');if(!target)return;
  if(installed){target.innerHTML='<p>BLACK OPS est déjà ouvert comme application installée.</p>';return;}
  target.innerHTML=`${installPrompt?'<button id="install-native" class="secondary install-button">INSTALLER L’APPLICATION <span class="arrow">→</span></button>':''}<p id="install-message" role="status"></p><div class="control-guide"><b>INSTALLATION MANUELLE</b><p>iPhone / iPad : dans Safari, touchez Partager puis « Sur l’écran d’accueil ».<br>Android : dans le menu du navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».<br>Ordinateur : utilisez l’icône d’installation ou le menu de votre navigateur compatible.</p><p>Une connexion est nécessaire au premier lancement et pour télécharger les ressources. La disponibilité de l’installation dépend du navigateur.</p></div>`;
  const button=target.querySelector('#install-native');if(button)button.onclick=async()=>{
    const prompt=installPrompt;if(!prompt)return;installPrompt=null;button.disabled=true;
    try {await prompt.prompt();const result=await prompt.userChoice;if(result?.outcome!=='accepted')target.querySelector('#install-message').textContent='Installation annulée. Vous pouvez utiliser les instructions ci-dessous.';}
    catch(error){console.warn('Installation indisponible',error);target.querySelector('#install-message').textContent='Installation indisponible. Utilisez le menu du navigateur.';}
  };
}
document.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => openPanel(b.dataset.panel));
$('.close').onclick = () => hide('#panel');
$('#panel').onclick = e => { if (e.target.id === 'panel'){hide('#panel');uiSound('uiClose',true);} };
$('#new-game').onclick = () => { if (['valid','invalid'].includes(saveStatus().status) && !confirm('Commencer une nouvelle partie remplacera votre sauvegarde. Continuer ?')) return;  hide('#menu'); show('#intro'); screen = 'intro'; };
$('#continue').onclick = () => startGame(saved());
$('#deploy').onclick = $('#skip').onclick = () => startGame(null);
async function startGame(save) {
  hide('#menu'); hide('#intro'); show('#game');show('#loading'); screen = 'loading';
  try {
    game = new Game($('#canvas'), settings, save, { objective: updateObjective, prompt: updatePrompt, toast, map: updateMap, hit: showHit, pause: pauseGame }, audio);
    game.soundscape.resume();updateObjective(game.stage, game.harbourVisited);await game.equipment.ready;await audio.prepareShots();hide('#loading');screen='game';game.start();
  } catch (err) { console.error(err);game?.destroy({save:false});game=null;hide('#loading'); hide('#game'); show('#menu'); screen = 'menu';alert('La mission n’a pas pu démarrer. Vérifiez WebGL et les fichiers du jeu, puis réessayez.'); }
}
function openBriefing(content,game){
  const done=[game.stage>=1,game.stage>=2,game.harbourVisited];
  content.innerHTML=`<div class="eyebrow"><span></span> ARCHIVES / OPÉRATION SILLAGE</div><h2>DOSSIER<span>.</span></h2><p>Une transmission inhabituelle a été interceptée près de Kallisti. L’opérateur Le Goff doit établir le contact, observer la côte puis inspecter la balise du port.</p><img class="briefing-image" src="/images/operation-coast.png" alt="Illustration de la côte de Kallisti"><div class="briefing-steps">${['Utiliser la radio de la base','Observer la côte depuis le belvédère','Inspecter la balise du port'].map((x,i)=>`<p><b>${done[i]?'✓ TERMINÉ':i===game.stage&&!game.harbourVisited?'◆ EN COURS':'○ À VENIR'}</b> &nbsp; ${x}</p>`).join('')}</div><p>Il s’agit des étapes de l’unique mission jouable ; les étapes terminées restent consultables ici.</p>`;
}
function updateObjective(stage, harbourVisited = false) {
  const titles = ['Établir le contact', 'Rejoindre le belvédère', harbourVisited ? 'Reconnaissance terminée' : 'Explorer le port'];
  const copies = ['Trouvez la radio près du poste de commandement.', 'Suivez le marqueur jusqu’au point d’observation côtier.', harbourVisited ? 'Balise inspectée. Exploration libre autorisée.' : 'Suivez la route côtière et inspectez la balise du port.'];
  $('#objective-step').textContent = `${String(stage+1).padStart(2, '0')} / 03`; $('#objective-title').textContent = titles[stage]; $('#objective-copy').textContent = copies[stage]; $('#progress').style.width = `${harbourVisited ? 100 : stage * 100 / 3}%`;
}
function updatePrompt(text) { $('#prompt').textContent = text || ''; $('#prompt').classList.toggle('hidden', !text); }
let hitTimer;
function showHit() { const marker=$('#hit-marker'); marker.classList.add('visible');clearTimeout(hitTimer);hitTimer=setTimeout(()=>marker.classList.remove('visible'),220); }
let toastTimer;
function toast(text) { $('#toast').textContent = text; show('#toast'); clearTimeout(toastTimer); toastTimer = setTimeout(() => hide('#toast'), 5000); }
function updateMap(x,z,tx,tz,yaw) { const destination=PLACES.find(p=>p.id===game?.destination);$('#destination-hud').textContent=destination?`⌖ ${destination.name} · ${Math.round(Math.hypot(destination.x-x,destination.z-z))} m`:''; const marker = $('#map-target'); marker.style.left = `${Math.max(8,Math.min(92,50+(tx-x)*.6))}%`; marker.style.top = `${Math.max(8,Math.min(92,50+(tz-z)*.6))}%`; marker.style.display = game?.stage === 2 && game?.harbourVisited ? 'none' : ''; $('.map-player').style.transform = `translate(-50%, -50%) rotate(${-yaw}rad)`; const degrees = ((-yaw * 180 / Math.PI) % 360 + 360) % 360; const direction = ['N','NE','E','SE','S','SO','O','NO'][Math.round(degrees / 45) % 8]; $('.compass').innerHTML = `<b>${direction} &nbsp; ${String(Math.round(degrees)%360).padStart(3,'0')}°</b><div class="compass-tick"></div>`; }
function pauseGame() { if (screen !== 'game') return; screen = 'paused'; game.pause(); show('#pause-overlay');uiSound('uiOpen',true); }
$('#pause').onclick = pauseGame;

$('#afk-start').onclick = async () => {
  if(screen!=='paused')return;
  screen='afk-loading';const button=$('#afk-start'), buttons=[...document.querySelectorAll('#pause-overlay button')];buttons.forEach(b=>b.disabled=true);button.firstChild.textContent='CHARGEMENT… ';game.soundscape.prepareCinematic();
  try {
    await game.cinematic.load();
    if(screen!=='afk-loading')return;
    game.cinematic.enter();screen='afk-transition';$('#game').classList.add('afk');show('#afk-ui');$('#pause-overlay').classList.add('leaving');await new Promise(resolve=>setTimeout(resolve,300));hide('#pause-overlay');$('#pause-overlay').classList.remove('leaving');screen='afk';$('#afk-ui').focus();
  } catch(err) { game.soundscape.leaveCinematic();console.error(err);screen='paused';toast('Séquence cinématique indisponible.');alert('Séquence cinématique indisponible : vérifiez les fichiers du jeu.'); }
  finally {buttons.forEach(b=>b.disabled=false);button.firstChild.textContent='AFK MODE ';}
};
function exitAfk(){if(screen!=='afk')return;game.cinematic.leave();hide('#afk-ui');$('#game').classList.remove('afk');screen='game';game.resume();}
$('#afk-resume').onclick=exitAfk;
$('#resume').onclick = () => { hide('#pause-overlay'); screen = 'game'; game.resume(); };
$('#quit').onclick = () => { game.destroy(); game = null; hide('#pause-overlay'); hide('#game'); show('#menu'); screen = 'menu';updateContinue(); };
window.addEventListener('keydown', e => { if (e.key === 'Escape') { if(screen==='afk'){exitAfk();return;} if(screen==='afk-loading'||screen==='afk-transition')return; if (!$('#panel').classList.contains('hidden')) {hide('#panel');uiSound('uiClose',true);} else if (screen === 'game') pauseGame(); else if (screen === 'paused') $('#resume').click(); } });
if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.error));
