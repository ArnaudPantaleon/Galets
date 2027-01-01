/* Galets : cartes organiques pour Home Assistant, sans dépendance. */
import { tr, LIEU, FR } from "./langue.js";
import { RAYONS, lireMots, rayonDe } from "./rayons.js";
import { vide, premier } from "./vide.js";
const CALM = matchMedia("(prefers-reduced-motion: reduce)");

const BASE = `
:host{display:block;height:100%;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff;
  animation:arrive .5s cubic-bezier(.3,1.4,.5,1) backwards}
ha-card{height:100%;box-sizing:border-box;overflow:hidden;color:#fff;
  background:linear-gradient(155deg,rgba(28,28,36,.44),rgba(20,20,28,.28));
  backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
  border:1px solid rgba(255,255,255,.14);border-top-color:rgba(255,255,255,.24);
  border-radius:38px 18px 34px 22px;box-shadow:0 8px 24px rgba(0,0,0,.26),inset 0 1px 0 rgba(255,255,255,.08)}
@media (hover:hover){ha-card{transition:filter .3s,border-color .3s,border-radius .5s,transform .2s}
  ha-card:hover{filter:brightness(1.15);border-top-color:rgba(255,255,255,.5)}}
button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;-webkit-tap-highlight-color:transparent}
button:focus-visible,[role=button]:focus-visible{outline:2px solid #fff;outline-offset:2px}
.blob{flex:none;display:grid;place-items:center;width:42px;height:42px;background:var(--accent);
  border-radius:62% 38% 55% 45%/48% 55% 45% 52%;animation:morph var(--tempo,6s) steps(30) infinite}
@keyframes arrive{from{opacity:0;transform:translateY(14px) scale(.94)}}
/* en attente de la première réponse d'un appareil : la carte pulse, son icône tourne */
:host([attente]) ha-card{animation:attente 1.2s ease-in-out infinite}
:host([attente]) .blob{animation:morph 1.2s linear infinite,tourne 1.2s linear infinite}
@keyframes attente{50%{opacity:.45}}
@keyframes tourne{to{transform:rotate(360deg)}}
@keyframes morph{50%{border-radius:42% 58% 38% 62%/60% 40% 60% 40%;transform:scale(1.08) rotate(6deg)}}
@media (prefers-reduced-motion:reduce){:host,*{animation:none!important;transition:none!important}}
`;

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

const icon = (name) => {
  const node = el("ha-icon");
  node.setAttribute("icon", name);
  return node;
};

/* cartes créées, pour les effets de saison (galets-saisons.js) */
const SURFACES = (window.galetsSurfaces ??= new Set());

/** Socle commun : configuration, rendu initial, mise à jour seulement si une entité suivie change. */
/* au-delà, l'appareil est considéré comme réellement hors ligne */
const ATTENTE_MAX = 90000;
const attend = (s) => (s?.state === "unavailable" || s?.state === "unknown") && Date.now() - Date.parse(s.last_changed) < ATTENTE_MAX;

class Galet extends HTMLElement {
  static rows = "auto";
  static columns = "full";

  setConfig(config) {
    this.config = config;
  }
  getGridOptions() {
    return { columns: this.constructor.columns, rows: this.constructor.rows };
  }
  getCardSize() {
    return 1;
  }
  watched() {
    return this.config.entity ? [this.config.entity] : [];
  }
  /* rend le message à afficher s'il manque un appareil, rien sinon */
  completer() {}
  prendre(hass, domaine, texte) {
    if (this.config.entity) return;
    const entity = premier(hass, domaine);
    if (!entity) return texte;
    this.config = { ...this.config, entity };
  }
  set hass(hass) {
    this._hass = hass;
    const first = !this._construit;
    if (first) {
      /* réglage laissé vide : la carte prend ce qu'elle trouve dans la maison */
      const manque = this.completer(hass);
      vide(this, manque);
      if (manque) return;
      this._construit = true;
      SURFACES.add(this);
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      root.append(el("style", "", BASE + this.constructor.css));
      this.build(root);
    }
    const states = this.watched().map((id) => hass.states[id]);
    if (first || states.some((s, i) => s !== this._seen[i])) {
      this._seen = states;
      this.signalerAttente(states);
      this.update();
    }
  }
  signalerAttente(states) {
    clearTimeout(this._finAttente);
    this.attente = states.some(attend);
    this.toggleAttribute("attente", this.attente);
    if (!this.attente) return;
    /* l'appareil n'a jamais répondu : on arrête d'animer et on affiche son état */
    const fin = Math.max(...states.filter(attend).map((s) => Date.parse(s.last_changed))) + ATTENTE_MAX - Date.now();
    this._finAttente = setTimeout(() => { this.signalerAttente(states); this.update(); }, fin + 50);
  }
  get hass() {
    return this._hass;
  }
  state(id = this.config.entity) {
    return this._hass.states[id];
  }
  label(stateObj = this.state()) {
    return this.config.name ?? stateObj?.attributes.friendly_name ?? this.config.entity;
  }
  text(stateObj) {
    if (!stateObj) return tr("Introuvable");
    return this._hass.formatEntityState?.(stateObj) ?? stateObj.state;
  }
  moreInfo(entityId = this.config.entity) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
  }
  build() {}
  update() {}
}

class GaletsTitre extends Galet {
  static css = `
  .t{display:flex;align-items:center;gap:12px;min-height:52px;padding:14px 6px 8px;box-sizing:border-box;font-weight:700;font-size:17px;
    text-shadow:0 1px 6px rgba(0,0,0,.6)}
  i{flex:1;height:6px;border-radius:6px;background:linear-gradient(90deg,rgba(255,255,255,.3),rgba(255,255,255,.08))}
  ha-icon{animation:sway 4s ease-in-out infinite}
  @keyframes sway{50%{transform:rotate(9deg)}}`;

  build(root) {
    const row = el("div", "t");
    this.title_ = el("span");
    row.append(icon(this.config.icon ?? "mdi:circle"), this.title_, el("i"));
    root.append(row);
  }
  update() {
    const hour = new Date().getHours();
    const greeting = hour < 5 ? tr("Encore debout ?") : hour < 18 ? tr("Bonjour") : tr("Bonsoir");
    this.title_.textContent = this.config.salut ? greeting : this.config.name;
  }
}

/* Noms trop longs : tous sont mesurés ensemble, une fois par image, pour ne calculer la mise en page qu'une fois. */
const A_MESURER = new Set();
const mesurerNoms = () => {
  const cartes = [...A_MESURER];
  A_MESURER.clear();
  const lues = cartes.map((c) => [c, c.name_, c.name_.textContent + c.name_.clientWidth])
    .filter(([c, n, cle]) => cle !== c.defile || (c.bouge && !n.firstElementChild));
  for (const [c, n, cle] of lues) { c.defile = cle; c.anim?.cancel(); n.textContent = n.textContent; }
  const depassent = lues.map(([, n]) => n.scrollWidth - n.clientWidth);
  lues.forEach(([c, n], i) => {
    const d = depassent[i];
    c.bouge = d > 1 && !CALM.matches;
    n.style.textOverflow = c.bouge ? "clip" : "";
    if (!c.bouge) return;
    const texte = el("span", "", n.textContent);
    texte.style.display = "inline-block";
    n.replaceChildren(texte);
    c.anim = texte.animate([{ transform: "translateX(0)" }, { transform: "translateX(0)", offset: .1 }, { transform: `translateX(-${d}px)`, offset: .9 }, { transform: `translateX(-${d}px)` }],
      { duration: 1800 + d * 45, iterations: Infinity, direction: "alternate", easing: "linear" });
  });
};

class GaletsTuile extends Galet {
  static columns = 6;
  static css = `
  ha-card{position:relative;transition:border-radius .5s,transform .2s}
  ha-card::before{content:"";position:absolute;inset:0;background:var(--accent);opacity:.4;pointer-events:none;
    -webkit-mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.4) 55%,rgba(0,0,0,.08));mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.4) 55%,rgba(0,0,0,.08))}
  ha-card.on::before{opacity:.72;-webkit-mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.7));mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.7))}
  ha-card.on .blob{box-shadow:0 0 0 2px rgba(255,255,255,.75)}
  button{position:relative}
  ha-card.on{border-color:var(--accent);box-shadow:0 0 16px var(--accent);animation:breathe 4s ease-in-out infinite}
  ha-card.alert{border:2px solid #ff5252;box-shadow:0 0 18px rgba(255,82,82,.65)}
  ha-card:active{transform:scale(.95)}
  button{display:flex;align-items:center;gap:10px;width:100%;height:100%;min-height:56px;padding:7px 12px 7px 8px;text-align:left}
  .txt{min-width:0;line-height:1.3}
  b,small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  b{font-size:13px}small{font-size:11px;opacity:.85}
  @keyframes breathe{50%{border-radius:22px 34px 20px 36px}}
  .avec-loin button:first-child{padding-right:42px}
  .avec-loin b,.avec-loin small{white-space:normal;line-height:1.2}
  button.loin{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:32px;height:32px;min-height:0;padding:0;
    justify-content:center;border-radius:50%;background:rgba(0,0,0,.35);opacity:.6;--mdc-icon-size:18px}
  button.loin[aria-pressed="true"]{background:#fff;color:#111;opacity:1}`;
  completer(hass) {
    if (this.config.entity) return;
    const entity = premier(hass, "light") ?? premier(hass, "switch") ?? premier(hass, "sensor");
    if (!entity) return tr("Aucun appareil à afficher pour l’instant.");
    this.config = { ...this.config, entity };
  }

  watched() {
    return [this.config.entity, this.config.absent].filter(Boolean);
  }

  build(root) {
    this.style.setProperty("--accent", this.config.accent ?? "#0097b2");
    this.style.setProperty("--tempo", this.config.tempo ?? "6s");
    this.card = el("ha-card");
    const button = el("button");
    const blob = el("span", "blob");
    const text = el("span", "txt");
    this.name_ = el("b");
    this.value_ = el("small");
    this.icon_ = this.config.icon ? icon(this.config.icon) : el("ha-state-icon");
    blob.append(this.icon_);
    text.append(this.name_, this.value_);
    button.append(blob, text);
    this.card.append(button);

    if (this.config.absent) {
      this.card.classList.add("avec-loin");
      this.loin = el("button", "loin");
      this.loin.setAttribute("aria-label", tr("Seulement si je suis absent"));
      this.loin.title = tr("Seulement si je suis absent");
      this.loin.append(icon("mdi:home-export-outline"));
      this.loin.onclick = () => this.hass.callService("homeassistant", "toggle", { entity_id: this.config.absent });
      this.card.append(this.loin);
    }
    root.append(this.card);
    this.holdToInspect(button);
    new ResizeObserver(() => this.defiler()).observe(this.name_);
  }
  /* un nom trop long défile, les autres ne bougent pas */
  defiler() {
    if (!A_MESURER.size) requestAnimationFrame(mesurerNoms);
    A_MESURER.add(this);
  }
  /** Toucher : agit (ou ouvre la fiche). Appui long : ouvre la fiche. */
  holdToInspect(button) {
    let timer, held;
    button.onpointerdown = () => {
      held = false;
      timer = setTimeout(() => { held = true; this.moreInfo(); }, 500);
    };
    button.onpointerup = button.onpointerleave = button.onpointercancel = () => clearTimeout(timer);
    button.oncontextmenu = (e) => e.preventDefault();
    button.onclick = () => {
      if (held) return;
      if (this.config.toggle) this.hass.callService("homeassistant", "toggle", { entity_id: this.config.entity });
      else this.moreInfo();
    };
  }
  update() {
    const s = this.state();
    this.name_.textContent = this.label(s);
    this.defiler();
    const loin = this.config.absent && this.state(this.config.absent)?.state === "on";
    this.value_.textContent = this.attente ? tr("Chargement…") : loin && s?.state === "on" ? tr("Si absent") : this.text(s);
    this.loin?.setAttribute("aria-pressed", String(Boolean(loin)));
    if (!this.config.icon) Object.assign(this.icon_, { hass: this.hass, stateObj: s });
    const on = s?.state === "on";
    this.card.classList.toggle("on", on && Boolean(this.config.toggle));
    this.card.classList.toggle("alert", on && Boolean(this.config.alerte));
  }
}

/** Une porte, tous ses réglages d'alerte : une ligne = un interrupteur (qui peut piloter plusieurs entités). */
class GaletsNotif extends Galet {
  static css = `
  ha-card{position:relative;padding:10px 14px 8px}
  ha-card::before{content:"";position:absolute;inset:0;background:var(--accent);opacity:.4;pointer-events:none;
    -webkit-mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.4) 55%,rgba(0,0,0,.08));mask-image:linear-gradient(105deg,#000,rgba(0,0,0,.4) 55%,rgba(0,0,0,.08))}
  header,.ligne{position:relative;display:flex;align-items:center;gap:10px}
  header{font-weight:700;font-size:14px;padding-bottom:4px}
  .ligne{width:100%;min-height:44px;padding:0;text-align:left;font-size:13px;--mdc-icon-size:20px}
  .ligne span{flex:1}
  .ligne i{position:relative;width:44px;height:24px;flex:none;border-radius:12px;background:rgba(0,0,0,.45);
    box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);transition:background .25s}
  .ligne i::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;opacity:.75;transition:transform .25s,opacity .25s}
  .ligne[aria-checked="true"] i{background:var(--accent);box-shadow:inset 0 0 0 2px rgba(255,255,255,.75)}
  .ligne[aria-checked="true"] i::after{transform:translateX(20px);opacity:1}`;

  watched() {
    return (this.config.lignes ??= []).flatMap((l) => l.entities);
  }
  getCardSize() {
    return 3;
  }
  build(root) {
    this.style.setProperty("--accent", this.config.accent ?? "#0097b2");
    const card = el("ha-card");
    const head = el("header");
    head.append(icon(this.config.icon ?? "mdi:bell"), el("span", "", this.config.name));
    card.append(head);
    this.lignes_ = (this.config.lignes ??= []).map((ligne) => {
      const button = el("button", "ligne");
      button.setAttribute("role", "switch");
      button.append(icon(ligne.icon), el("span", "", ligne.label), el("i"));
      button.onclick = () => {
        const service = button.getAttribute("aria-checked") === "true" ? "turn_off" : "turn_on";
        this.hass.callService("homeassistant", service, { entity_id: ligne.entities });
      };
      card.append(button);
      return button;
    });
    root.append(card);
  }
  update() {
    this.config.lignes.forEach((ligne, i) => {
      const on = ligne.entities.some((id) => this.state(id)?.state === "on");
      this.lignes_[i].setAttribute("aria-checked", String(on));
    });
  }
}

const LECTEUR = `
.lg{position:relative;display:flex;align-items:center;gap:8px;height:46px;padding:0 12px;overflow:hidden;color:#fff;font:600 11px Montserrat,sans-serif;
  border-radius:26px 14px 24px 16px;background:rgba(255,255,255,.1);user-select:none;-webkit-user-select:none}
.lg[hidden]{display:none}
.lg .eau{position:absolute;left:0;top:0;bottom:0;pointer-events:none}
.lg .corps{position:absolute;left:0;top:0;bottom:0;right:11px;background:var(--primary-color,#f472b6)}
.lg .eau svg{position:absolute;right:-12px;top:0;width:24px;height:184px;overflow:visible;fill:var(--primary-color,#f472b6);animation:lg-coule 2.4s linear infinite}
.lg .eau svg+svg{right:-17px;opacity:.45;animation-duration:3.7s;animation-direction:reverse}
.lg .eau i{position:absolute;bottom:-8px;width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.55);animation:lg-bulle 3s ease-in infinite}
.lg:not(.joue) .eau *{animation-play-state:paused}
.lg .piste{position:absolute;inset:0;cursor:pointer;touch-action:none}
.lg button{position:relative;transform:none;flex:none;display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;background:none;color:#fff;cursor:pointer;
  --mdc-icon-size:24px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.55))}
.lg button:active{scale:.88}
.lg button:disabled{opacity:.3;cursor:default}
.lg .temps{position:relative;margin-left:auto;pointer-events:none;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px rgba(0,0,0,.7)}
@keyframes lg-coule{to{transform:translateY(-92px)}}
@keyframes lg-bulle{to{transform:translateY(-58px);opacity:0}}
@media (prefers-reduced-motion:reduce){.lg *{animation:none!important}}
`;

/** Chronologie des clips enregistrés : lecteur et liste. Fichiers : camera_type_AAAA-MM-JJ_HH-MM-SS.mp4 */
const CLIP = /^(.+?)(?:_(mouvement|sonnette))?_(\d{4}-\d\d-\d\d)_(\d\d)-(\d\d)-(\d\d)(?:_\d+)?\.mp4$/;
const GENRES = {
  mouvement: { nom: tr("Mouvement"), icon: "mdi:motion-sensor", couleur: "var(--primary-color,#f472b6)" },
  sonnette: { nom: tr("Sonnette"), icon: "mdi:bell-ring", couleur: "var(--accent-color,#2dd4bf)" },
};

class GaletsChrono extends Galet {
  static css = LECTEUR + `
  :host{height:auto}
  .lg{margin-top:8px}
  .barre button{border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
  ha-card{padding:10px;border-radius:30px 18px 28px 20px}
  ha-card:hover{filter:none}
  .puces{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:8px}
  .puces button{flex:none;display:flex;align-items:center;gap:5px;min-height:34px;padding:0 13px;border-radius:17px;
    font-size:12px;background:rgba(0,0,0,.35);--mdc-icon-size:16px}
  .puces button[aria-pressed="true"]{background:#fff;color:#111;font-weight:700}
  .ecran{position:relative;aspect-ratio:16/9;background:#000;border-radius:18px;overflow:hidden}
  video{width:100%;height:100%;object-fit:contain;display:block}
  .vide{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:16px;font-size:13px;opacity:.8;background:#000}
  [hidden]{display:none!important}
  .direct{position:absolute;inset:0;display:grid;align-items:center;background:#000}
  .agrandir{position:absolute;top:8px;right:8px;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.55)}
  .barre button.live{display:flex;gap:6px;width:auto;padding:0 13px;border-radius:20px;font-size:12px;font-weight:700}
  .live i{width:8px;height:8px;border-radius:50%;background:var(--primary-color,#f472b6)}
  .barre button.live[aria-pressed="true"]{background:var(--primary-color,#f472b6);color:var(--text-primary-color,#111)}.live[aria-pressed="true"] i{background:currentColor}
  .barre{display:flex;align-items:center;gap:6px;padding:6px 0}
  .barre div{flex:1;min-width:0;line-height:1.3}
  b,small{display:block}b{font-size:13px}small{font-size:11px;opacity:.8}
  .barre button,.barre a{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,.35);color:#fff}
  .barre button:disabled{opacity:.3;cursor:default}
  .liste{display:grid;gap:6px;max-height:332px;overflow-y:auto}
  .tri{display:flex;justify-content:space-between;gap:8px}.genres{flex:none}.tri .puces button{padding:0 10px}.genres button:has(ha-icon) span{display:none}
  .jour{display:flex;align-items:center;min-width:0;height:34px;border-radius:17px;background:rgba(0,0,0,.35);--mdc-icon-size:20px}
  .jour button{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%}
  .jour button:disabled{opacity:.3;cursor:default}
  .jour .date{width:auto;border-radius:17px;display:flex;align-items:center;justify-content:center;gap:5px;min-width:96px;height:34px;font-size:12px;font-weight:700;white-space:nowrap;cursor:pointer;--mdc-icon-size:16px}
  /* calendrier maison : les 14 jours encore conservés */
  .cal{max-width:400px;display:grid;grid-template-columns:repeat(7,1fr);gap:5px;padding:8px;margin-bottom:8px;background:rgba(0,0,0,.35);
    border-radius:26px 18px 24px 20px;animation:ouvre .25s ease-out}
  .cal button{display:grid;justify-items:center;gap:1px;padding:6px 0 4px;border-radius:56% 44% 50% 50%/48% 52% 48% 52%;line-height:1.2}
  .cal button small{font-size:10px}.cal button b{font-size:15px}
  .cal button i{width:5px;height:5px;border-radius:50%}.cal button.plein i{background:var(--primary-color,#f472b6)}
  .cal button[aria-pressed="true"]{background:#fff;color:#111}
  @keyframes ouvre{from{opacity:0;transform:translateY(-6px) scale(.97)}}
  .clip{display:flex;align-items:center;gap:10px;width:100%;padding:5px;text-align:left;border-radius:14px;background:rgba(0,0,0,.28);--mdc-icon-size:20px}
  .clip.actif{background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.7)}
  .clip video{width:96px;height:54px;object-fit:cover;border-radius:10px;flex:none;background:#000;pointer-events:none}
  .clip div{flex:1;min-width:0}
  .clip ha-icon{color:var(--c);margin-right:6px}
  /* la sonnette se voit de loin : ligne colorée et cloche animée */
  .clip.sonnette{background:color-mix(in srgb,var(--c) 38%,rgba(0,0,0,.35));box-shadow:inset 0 0 0 2px var(--c)}
  .clip.sonnette.actif{box-shadow:inset 0 0 0 2px #fff}
  .clip.sonnette b{font-size:15px}.clip.sonnette small{font-weight:700;opacity:1}
  .clip.sonnette>ha-icon{display:grid;place-items:center;width:38px;height:38px;margin-right:4px;border-radius:50%;
    background:#fff;color:#111;animation:sonne 2.4s ease-in-out infinite}
  @keyframes sonne{0%,60%,100%{transform:rotate(0)}66%,78%{transform:rotate(16deg)}72%,84%{transform:rotate(-16deg)}}`;

  getCardSize() {
    return 10;
  }
  build(root) {
    this.cameras_ = this.config.cameras ?? [];
    this.filtre = { camera: null, genre: null, jour: null };
    this.clips = [];
    this.urls = new Map();
    const card = el("ha-card");
    this.pCameras = el("div", "puces swiper");
    this.pGenres = el("div", "puces swiper");

    const ecran = el("div", "ecran");
    this.video = el("video");
    this.video.onclick = () => (this.video.paused ? this.video.play().catch(() => {}) : this.video.pause());
    this.video.playsInline = true;
    this.video.onended = () => this.pas(1);
    this.vide = el("div", "vide", tr("Chargement…"));
    this.zoneDirect = el("div", "direct");
    this.zoneDirect.hidden = true;
    const agrandir = el("button", "agrandir");
    agrandir.setAttribute("aria-label", tr("Plein écran et zoom"));
    agrandir.append(icon("mdi:fullscreen"));
    agrandir.onclick = () => this.pleinEcran();
    ecran.append(this.video, this.vide, this.zoneDirect, agrandir);

    const barre = el("div", "barre");
    const bouton = (nom, ic, action) => {
      const b = el("button");
      b.setAttribute("aria-label", nom);
      b.append(icon(ic));
      b.onclick = action;
      return b;
    };
    this.lecteur = lecteurGalet(this.video, { precedent: () => this.pas(-1), suivant: () => this.pas(1) });
    this.avant = this.lecteur.avant;
    this.apres = this.lecteur.apres;
    const muet = bouton(tr("Couper ou remettre le son"), "mdi:volume-high", () => { this.video.muted = !this.video.muted; });
    this.video.onvolumechange = () => muet.firstChild.setAttribute("icon", this.video.muted ? "mdi:volume-off" : "mdi:volume-high");
    const texte = el("div");
    this.titre_ = el("b");
    this.sous_ = el("small");
    texte.append(this.titre_, this.sous_);
    this.lien = el("a");
    this.lien.setAttribute("aria-label", tr("Télécharger le clip"));
    this.lien.append(icon("mdi:download"));
    this.bDirect = el("button", "live");
    this.bDirect.append(el("i"), el("span", "", tr("Direct")));
    this.bDirect.setAttribute("aria-pressed", "false");
    this.bDirect.onclick = () => {
      if (this.enDirect) this.quitterDirect();
      else this.voirDirect(this.filtre.camera ?? this.clipChoisi()?.camera ?? this.cameras_[0]?.id);
    };
    barre.append(texte, this.bDirect, muet, this.lien);
    this.muet = muet;

    this.liste = el("div", "liste");

    const tri = el("div", "tri");
    this.pGenres.classList.add("genres");
    this.pDate = el("button", "date");
    this.texteDate = el("span");
    this.pDate.append(icon("mdi:calendar"), this.texteDate);
    this.calendrier = el("div", "cal");
    this.calendrier.hidden = true;
    this.pDate.setAttribute("aria-expanded", "false");
    this.pDate.onclick = () => this.ouvrirCalendrier(this.calendrier.hidden);
    const fleche = (nom, ic, pas) => {
      const b = el("button");
      b.setAttribute("aria-label", nom);
      b.append(icon(ic));
      b.onclick = () => this.voirJour(this.ilYa(this.recul() - pas));
      return b;
    };
    this.veille = fleche(tr("Jour précédent"), "mdi:chevron-left", -1);
    this.lendemain = fleche(tr("Jour suivant"), "mdi:chevron-right", 1);
    const jour = el("div", "jour");
    jour.append(this.veille, this.pDate, this.lendemain);
    tri.append(jour, this.pGenres);
    card.append(this.pCameras, ecran, this.lecteur.zone, barre, tri, this.calendrier, this.liste);
    root.append(card);
    this.vignettes = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        this.vignettes.unobserve(e.target);
        this.url(e.target.dataset.id).then((u) => (e.target.src = u + "#t=0.5")).catch(() => {});
      }
    });
  }
  connectedCallback() {
    clearInterval(this.minuteur);
    this.minuteur = setInterval(() => this.charger(), 20000);
    if (this.shadowRoot && this.hass) this.ouvrirDirect();
  }
  /* option « direct » : la carte s'ouvre sur une caméra en direct, à chaque affichage */
  ouvrirDirect() {
    if (!this.config.direct || this.ouvert || !this.isConnected || !this.cameras_?.length) return;
    this.ouvert = true;
    this.voirDirect(this.filtre.camera ?? this.cameras_[0].id);
  }
  disconnectedCallback() {
    clearInterval(this.minuteur);
    this.video?.pause();
    this.ouvert = false;
    if (this.enDirect) this.quitterDirect();
  }
  set hass(hass) {
    super.hass = hass;
    if (this.direct) this.direct.hass = hass;
    if (this.grand) this.grand.hass = hass;
  }
  get hass() {
    return this._hass;
  }
  clipChoisi() {
    return this.clips.find((c) => c.id === this.choisi);
  }
  entiteDirect(id) {
    const camera = this.cameras_.find((c) => c.id === id);
    return camera?.live ?? `camera.${id}_vue_en_direct`;
  }
  async voirDirect(id) {
    if (!id) return;
    const camera = this.cameras_.find((c) => c.id === id);
    this.enDirect = id;
    this.video.pause();
    this.zoneDirect.hidden = false;
    this.zoneDirect.replaceChildren();
    this.direct = null;
    this.bDirect.setAttribute("aria-pressed", "true");
    this.titre_.textContent = camera?.name ?? id;
    this.sous_.textContent = tr("En direct");
    this.avant.disabled = this.apres.disabled = true;
    this.lien.hidden = this.muet.hidden = this.lecteur.zone.hidden = true;
    const helpers = await window.loadCardHelpers();
    if (this.enDirect !== id || this.direct) return;
    this.direct = carteDirect(helpers, this.entiteDirect(id), this.hass);
    this.zoneDirect.replaceChildren(this.direct);
  }
  quitterDirect() {
    if (!this.enDirect) return;
    this.enDirect = this.direct = null;
    this.zoneDirect.hidden = true;
    this.zoneDirect.replaceChildren();
    this.bDirect.setAttribute("aria-pressed", "false");
    this.lien.hidden = this.muet.hidden = this.lecteur.zone.hidden = false;
    const clip = this.clipChoisi();
    if (clip) this.decrire(clip);
    else this.titre_.textContent = this.sous_.textContent = "";
  }
  decrire(clip) {
    this.marquer(clip);
    this.titre_.textContent = `${clip.heure} · ${clip.nom}`;
    this.sous_.textContent = `${GENRES[clip.genre].nom} · ${this.nomJour(clip.jour)}`;
  }
  pleinEcran() {
    if (this.voile || (!this.enDirect && !this.video.getAttribute("src"))) return;
    const direct = this.enDirect;
    let copie;
    this.video.pause();
    this.voile = ouvrirPlein(async (cadre, voile) => {
      if (direct) {
        const helpers = await window.loadCardHelpers();
        if (this.voile !== voile) return;
        this.grand = carteDirect(helpers, this.entiteDirect(direct), this.hass);
        cadre.append(this.grand);
        return;
      }
      copie = el("video");
      copie.playsInline = copie.muted = true;
      const depart = this.video.currentTime;
      copie.src = this.video.src.split("#")[0];
      copie.addEventListener("loadedmetadata", () => { if (depart < copie.duration) copie.currentTime = depart; }, { once: true });
      cadre.append(copie);
      this.gestes = commandesVideo(voile, copie);
      copie.play().catch(() => {});
    }, () => {
      if (copie) {
        this.video.currentTime = copie.currentTime;
        copie.pause();
      }
      this.voile = this.grand = this.gestes = null;
    }, (e, double) => this.gestes?.(e, double));
  }
  update() {
    this.ouvrirDirect();
    this.charger();
  }
  async url(id) {
    /* les liens signés expirent : on les renouvelle toutes les heures */
    const connu = this.urls.get(id);
    if (connu && Date.now() - connu.quand < 3600000) return connu.url;
    const { url } = await this.hass.callWS({ type: "media_source/resolve_media", media_content_id: id });
    const complet = this.hass.hassUrl ? this.hass.hassUrl(url) : url;
    this.urls.set(id, { url: complet, quand: Date.now() });
    return complet;
  }
  async charger() {
    if (!this.hass) return;
    let dossier;
    try {
      dossier = await this.hass.callWS({ type: "media_source/browse_media",
        media_content_id: this.config.dossier ?? "media-source://media_source/local/clips" });
    } catch (e) {
      if (!this.clips.length) this.vide.textContent = tr("Dossier des clips inaccessible.");
      return;
    }
    const clips = (dossier.children ?? []).flatMap((f) => {
      const m = CLIP.exec(f.title);
      if (!m) return [];
      const [, prefixe, genre = "mouvement", jour, h, min, sec] = m;
      const camera = this.cameras_.find((c) => c.id === prefixe || c.alias?.includes(prefixe));
      return [{ id: f.media_content_id, fichier: f.title, camera: camera?.id ?? prefixe, nom: camera?.name ?? prefixe,
        genre, jour, heure: `${h}:${min}:${sec}`, secondes: +h * 3600 + +min * 60 + +sec, cle: `${jour} ${h}${min}${sec}` }];
    }).sort((a, b) => a.cle.localeCompare(b.cle));
    const signature = clips.map((c) => c.fichier).join();
    if (signature === this.signature) return;
    this.signature = signature;
    this.clips = clips;
    this.dessiner();
  }
  visibles(sansJour) {
    const f = this.filtre;
    return this.clips.filter((c) => (!f.camera || c.camera === f.camera) && (!f.genre || c.genre === f.genre)
      && (sansJour || c.jour === f.jour));
  }
  puces(zone, choix, actuel, choisir) {
    zone.replaceChildren(...choix.map(([valeur, nom, ic]) => {
      const b = el("button");
      if (ic) b.append(icon(ic));
      b.append(el("span", "", nom));
      b.setAttribute("aria-label", nom);
      b.setAttribute("aria-pressed", String(valeur === actuel));
      b.onclick = () => choisir(valeur);
      return b;
    }));
  }
  /** Date locale AAAA-MM-JJ d'il y a « recul » jours. */
  ilYa(recul) {
    const d = new Date();
    d.setDate(d.getDate() - recul);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  /** Nombre de jours entre aujourd'hui et le jour affiché. */
  recul() {
    return Math.round((new Date(this.ilYa(0) + "T12:00") - new Date((this.filtre.jour ?? this.ilYa(0)) + "T12:00")) / 86400000);
  }
  ouvrirCalendrier(ouvert) {
    this.calendrier.hidden = !ouvert;
    this.pDate.setAttribute("aria-expanded", String(ouvert));
    if (ouvert) this.dessinerCalendrier();
  }
  dessinerCalendrier() {
    const remplis = new Set(this.visibles(true).map((c) => c.jour)); /* un point : des clips ce jour-là */
    this.calendrier.replaceChildren(...Array.from({ length: 14 }, (_, i) => {
      const jour = this.ilYa(13 - i);
      const d = new Date(jour + "T12:00");
      const b = el("button", remplis.has(jour) ? "plein" : "");
      b.append(el("small", "", d.toLocaleDateString(LIEU, { weekday: "short" })), el("b", "", String(d.getDate())), el("i"));
      b.setAttribute("aria-label", d.toLocaleDateString(LIEU, { weekday: "long", day: "numeric", month: "long" }));
      b.setAttribute("aria-pressed", String(jour === this.filtre.jour));
      b.onclick = () => { this.ouvrirCalendrier(false); this.voirJour(jour); };
      return b;
    }));
  }
  /** null : revenir au jour le plus récent. */
  voirJour(jour) {
    this.filtre.jour = jour;
    this.jourChoisi = jour !== null;
    this.choisi = null;
    this.dessiner();
  }
  nomJour(jour) {
    if (jour === this.ilYa(0)) return tr("Aujourd'hui");
    if (jour === this.ilYa(1)) return tr("Hier");
    return new Date(jour + "T12:00").toLocaleDateString(LIEU, { weekday: "short", day: "numeric", month: "short" });
  }
  dessiner() {
    const f = this.filtre;
    const jours = [...new Set(this.visibles(true).map((c) => c.jour))].reverse();
    /* une date choisie reste affichée, même vide ; sinon on montre le jour le plus récent */
    if (!this.jourChoisi && !jours.includes(f.jour)) f.jour = jours[0] ?? this.ilYa(0);
    const changer = (cle) => (valeur) => {
      f[cle] = valeur;
      this.choisi = null;
      this.dessiner();
      if (cle === "camera" && this.enDirect && valeur) this.voirDirect(valeur);
    };
    this.puces(this.pCameras, [[null, tr("Toutes")], ...this.cameras_.map((c) => [c.id, c.name])], f.camera, changer("camera"));
    this.texteDate.textContent = this.nomJour(f.jour);
    this.veille.disabled = this.recul() >= 13;
    this.lendemain.disabled = this.recul() <= 0;
    if (!this.calendrier.hidden) this.dessinerCalendrier();
    this.puces(this.pGenres, [[null, tr("Tout")], ...Object.entries(GENRES).map(([k, g]) => [k, g.nom, g.icon])], f.genre, changer("genre"));

    const clips = this.visibles();
    this.lignes = new Map();
    this.vignettes.disconnect();
    this.liste.replaceChildren(...[...clips].reverse().map((c) => {
      const b = el("button", `clip ${c.genre}`);
      b.style.setProperty("--c", GENRES[c.genre].couleur);
      const v = el("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "metadata";
      v.dataset.id = c.id;
      this.vignettes.observe(v);
      const t = el("div");
      const date = new Date(c.jour + "T12:00").toLocaleDateString(LIEU, { weekday: "short", day: "numeric", month: "short" });
      t.append(el("b", "", `${date} · ${c.heure}`), el("small", "", `${c.nom} · ${GENRES[c.genre].nom}`));
      b.append(v, t, icon(GENRES[c.genre].icon));
      b.onclick = () => this.choisir(c, true);
      this.lignes.set(c.id, b);
      return b;
    }));

    const garde = clips.find((c) => c.id === this.choisi);
    if (garde) { if (!this.enDirect) this.marquer(garde); }
    else if (clips.length) this.choisir(clips[clips.length - 1], false);
    else {
      this.choisi = null;
      this.video.removeAttribute("src");
      this.video.load();
      this.vide.textContent = tr("Aucun clip pour ce choix.");
      this.vide.hidden = false;
      if (!this.enDirect) this.titre_.textContent = this.sous_.textContent = "";
      this.lien.removeAttribute("href");
      this.avant.disabled = this.apres.disabled = true;
    }
  }
  marquer(clip) {
    const clips = this.visibles();
    const i = clips.findIndex((c) => c.id === clip.id);
    this.avant.disabled = i <= 0;
    this.apres.disabled = i >= clips.length - 1;
    for (const [id, l] of this.lignes) l.classList.toggle("actif", id === clip.id);
  }
  async choisir(clip, lire) {
    if (lire) this.quitterDirect();
    this.choisi = clip.id;
    if (!this.enDirect) this.decrire(clip);
    const url = await this.url(clip.id);
    if (this.choisi !== clip.id) return;
    this.vide.hidden = true;
    this.video.src = lire ? url : url + "#t=0.5";
    this.video.preload = "metadata";
    this.lien.href = url;
    this.lien.download = clip.fichier;
    if (lire && !this.enDirect && !this.voile) this.video.play().catch(() => { this.video.muted = true; this.video.play().catch(() => {}); });
  }
  pas(sens) {
    const clips = this.visibles();
    const suivant = clips[clips.findIndex((c) => c.id === this.choisi) + sens];
    if (suivant) this.choisir(suivant, true);
  }
}

const TELEPHONE = matchMedia("(pointer: coarse) and (max-width: 900px), (pointer: coarse) and (max-height: 500px)");
const PLEIN = LECTEUR + `
.galets-plein{position:fixed;inset:0;z-index:1000;background:#000;overflow:hidden;touch-action:none}
.galets-plein .loupe{position:absolute;inset:0;transform-origin:0 0;pointer-events:none}
.galets-plein .vue{position:absolute;left:50%;top:50%;width:min(100vw,177.78vh);transform:translate(-50%,-50%);
  --ha-card-border-radius:0px;--ha-card-border-width:0px}
.galets-plein .vue>video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain} /* sans cela : taille d origine */
.galets-plein>button{position:absolute;top:max(12px,var(--safe-area-inset-top,env(safe-area-inset-top,0px)));right:12px;width:44px;height:44px;border:0;
  border-radius:56% 44% 50% 50%/48% 52% 48% 52%;background:rgba(20,20,28,.6);color:#fff;font-size:20px;cursor:pointer}
.galets-plein>button.son{right:66px}
.galets-plein .commandes{position:absolute;left:50%;top:50%;width:100vw;height:100vh;height:100dvh;transform:translate(-50%,-50%);
  pointer-events:none;color:#fff;font:600 13px Montserrat,sans-serif;transition:opacity .25s}
.galets-plein.nu .commandes{opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.galets-plein .commandes .lg{background:rgba(20,20,28,.6);position:absolute;left:50%;bottom:max(12px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));transform:translateX(-50%);width:min(560px,calc(100% - 28px));box-sizing:border-box;pointer-events:auto}
@media (orientation:portrait){
  .galets-plein>button{transform:rotate(90deg)} /* icones dans le meme sens que l image */
  .galets-plein .commandes{width:100vh;width:100dvh;height:100vw;transform:translate(-50%,-50%) rotate(90deg)}
  .galets-plein .vue{width:min(100vh,177.78vw);transform:translate(-50%,-50%) rotate(90deg)}
}
`;

/** Active ou coupe le son dans la carte camera et ses lecteurs ; faux si la video n'est pas encore la. */
function reglerSon(racine, actif) {
  let trouve = false;
  const visiter = (noeud) => {
    if (!noeud) return;
    if (noeud.localName === "video") {
      noeud.muted = !actif;
      noeud.volume = 1;
      noeud.play?.()?.catch(() => {});
      trouve = true;
    } else if (/(camera-stream|-player)$/.test(noeud.localName ?? "")) noeud.muted = !actif;
    for (const enfant of [...(noeud.shadowRoot?.children ?? []), ...(noeud.children ?? [])]) visiter(enfant);
  };
  visiter(racine);
  return trouve;
}

/** Pincer pour zoomer (x1 a x5), glisser pour se deplacer, double toucher pour revenir. */
function pincerPourZoomer(surface, contenu, toucher) {
  const doigts = new Map();
  let zoom = 1, x = 0, y = 0, dernier = 0, depart = null, attente = 0;
  const borne = (v, min) => Math.min(0, Math.max(min, v));
  const appliquer = () => {
    x = borne(x, surface.clientWidth * (1 - zoom));
    y = borne(y, surface.clientHeight * (1 - zoom));
    contenu.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
  };
  new ResizeObserver(appliquer).observe(surface); // le telephone a pivote : recadrer
  const geste = () => {
    const [a, b = a] = [...doigts.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, ecart: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  surface.addEventListener("pointerdown", (e) => {
    if (e.composedPath().some((n) => n.localName === "button" || n.classList?.contains("lg"))) return;
    surface.setPointerCapture?.(e.pointerId);
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size > 1) { dernier = 0; depart = null; clearTimeout(attente); return; }
    depart = { x: e.clientX, y: e.clientY };
    if (e.timeStamp - dernier < 300) {
      clearTimeout(attente);
      depart = null;
      // double toucher : le lecteur peut s'en servir (sauter 10 s), sinon retour a la taille normale
      if (!toucher?.(e, true)) { zoom = 1; appliquer(); }
    }
    dernier = e.timeStamp;
  });
  surface.addEventListener("pointermove", (e) => {
    if (!doigts.has(e.pointerId)) return;
    const avant = geste();
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const apres = geste();
    const nouveau = avant.ecart ? Math.min(5, Math.max(1, zoom * apres.ecart / avant.ecart)) : zoom;
    // Le point de l'image situe entre les doigts reste sous les doigts
    x = apres.x - (avant.x - x) * nouveau / zoom;
    y = apres.y - (avant.y - y) * nouveau / zoom;
    zoom = nouveau;
    appliquer();
  });
  const lever = (e) => doigts.delete(e.pointerId);
  surface.addEventListener("pointerup", (e) => {
    if (depart && doigts.has(e.pointerId) && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < 10) {
      attente = setTimeout(() => toucher?.(e, false), 300);
    }
    depart = null;
    lever(e);
  });
  surface.addEventListener("pointercancel", lever);
}

function carteDirect(helpers, entity, hass) {
  const carte = helpers.createCardElement({
    type: "picture-entity", entity, camera_view: "live", aspect_ratio: "16:9",
    show_name: false, show_state: false, tap_action: { action: "none" }, hold_action: { action: "none" },
  });
  carte.hass = hass;
  return carte;
}

/** Bord ondulant du liquide : deux periodes identiques, le defilement boucle sans saut. */
function vague(amplitude) {
  const NS = "http://www.w3.org/2000/svg";
  let d = "M0 0H12";
  for (let k = 0; k < 4; k++) {
    const y = k * 46, droite = 12 + amplitude, gauche = 12 - amplitude;
    d += ` C${droite} ${y + 8} ${droite} ${y + 15} 12 ${y + 23} S${gauche} ${y + 38} 12 ${y + 46}`;
  }
  const svg = document.createElementNS(NS, "svg"), trait = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", "0 0 24 184");
  trait.setAttribute("d", d + " H0Z");
  svg.append(trait);
  return svg;
}

/** Lecteur Galets « liquide » : toute la ligne se remplit et se fait glisser. Page et plein ecran. */
function lecteurGalet(video, { tourne = () => false, precedent, suivant, toucher = () => {} } = {}) {
  const zone = el("div", "lg");
  const eau = el("div", "eau");
  eau.append(el("div", "corps"), vague(7), vague(9));
  for (const [gauche, delai] of [[18, 0], [47, 1.1], [76, 2]]) {
    const bulle = el("i");
    bulle.style.cssText = `left:${gauche}%;animation-delay:${delai}s`;
    eau.append(bulle);
  }
  const piste = el("div", "piste swiper");
  piste.setAttribute("role", "slider");
  piste.setAttribute("aria-label", tr("Position dans la vidéo"));
  const temps = el("span", "temps");
  const duree = () => (Number.isFinite(video.duration) ? video.duration : 0);
  const horloge = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const peindre = () => {
    const part = duree() ? (video.currentTime / duree()) * 100 : 0;
    eau.style.width = `${part}%`;
    temps.textContent = `${horloge(video.currentTime)} / ${horloge(duree())}`;
    piste.setAttribute("aria-valuenow", String(Math.round(part)));
  };
  const sauter = (s) => {
    video.currentTime = Math.min(duree(), Math.max(0, video.currentTime + s));
    peindre();
    toucher();
  };
  const bouton = (nom, ic, action, classe) => {
    const b = el("button", classe);
    b.setAttribute("aria-label", nom);
    b.append(icon(ic));
    b.onclick = () => { action(); toucher(); };
    return b;
  };
  const lecture = bouton(tr("Lecture ou pause"), "mdi:play", () => (video.paused ? video.play().catch(() => {}) : video.pause()), "lecture");
  const avant = precedent && bouton(tr("Évènement précédent"), "mdi:skip-previous", precedent);
  const apres = suivant && bouton(tr("Évènement suivant"), "mdi:skip-next", suivant);
  let glisse = false;
  const viser = (e) => {
    const r = piste.getBoundingClientRect();
    const part = tourne() ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    video.currentTime = Math.min(1, Math.max(0, part)) * duree();
    peindre();
  };
  piste.onpointerdown = (e) => { glisse = true; piste.setPointerCapture?.(e.pointerId); viser(e); toucher(); };
  piste.onpointermove = (e) => { if (glisse) viser(e); };
  piste.onpointerup = piste.onpointercancel = () => { glisse = false; toucher(); };
  /* le liquide avance a chaque image pendant la lecture, et non quatre fois par seconde */
  const suivre = () => {
    peindre();
    if (!video.paused && zone.isConnected) requestAnimationFrame(suivre);
  };
  for (const nom of ["timeupdate", "loadedmetadata", "seeked", "emptied"]) video.addEventListener(nom, peindre);
  const etat = () => {
    zone.classList.toggle("joue", !video.paused);
    lecture.firstChild.setAttribute("icon", video.paused ? "mdi:play" : "mdi:pause");
    if (!video.paused) requestAnimationFrame(suivre);
    toucher();
  };
  for (const nom of ["play", "pause", "emptied"]) video.addEventListener(nom, etat);
  zone.append(eau, piste, lecture, temps, ...(avant ? [avant] : []), ...(apres ? [apres] : []));
  peindre();
  return { zone, sauter, avant, apres, glisse: () => glisse };
}

/** Plein ecran : le lecteur s'efface seul ; renvoie la gestion des touchers sur l'image. */
function commandesVideo(voile, video) {
  const debout = matchMedia("(orientation:portrait)"); /* l'image est alors tournee d'un quart */
  const zone = el("div", "commandes");
  let cacher = 0, lecteur = null;
  const montrer = () => {
    voile.classList.remove("nu");
    clearTimeout(cacher);
    cacher = setTimeout(() => { if (!video.paused && !lecteur?.glisse()) voile.classList.add("nu"); }, 3000);
  };
  lecteur = lecteurGalet(video, { tourne: () => debout.matches, toucher: montrer });
  zone.append(lecteur.zone);
  voile.append(zone);
  montrer();
  return (e, double) => {
    if (!double) {
      voile.classList.contains("nu") ? montrer() : voile.classList.add("nu");
      return false;
    }
    const ou = debout.matches ? e.clientY / innerHeight : e.clientX / innerWidth;
    if (ou > 0.35 && ou < 0.65) return false;
    lecteur.sauter(ou < 0.5 ? -10 : 10);
    return true;
  };
}

/** Vue plein ecran : rotation, zoom, son. monter() y place l'image ; quitte() est appele a la fermeture. */
function ouvrirPlein(monter, quitte, toucher) {
  const voile = el("div", "galets-plein");
  const style = el("style", "", PLEIN);
  const loupe = el("div", "loupe");
  const cadre = el("div", "vue");
  loupe.append(cadre);
  const fermer = el("button", "", "✕");
  fermer.setAttribute("aria-label", tr("Fermer"));
  // Le son est coupe a l'ouverture ; ce bouton l'active
  const son = el("button", "son");
  const haut = icon("mdi:volume-off");
  son.append(haut);
  son.setAttribute("aria-label", tr("Son"));
  son.setAttribute("aria-pressed", "false");
  son.onclick = () => {
    const actif = son.getAttribute("aria-pressed") !== "true";
    if (!reglerSon(cadre, actif)) return; // image pas encore arrivee
    son.setAttribute("aria-pressed", String(actif));
    haut.setAttribute("icon", actif ? "mdi:volume-high" : "mdi:volume-off");
  };
  voile.append(style, loupe, son, fermer);
  pincerPourZoomer(voile, loupe, toucher);
  const retrait = () => {
    window.removeEventListener("popstate", retrait);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    quitte();
    voile.remove();
  };
  // Le bouton retour du telephone ferme aussi la vue
  history.pushState({ ...history.state, galetsPlein: true }, "");
  window.addEventListener("popstate", retrait);
  fermer.onclick = () => history.back();
  document.querySelector("home-assistant").shadowRoot.append(voile);
  // Au mieux : vrai plein ecran et rotation ; sinon l'image est pivotee par le style
  voile.requestFullscreen?.().then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
  queueMicrotask(() => monter(cadre, voile));
  return voile;
}

/** Habille une carte existante (météo, caméra) sans toucher à son fonctionnement. */
class GaletsCadre extends Galet {
  static css = `
  :host{--ha-card-background:linear-gradient(155deg,rgba(28,28,36,.44),rgba(20,20,28,.28));
    --ha-card-border-radius:24px;--ha-card-border-width:1px;--ha-card-border-color:rgba(255,255,255,.14);
    --ha-card-box-shadow:0 8px 24px rgba(0,0,0,.26);--ha-card-backdrop-filter:blur(16px) saturate(145%);
    --ha-picture-card-background-color:rgba(16,16,22,.5);--ha-picture-card-text-color:#fff;border-radius:24px}
  :host([sonnette]){outline:3px solid #ffc45c;animation:ring 1.2s ease-in-out infinite}
  .slot{height:100%}.slot>*{display:block;height:100%}
  .temps{position:absolute;right:20px;bottom:20px;z-index:1;display:flex;gap:18px}
  .temps button{min-width:66px;padding:0;color:inherit;font-family:inherit;text-align:left;overflow:hidden}
  .temps small{display:block;font-size:12px;font-weight:500;opacity:.65}.temps b{font-size:16px;white-space:nowrap}
  .temps span{display:block}.temps span.part{animation:envol .9s ease-in forwards}.temps span.neuf{animation:glisse .9s ease-out}
  @keyframes glisse{from{opacity:0;transform:translateY(100%)}}
  @keyframes envol{to{opacity:0;transform:translateY(-100%)}}
  @keyframes ring{50%{box-shadow:0 0 0 9px rgba(255,196,92,.35)}}`;
  completer(hass) {
    if (this.config.card) return;
    const camera = premier(hass, "camera"), meteo = premier(hass, "weather");
    if (!camera && !meteo) return tr("Choisir dans les réglages la carte à encadrer.");
    this.config = { ...this.config, card: camera ? { type: "picture-entity", entity: camera, show_state: false, camera_view: "auto", aspect_ratio: "16:9" }
      : { type: "weather-forecast", entity: meteo } };
  }

  set hass(hass) {
    super.hass = hass;
    if (this.inner) this.inner.hass = hass;
    if (this.grand) this.grand.hass = hass;
    this.temperatures();
  }
  connectedCallback() {
    this.minuterie = setInterval(() => this.temperatures(true), 2500);
  }
  disconnectedCallback() {
    clearInterval(this.minuterie);
  }
  /** Option « temperatures » : deux pièces sur la carte ; chaque place change toutes les 5 s, à tour de rôle. */
  temperatures(tourner) {
    let liste = this.config?.temperatures;
    if (liste === "auto") liste = this._hass && window.galetsThermos?.(this._hass);
    if (!liste?.length || !this.shadowRoot || !this._hass) return;
    if (!this.places) {
      const boite = el("div", "temps");
      this.places = liste.slice(0, 2).map((_, rang) => {
        const bouton = el("button"), contenu = el("span");
        contenu.append(el("small"), el("b"));
        bouton.append(contenu);
        bouton.onclick = () => this.moreInfo(liste[this.places[rang].vu].entity);
        boite.append(bouton);
        return { bouton, contenu, vu: rang };
      });
      this.shadowRoot.append(boite);
      this.style.position = "relative";
      this.boite = boite;
      this.tour = 0;
      this.dernier = this.places.length - 1;
    }
    let change = null;
    if (tourner && liste.length > 2) {
      change = this.places[this.tour++ % 2];
      const autre = this.places.find((p) => p !== change);
      do this.dernier = (this.dernier + 1) % liste.length;
      while (this.dernier === autre.vu || this.dernier === change.vu);
      change.vu = this.dernier;
    }
    const ecrire = (place) => {
      const [nom, valeur] = place.contenu.children;
      nom.textContent = liste[place.vu].name;
      valeur.textContent = this.text(this._hass.states[liste[place.vu].entity]);
    };
    if (change) {
      /* l'ancienne valeur s'en va par le haut, puis la nouvelle arrive par le bas */
      change.part = true;
      change.contenu.className = "part";
      setTimeout(() => {
        change.part = false;
        ecrire(change);
        change.contenu.className = "neuf";
      }, 900);
    }
    this.places.filter((place) => !place.part).forEach(ecrire);
    this.accorder();
  }
  /** Même couleur et même police que le plus gros texte de la carte : la température extérieure. */
  accorder() {
    let modele = null, taille = 0;
    const chercher = (racine) => {
      for (const n of racine.querySelectorAll("*")) {
        if (n.shadowRoot) chercher(n.shadowRoot);
        if (n.localName === "style" || ![...n.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim())) continue;
        const t = parseFloat(getComputedStyle(n).fontSize);
        if (t > taille) [modele, taille] = [n, t];
      }
    };
    if (this.inner?.shadowRoot) chercher(this.inner.shadowRoot);
    if (!modele) return;
    const style = getComputedStyle(modele);
    this.boite.style.color = style.color;
    this.boite.style.fontFamily = style.fontFamily;
  }
  async build(root) {
    this.toggleAttribute("sonnette", Boolean(this.config.sonnette));
    const slot = el("div", "slot");
    root.append(slot);
    const helpers = await window.loadCardHelpers();
    let carte = this.config.card;
    if (carte.entity?.startsWith("camera.") && TELEPHONE.matches) {
      carte = { ...carte, tap_action: { action: "fire-dom-event", galets: "plein" } };
    }
    this.addEventListener("ll-custom", (e) => { if (e.detail?.galets === "plein") this.pleinEcran(); });
    this.inner = helpers.createCardElement(carte);
    this.inner.hass = this._hass;
    slot.append(this.inner);
    setTimeout(() => this.temperatures(), 600); /* la couleur se lit une fois la carte dessinée */
  }
  /** Camera en direct sur tout l'ecran, en paysage meme si le telephone est tenu droit. */
  pleinEcran() {
    if (this.voile) return;
    this.voile = ouvrirPlein(async (cadre, voile) => {
      const helpers = await window.loadCardHelpers();
      if (this.voile !== voile) return;
      this.grand = carteDirect(helpers, this.config.card.entity, this._hass);
      cadre.append(this.grand);
    }, () => { this.voile = this.grand = null; });
  }
}

/** Météo en une ligne : maintenant, les prochaines heures, demain, en alternance. */
class GaletsMaintenant extends Galet {
  static css = `
  button{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:14px 6px 8px;text-align:left;border:0;background:none;
    color:#fff;font:inherit;cursor:pointer;text-shadow:0 1px 6px rgba(0,0,0,.6)}
  b{font-size:17px}small{font-size:14px;margin-left:8px;opacity:.9}
  i{flex:1;min-width:12px;height:6px;border-radius:6px;background:linear-gradient(90deg,rgba(255,255,255,.3),rgba(255,255,255,.08))}
  ha-icon{animation:sway 4s ease-in-out infinite}
  .txt{animation:swap .5s ease}
  @keyframes sway{50%{transform:rotate(9deg)}}
  @keyframes swap{from{opacity:0;transform:translateY(8px)}}`;
  completer(hass) { return this.prendre(hass, "weather", tr("Aucune météo dans la maison pour l’instant.")); }

  build(root) {
    SURFACES.delete(this);
    const button = el("button");
    this.line = el("span");
    this.icon_ = icon("mdi:weather-cloudy");
    this.title_ = el("b");
    this.value_ = el("small");
    this.line.append(this.title_, this.value_);
    button.append(this.icon_, this.line, el("i"));
    button.onclick = () => this.moreInfo();
    root.append(button);
    this.page = 0;
    this.forecast = {};
  }
  connectedCallback() {
    this.timer = setInterval(() => { if (this.line) { this.page += 1; this.update(true); } }, 5000);
    if (this.line) this.listen();
  }
  disconnectedCallback() {
    clearInterval(this.timer);
    for (const sub of this.subs ?? []) sub.then((stop) => stop()).catch(() => {});
    this.subs = null;
  }
  listen() {
    this.subs ||= ["hourly", "daily"].map((type) => {
      const sub = this.hass.connection.subscribeMessage((m) => { this.forecast[type] = m.forecast ?? []; },
        { type: "weather/subscribe_forecast", forecast_type: type, entity_id: this.config.entity });
      sub.catch(() => {});
      return sub;
    });
  }
  condition(value) {
    return this.hass.formatEntityState?.(this.state(), value) ?? value;
  }
  pages() {
    const s = this.state();
    const unit = s.attributes.temperature_unit ?? "°C";
    /* thermomètre choisi (option « temperature ») : sa mesure remplace celle du service météo */
    const own = this.hass.states[this.config.temperature];
    const now = own && Number.isFinite(parseFloat(own.state))
      ? `${parseFloat(own.state).toLocaleString(this.hass.locale?.language, { maximumFractionDigits: 1 })} ${own.attributes.unit_of_measurement ?? unit}`
      : `${s.attributes.temperature} ${unit}`;
    const pages = [[tr("Maintenant"), s.state, now]];
    const hours = (this.forecast.hourly ?? []).filter((f) => new Date(f.datetime) > new Date()).slice(0, 6);
    if (hours.length) {
      const t = hours.map((f) => Math.round(f.temperature));
      pages.push([tr("Prochaines heures"), hours[0].condition, `${Math.min(...t)} ${tr("à")} ${Math.max(...t)}°`]);
    }
    const day = new Date();
    day.setDate(day.getDate() + 1);
    const tomorrow = (this.forecast.daily ?? []).find((f) => new Date(f.datetime).toDateString() === day.toDateString());
    if (tomorrow) {
      const low = tomorrow.templow === undefined ? "" : `${Math.round(tomorrow.templow)} ${tr("à")} `;
      pages.push([tr("Demain"), tomorrow.condition, `${low}${Math.round(tomorrow.temperature)}°`]);
    }
    return pages;
  }
  update(turn) {
    if (!this.state()) return;
    this.listen();
    const pages = this.pages();
    const [title, condition, value] = pages[this.page % pages.length];
    const icons = { "clear-night": "night", "partlycloudy": "partly-cloudy", "exceptional": "cloudy-alert" };
    this.icon_.setAttribute("icon", `mdi:weather-${icons[condition] ?? condition}`);
    this.title_.textContent = title;
    this.value_.textContent = `${this.condition(condition)} · ${value}`;
    if (turn === true && pages.length > 1) {
      this.line.classList.remove("txt");
      void this.line.offsetWidth;
      this.line.classList.add("txt");
    }
  }
}

class GaletsAlarme extends Galet {
  static css = `
  ha-card{padding:14px}
  .head{display:flex;align-items:center;gap:12px;margin-bottom:12px}
  b,small{display:block}b{font-size:14px}small{font-size:12px;opacity:.85}
  .modes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .modes button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;font-size:11px;
    background:rgba(255,255,255,.08);border-radius:22px 14px 20px 16px;transition:background .3s,border-radius .5s}
  .modes button[aria-pressed=true]{background:var(--accent);border-radius:14px 22px 16px 20px}`;
  completer(hass) { return this.prendre(hass, "alarm_control_panel", tr("Aucune alarme dans la maison pour l’instant.")); }

  static MODES = [
    ["armed_home", "alarm_arm_home", tr("Présent"), "mdi:shield-home", "#c2660c"],
    ["armed_away", "alarm_arm_away", tr("Absent"), "mdi:shield-lock", "#c62828"],
    ["disarmed", "alarm_disarm", tr("Désarmée"), "mdi:shield-off", "#2e7d4f"],
  ];

  build(root) {
    const card = el("ha-card");
    const head = el("div", "head");
    const text = el("span");
    this.blob = el("span", "blob");
    this.icon_ = icon("mdi:shield");
    this.value_ = el("small");
    this.blob.append(this.icon_);
    text.append(el("b", "", this.config.name ?? tr("Alarme")), this.value_);
    head.append(this.blob, text);
    const modes = el("div", "modes");
    this.buttons = GaletsAlarme.MODES.map(([state, service, label, mdi, color]) => {
      const button = el("button");
      button.style.setProperty("--accent", color);
      const texte = el("span", "", label);
      button.append(icon(mdi), texte);
      button.onclick = () => {
        // Si la centrale exige un code, la fiche Home Assistant le demande.
        if (this.state()?.attributes.code_format) return this.moreInfo();
        // Désarmer demande deux touchers : un seul ne doit jamais ouvrir la maison.
        if (state === "disarmed" && this.state()?.state !== "disarmed" && !this.asking) {
          texte.textContent = tr("Confirmer ?");
          this.asking = setTimeout(() => this.oublier(), 4000);
          return;
        }
        this.oublier();
        this.hass.callService("alarm_control_panel", service, { entity_id: this.config.entity });
      };
      modes.append(button);
      if (state === "disarmed") this.oublier = () => {
        clearTimeout(this.asking);
        this.asking = null;
        texte.textContent = label;
      };
      return { state, button, mdi, color };
    });
    card.append(head, modes);
    root.append(card);
  }
  disconnectedCallback() {
    this.oublier?.();
  }
  update() {
    this.oublier();
    const s = this.state();
    this.value_.textContent = this.text(s);
    const current = this.buttons.find((b) => b.state === s?.state);
    this.style.setProperty("--accent", current?.color ?? "#c62828");
    this.icon_.setAttribute("icon", current?.mdi ?? "mdi:shield-alert");
    for (const b of this.buttons) b.button.setAttribute("aria-pressed", String(b === current));
  }
}

class GaletsSirenes extends Galet {
  static css = `
  ha-card{background:linear-gradient(155deg,rgba(190,30,30,.72),rgba(90,10,10,.6));border-color:rgba(255,120,120,.4)}
  ha-card.loud{animation:siren .7s ease-in-out infinite}
  button{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;padding:18px;font-weight:500}
  ha-icon{--mdc-icon-size:40px}
  ha-card.ask ha-icon{animation:shake .4s ease-in-out infinite}
  @keyframes siren{50%{box-shadow:0 0 34px rgba(255,60,60,.95);border-radius:22px 34px 20px 36px}}
  @keyframes shake{25%{transform:rotate(-12deg)}75%{transform:rotate(12deg)}}`;
  completer(hass) {
    if (this.config.entities?.length) return;
    const entities = Object.keys(hass.states).filter((id) => id.startsWith("siren.")).sort();
    if (!entities.length) return tr("Aucune sirène dans la maison pour l’instant.");
    this.config = { ...this.config, entities };
  }

  watched() {
    return this.config.entities;
  }
  build(root) {
    this.card = el("ha-card");
    const button = el("button");
    this.icon_ = icon("mdi:alarm-light");
    this.value_ = el("span");
    button.setAttribute("aria-live", "polite");
    button.append(this.icon_, this.value_);
    button.onclick = () => this.press();
    this.card.append(button);
    root.append(this.card);
  }
  get loud() {
    return this.config.entities.some((id) => this.state(id)?.state === "on");
  }
  /** Arrêt immédiat ; déclenchement en deux touchers. */
  press() {
    const loud = this.loud;
    if (!loud && !this.asking) {
      this.asking = setTimeout(() => this.reset(), 4000);
      return this.update();
    }
    this.reset();
    this.hass.callService("homeassistant", loud ? "turn_off" : "turn_on", { entity_id: this.config.entities });
  }
  reset() {
    clearTimeout(this.asking);
    this.asking = null;
    this.update();
  }
  disconnectedCallback() {
    clearTimeout(this.asking);
    this.asking = null;
  }
  update() {
    const loud = this.loud;
    this.card.classList.toggle("loud", loud);
    this.card.classList.toggle("ask", !loud && Boolean(this.asking));
    this.icon_.setAttribute("icon", loud ? "mdi:alarm-off" : "mdi:alarm-light");
    this.value_.textContent = loud ? tr("ARRÊTER les sirènes")
      : this.asking ? tr("Toucher encore pour déclencher") : tr("Déclencher les sirènes");
  }
}

/* sans rayons : couleurs du thème, assombries pour que le texte blanc reste lisible */
const COLORS = ["var(--primary-color,#c2410c) 58%", "var(--accent-color,#0f766e) 60%", "var(--primary-color,#c2410c) 42%", "var(--accent-color,#0f766e) 44%"]
  .map((c) => `color-mix(in srgb,${c},#000)`);

class GaletsListe extends Galet {
  static css = `
  ha-card{padding:18px}
  h2{margin:0 0 12px;font-size:16px}
  .list{display:flex;flex-wrap:wrap;gap:10px}
  .rayons{display:grid;gap:8px}
  .r{border-radius:22px 14px 20px 16px;background:color-mix(in srgb,var(--c),transparent 72%)}
  .r .list{padding:2px 12px 14px}
  .r .list[hidden],.faits[hidden]{display:none}
  .pli{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:0 14px;text-align:left;font-size:13px;font-weight:700}
  .pli span{flex:1}
  .pli b{min-width:24px;padding:3px 6px;border-radius:12px;background:var(--c,rgba(255,255,255,.2));text-align:center;font-size:12px}
  .pli ha-icon{--mdc-icon-size:18px;color:color-mix(in srgb,var(--c,#888),#fff 55%)}
  .pli .v{transition:transform .25s}
  .pli[aria-expanded="true"] .v{transform:rotate(180deg)}
  .neuf b{animation:pop .5s 2}
  @keyframes pop{50%{transform:scale(1.5)}}
  .g{display:inline-flex;align-items:center;border-radius:28px 16px 26px 18px;animation:float 5s ease-in-out infinite}
  .g button{padding:10px 6px 10px 16px;font-weight:700;font-size:13px}
  .g button+button{padding:10px 14px 10px 8px;opacity:.75}
  .g.done{background:rgba(255,255,255,.12);animation:none}
  .done button:first-child{text-decoration:line-through}
  .g.bye{animation:bye .35s forwards}
  input{width:100%;box-sizing:border-box;margin-bottom:12px;padding:12px 18px;border:0;border-radius:24px;
    background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:13px}
  input::placeholder{color:rgba(255,255,255,.65)}
  .bar{display:flex;align-items:center;gap:8px;margin-top:12px}
  .bar[hidden]{display:none}
  .bar .pli,.vider{border:1px solid rgba(255,255,255,.3);border-radius:24px;background:rgba(255,255,255,.12)}
  .bar .pli{flex:1}
  .vider{font-size:12px;font-weight:700;min-height:46px;padding:0 14px}
  .vider.sur{background:#b3261e;border-color:#b3261e;color:#fff}
  .faits{margin-top:6px}
  @keyframes float{50%{border-radius:16px 28px 18px 26px}}
  @keyframes bye{40%{transform:scale(1.2)}to{transform:scale(0) translateY(24px);opacity:0}}`;
  completer(hass) { return this.prendre(hass, "todo", tr("Aucune liste dans la maison pour l’instant.")); }

  watched() {
    return [];
  }
  build(root) {
    const card = el("ha-card");
    this.rayons = this.config.rayons !== false;
    this.mots = lireMots(this.config.mots, tr);
    this.todo = el("div", this.rayons ? "rayons" : "list");
    this.done = el("div", "list faits");
    this.done.hidden = true;
    this.empty = el("div");
    const input = el("input");
    input.placeholder = tr("Ajouter un article, puis Entrée");
    input.setAttribute("aria-label", tr("Ajouter un article"));
    input.enterKeyHint = "done";
    input.onkeydown = (e) => {
      if (e.key !== "Enter" || !input.value.trim()) return;
      this.call("add_item", { item: input.value.trim() });
      input.value = "";
    };
    this.bar = el("div", "bar");
    this.bar.hidden = true;
    this.count = el("span");
    const plier = el("button", "pli");
    this.fleche = icon("mdi:chevron-down");
    this.fleche.className = "v";
    plier.append(icon("mdi:cart-check"), this.count, this.fleche);
    plier.setAttribute("aria-expanded", "false");
    const clear = el("button", "vider", tr("Tout supprimer"));
    clear.hidden = true;
    /* deux touchers : le premier arme, sans confirmation le bouton revient au repos */
    let repos;
    const desarmer = () => {
      clearTimeout(repos);
      clear.classList.remove("sur");
      clear.textContent = tr("Tout supprimer");
    };
    clear.onclick = () => {
      if (!clear.classList.contains("sur")) {
        clear.classList.add("sur");
        clear.textContent = tr("Confirmer ?");
        repos = setTimeout(desarmer, 4000);
        return;
      }
      desarmer();
      this.vanish([...this.done.children], () => this.call("remove_completed_items", {}));
    };
    plier.onclick = () => {
      this.done.hidden = !this.done.hidden;
      plier.setAttribute("aria-expanded", String(!this.done.hidden));
      /* supprimer ne concerne que les articles achetés : visible quand on les voit */
      clear.hidden = this.done.hidden;
      desarmer();
    };
    this.bar.append(plier, clear);
    card.append(el("h2", "", this.config.title ?? tr("Courses")), input, this.todo, this.empty, this.bar, this.done);
    root.append(card);
  }
  update() {
    this.listen();
  }
  connectedCallback() {
    if (this.todo) this.listen();
  }
  disconnectedCallback() {
    this.subscription?.then((stop) => stop()).catch(() => {});
    this.subscription = null;
  }
  listen() {
    if (this.subscription || Date.now() - (this.essai ?? 0) < 5000) return;
    const demande = this.subscription = this.hass.connection.subscribeMessage(
      (m) => this.draw(m.items.map((i) => ({ ...i, summary: i.summary ?? "" }))), { type: "todo/item/subscribe", entity_id: this.config.entity });
    /* liste pas encore prête : nouvel essai un peu plus tard */
    demande.catch(() => { if (this.subscription === demande) { this.subscription = null; this.essai = Date.now(); } });
  }
  call(service, data) {
    return this.hass.callService("todo", service, { entity_id: this.config.entity, ...data });
  }
  /** Un titre par rayon, dans l'ordre d'un magasin. Sans aucun article reconnu, la liste reste simple. */
  ranger(todo) {
    const groupes = new Map(RAYONS.map(([cle]) => [cle, []]));
    for (const i of todo) groupes.get(rayonDe(i.summary, this.mots, FR)).push(i);
    const seul = groupes.get("autres").length === todo.length;
    return RAYONS.filter(([cle]) => groupes.get(cle).length).map(([cle, nom, image, couleur]) => {
      const rayon = el("div", "r"), liste = el("div", "list");
      rayon.style.setProperty("--c", couleur);
      liste.append(...groupes.get(cle).map((i) => this.chip(i, couleur)));
      if (seul) {
        rayon.style.background = "none";
        liste.style.padding = "0";
        rayon.append(liste);
        return rayon;
      }
      /* un seul rayon ouvert à la fois */
      const titre = el("button", "pli"), fleche = icon("mdi:chevron-down");
      fleche.className = "v";
      titre.append(icon(image), el("span", "", tr(nom)), el("b", "", String(groupes.get(cle).length)), fleche);
      liste.hidden = this.ouvert !== cle;
      titre.setAttribute("aria-expanded", String(!liste.hidden));
      titre.onclick = () => {
        this.ouvert = this.ouvert === cle ? null : cle;
        this.draw(this.items);
      };
      if (groupes.get(cle).some((i) => this.neufs?.has(i.uid))) rayon.classList.add("neuf");
      rayon.append(titre, liste);
      return rayon;
    });
  }
  chip(item, couleur) {
    const done = item.status === "completed";
    const chip = el("span", done ? "g done" : "g");
    chip.dataset.uid = item.uid;
    if (!done) chip.style.background = couleur ?? COLORS[[...item.summary].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
    const main = el("button", "", item.summary);
    main.setAttribute("aria-label", `${done ? tr("Remettre") : tr("Cocher")} ${item.summary}`);
    main.onclick = () => this.call("update_item", { item: item.uid, status: done ? "needs_action" : "completed" });
    const remove = el("button", "", "✕");
    remove.setAttribute("aria-label", tr("Supprimer {0}", item.summary));
    remove.onclick = () => this.vanish([chip], () => this.call("remove_item", { item: item.uid }));
    chip.append(main, remove);
    return chip;
  }
  draw(items) {
    /* articles arrivés depuis le dernier affichage : le compteur de leur rayon rebondit */
    if (items !== this.items) {
      const connus = this.items && new Set(this.items.map((i) => i.uid));
      this.neufs = new Set(connus ? items.filter((i) => !connus.has(i.uid)).map((i) => i.uid) : []);
      this.items = items;
    } else this.neufs = new Set();
    const chips = () => [...this.shadowRoot.querySelectorAll("[data-uid]")];
    // Positions avant mise à jour, pour animer les déplacements.
    const before = new Map(chips().filter((c) => c.offsetWidth).map((c) => [c.dataset.uid, c.getBoundingClientRect()]));
    const todo = items.filter((i) => i.status === "needs_action");
    const done = items.filter((i) => i.status === "completed");
    this.todo.replaceChildren(...(this.rayons ? this.ranger(todo) : todo.map((i) => this.chip(i))));
    this.done.replaceChildren(...done.map((i) => this.chip(i)));
    this.empty.textContent = todo.length ? "" : tr("Tout est acheté 🎉");
    this.bar.hidden = !done.length;
    this.count.textContent = tr("Déjà acheté ({0})", done.length);
    if (CALM.matches) return;
    for (const c of chips()) {
      const old = before.get(c.dataset.uid);
      const now = c.getBoundingClientRect();
      if (!c.offsetWidth) continue;
      if (!old) c.animate?.([{ opacity: 0, transform: "scale(.4)" }, {}], 350);
      else if (old.x !== now.x || old.y !== now.y) {
        c.animate?.([{ transform: `translate(${old.x - now.x}px,${old.y - now.y}px)` }, { transform: "none" }],
          { duration: 500, easing: "cubic-bezier(.3,1.3,.5,1)" });
      }
    }
  }
  vanish(chips, then) {
    const pas = Math.min(60, 600 / chips.length);
    chips.forEach((c, n) => { c.style.animationDelay = `${n * pas}ms`; c.classList.add("bye"); });
    setTimeout(then, 350 + chips.length * pas);
  }
}

for (const [name, card] of Object.entries({
  "galets-titre": GaletsTitre,
  "galets-tuile": GaletsTuile,
  "galets-notif": GaletsNotif,
  "galets-cadre": GaletsCadre,
  "galets-maintenant": GaletsMaintenant,
  "galets-alarme": GaletsAlarme,
  "galets-sirenes": GaletsSirenes,
  "galets-liste": GaletsListe,
  "galets-chrono": GaletsChrono,
})) {
  if (!customElements.get(name)) customElements.define(name, card);
}

/* Aurore : lueurs colorees qui derivent sur toute l'interface, avec un theme Galets seulement */
(() => {
  const palettes = {
    'Galets': ['#2ee6a6', '#4aa8ff', '#c86bff'],
    'Galets Océan': ['#00c8ff', '#4d6bff', '#00ffc8'],
    'Galets Ambre': ['#ffb020', '#ff5e62', '#ff3fa4'],
    'Galets Prune': ['#c04bff', '#ff4f9a', '#5b7cff'],
    'Galets Tourmaline': ['#f472b6', '#fdba74', '#a78bfa']
  };
  if (window.__galetsAurore) return;
  window.__galetsAurore = true;
  /* Champs arrondis et cases « galet » dans toute l'interface, avec un theme Galets seulement.
     Home Assistant ne les expose pas aux themes : la feuille est ajoutee dans chaque composant. */
  const formes = (() => {
    const champ = '--ha-color-form-background:rgba(255,255,255,.1);--ha-color-form-background-hover:rgba(255,255,255,.14);--ha-border-radius-sm:24px;--ha-border-radius-square:24px';
    const anneau = (c) => `box-shadow:inset 0 0 0 2px var(${c})`;
    const saisie = (w) => `:host([data-galet]){${champ}}
      :host([data-galet][appearance="material"]) ${w}::part(base)::after{display:none}
      :host([data-galet][appearance="material"]:focus-within) ${w}::part(base){${anneau('--primary-color')}}
      :host([data-galet][appearance="material"]) ${w}.invalid::part(base){${anneau('--error-color')}}`;
    const styles = {
      'ha-input': saisie('wa-input'),
      'ha-textarea': saisie('wa-textarea'),
      'ha-picker-field': `:host([data-galet]){${champ}}
        :host([data-galet]) .field{border-radius:24px}
        :host([data-galet]) .field::after{display:none}
        :host([data-galet]) .field:focus-within{${anneau('--primary-color')}}
        :host([data-galet][invalid]) .field{${anneau('--error-color')}}`,
      'ha-checkbox': `:host([data-galet]) [part~="control"]{width:24px;height:24px;border:2px solid var(--primary-color);background:transparent;
          border-radius:58% 42% 52% 48%/46% 56% 44% 54%;transition:border-radius .25s,background-color .25s,transform .25s}
        :host([data-galet]) [part~="control"]:has(input:checked,input:indeterminate){background:var(--primary-color);color:var(--text-primary-color);
          border-radius:44% 56% 46% 54%/56% 46% 54% 44%;transform:scale(1.08)}`
    };
    let actif = false;
    const feuilles = new Map();
    const habilles = new Set();
    const habiller = (e) => {
      const racine = e.shadowRoot;
      if (!racine) return;
      let feuille = feuilles.get(e.localName);
      if (!feuille) {
        feuille = new CSSStyleSheet();
        feuille.replaceSync(styles[e.localName]);
        feuilles.set(e.localName, feuille);
      }
      if (!racine.adoptedStyleSheets.includes(feuille)) racine.adoptedStyleSheets = [...racine.adoptedStyleSheets, feuille];
      e.toggleAttribute('data-galet', actif);
      habilles.add(e);
    };
    /* composants deja affiches avant le chargement de Galets */
    const parcourir = (racine) => racine.querySelectorAll('*').forEach((e) => {
      if (styles[e.localName]) habiller(e);
      if (e.shadowRoot) parcourir(e.shadowRoot);
    });
    Object.keys(styles).forEach((nom) => customElements.whenDefined(nom).then(() => {
      const proto = customElements.get(nom).prototype;
      const avant = proto.updated;
      proto.updated = function (...a) { avant?.apply(this, a); habiller(this); };
      parcourir(document);
    }));
    return (oui) => {
      actif = oui;
      habilles.forEach((e) => { if (e.isConnected) e.toggleAttribute('data-galet', oui); else habilles.delete(e); });
      parcourir(document);
    };
  })();
  const style = document.createElement('style');
  style.textContent = `
    #galets-aurore{position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden;mix-blend-mode:screen;opacity:.26}
    #galets-aurore i{position:absolute;width:80vmax;height:80vmax;border-radius:50%;
      background:radial-gradient(closest-side,var(--c),transparent);will-change:transform;
      animation:galets-derive var(--d) steps(var(--pas)) infinite alternate}
    #galets-aurore i:nth-child(1){left:-30vmax;top:-30vmax;--d:17s;--pas:170;--x:45vw;--y:30vh}
    #galets-aurore i:nth-child(2){right:-35vmax;top:10vh;--d:23s;--pas:230;--x:-40vw;--y:35vh}
    #galets-aurore i:nth-child(3){left:15vw;bottom:-45vmax;--d:29s;--pas:290;--x:30vw;--y:-35vh}
    @keyframes galets-derive{to{transform:translate(var(--x),var(--y)) scale(1.25)}}
    @media (prefers-reduced-motion:reduce){#galets-aurore i{animation:none}}`;
  const couche = document.createElement('div');
  couche.id = 'galets-aurore';
  couche.innerHTML = '<i></i><i></i><i></i>';
  let actuel = null;
  const suivre = () => {
    const hass = document.querySelector('home-assistant')?.hass;
    if (!hass) return;
    const choix = hass.selectedTheme?.theme;
    const nom = choix === 'default' || hass.themes?.themes?.[choix] ? choix : hass.themes?.default_theme;
    // Verre givre du menu lateral, identique a la barre du haut (verifie a chaque tour : HA peut recreer le menu)
    const menu = document.querySelector('home-assistant').shadowRoot
      ?.querySelector('home-assistant-main')?.shadowRoot?.querySelector('ha-sidebar');
    if (menu) {
      const givre = Boolean(palettes[nom]);
      menu.style.background = givre ? 'var(--app-header-background-color)' : '';
      menu.style.backdropFilter = givre ? 'var(--app-header-backdrop-filter)' : '';
      menu.style.webkitBackdropFilter = menu.style.backdropFilter;
    }
    if (nom === actuel) return;
    actuel = nom;
    const p = palettes[nom];
    formes(Boolean(p));
    if (!p) { couche.remove(); style.remove(); return; }
    [...couche.children].forEach((e, i) => e.style.setProperty('--c', p[i]));
    document.head.append(style);
    document.body.append(couche);
  };
  suivre();
  setInterval(suivre, 1500);
})();

/* le curseur liquide sert aussi à la carte chauffage */
export { vague, LECTEUR };
