/** Carte « Galets » : « Mon fond ». Chaque personne choisit l'image derrière ses tableaux de bord.
 *  Le choix est gardé par Home Assistant dans son compte, comme le thème : il la suit sur tous ses appareils. */
import { tr } from "./langue.js";
const CLE = "galets_fond", PARTAGE = "galets_fonds_partages", TAILLE = 10 * 1024 * 1024 - 2048; /* limite de Home Assistant pour une image */
const FORMATS = ["image/png", "image/jpeg", "image/gif"]; /* les seuls que Home Assistant accepte */
const VIDEOS = ["video/mp4", "video/webm"], TAILLE_VIDEO = 20 * 1024 * 1024 - 2048;
/* une vidéo envoyée va dans les médias de Home Assistant */
const VIDEO = /^media-source:\/\/media_source\/[^?#]+\.(mp4|webm)$/i;
const CALME = matchMedia("(prefers-reduced-motion: reduce)");
const OFFRE = { pierres: tr("Pierres reliées"), halos: tr("Halos de couleur") };
const IMAGE = /^\/api\/image\/serve\/[0-9a-f]{32}\/original$/;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const adresse = (nom) => Object.hasOwn(OFFRE, nom) ? new URL(`./fonds/${nom}.svg`, import.meta.url).href : IMAGE.test(nom) ? new URL(nom, location.origin).href : null;

let choix = {}; /* { image, force } */
/* les fonds envoyés par cette personne, du plus récent au plus ancien */
const valable = (nom) => typeof nom === "string" && (IMAGE.test(nom) || VIDEO.test(nom));
const miens = () => [...new Set([...(Array.isArray(choix.miens) ? choix.miens : []), choix.mienne])].filter(valable).slice(0, 12);
/* ceux qu'un administrateur partage avec toute la maison : lui seul peut en changer la liste */
let partages = [];
const cartes = new Set(), fonds = new Set();
const force = () => Math.min(100, Math.max(10, Number(choix.force) || 100));

/* L'adresse d'un média est signée et expire : on la redemande à chaque fois qu'une page s'ouvre. */
const poserVideo = async (fond, nom) => {
  if (fond.galetsVideo?.nom === nom) return;
  oterVideo(fond);
  const v = el("video");
  Object.assign(v, { nom, muted: true, loop: true, playsInline: true, autoplay: !CALME.matches, disablePictureInPicture: true });
  v.setAttribute("aria-hidden", "true");
  v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
  fond.galetsVideo = v;
  fond.shadowRoot.append(v);
  const charger = async () => {
    const hass = document.querySelector("home-assistant")?.hass;
    const { url } = await hass.callWS({ type: "media_source/resolve_media", media_content_id: nom });
    if (fond.galetsVideo === v) v.src = hass.hassUrl(url);
  };
  let essais = 0;
  v.onerror = () => { if (!v.src) return; if (essais++ < 2) charger().catch(() => {}); else rendre(fond); /* fichier supprimé */ };
  v.onplaying = () => { essais = 0; };
  await charger().catch((e) => { console.warn("Galets", e); if (fond.galetsVideo === v) rendre(fond); });
};
const oterVideo = (fond) => {
  const v = fond.galetsVideo;
  if (!v) return;
  fond.galetsVideo = null;
  v.onerror = null;
  v.pause(); v.removeAttribute("src"); v.load(); v.remove();
};

/* remet le fond prévu par la page */
const rendre = (fond) => {
  oterVideo(fond);
  if (!fond.galets) return;
  fond.galets = false;
  fond.style.removeProperty("background");
  fond.style.removeProperty("opacity");
  fond._applyTheme?.();
};

/* L'élément de Home Assistant qui peint le fond d'une page. Sans choix personnel, on n'y touche pas. */
const peindre = (fond) => {
  const nom = String(choix.image ?? ""), url = adresse(nom), video = VIDEO.test(nom);
  if (video) poserVideo(fond, nom); else oterVideo(fond);
  if (url || video) {
    fond.style.setProperty("background", video ? "var(--primary-background-color)" : `center / cover no-repeat url("${url}")`, "important");
    fond.style.setProperty("opacity", `${force()}%`, "important");
    fond.toggleAttribute("fixed-background", true);
    fond.galets = true;
  } else rendre(fond);
};
customElements.whenDefined("hui-view-background").then((Fond) => {
  const avant = Fond.prototype.willUpdate;
  Fond.prototype.willUpdate = function (c) {
    avant?.call(this, c);
    for (const f of fonds) if (!f.isConnected) { oterVideo(f); fonds.delete(f); }
    fonds.add(this);
    peindre(this);
  };
});

/* Au retour dans l'application, Android peut réafficher la vidéo en noir : on la recrée. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  fonds.forEach((f) => { if (f.isConnected && f.galetsVideo) { oterVideo(f); peindre(f); } });
});

const ecouter = async () => {
  const hass = document.querySelector("home-assistant")?.hass;
  if (!hass?.connection) return setTimeout(ecouter, 500);
  try {
    await hass.connection.subscribeMessage((m) => {
      choix = m.value && typeof m.value === "object" ? m.value : {};
      fonds.forEach(peindre);
      cartes.forEach((c) => c.dessiner());
    }, { type: "frontend/subscribe_user_data", key: CLE });
    await hass.connection.subscribeMessage((m) => {
      partages = (Array.isArray(m.value) ? m.value : []).filter(valable).slice(0, 24);
      cartes.forEach((c) => c.dessiner());
    }, { type: "frontend/subscribe_system_data", key: PARTAGE });
  } catch (e) { console.warn("Galets", e); }
};
ecouter();

const CSS = `
  :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
  ha-card{display:block;padding:14px;color:#fff;border-radius:30px 18px 28px 20px;
    background:linear-gradient(155deg,rgba(28,28,36,.6),rgba(20,20,28,.45));
    backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
    border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 24px rgba(0,0,0,.26)}
  b{display:block;font-size:14px;margin:0 4px 10px}
  .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
  button{font:inherit;font-size:12px;font-weight:700;color:#fff;cursor:pointer;height:84px;padding:0 0 8px;border:0;display:flex;align-items:flex-end;justify-content:center;
    border-radius:26px 16px 24px 18px;background:rgba(0,0,0,.35) center/cover;text-shadow:0 1px 4px #000,0 0 2px #000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
  .m{position:relative;display:grid}.m>button:first-child{position:relative;overflow:hidden}.m video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}.m>button{isolation:isolate}
  .m>button[aria-pressed="true"]::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 3px #fff}
  .x{position:absolute;top:4px;right:4px;height:32px;min-width:32px;padding:0 9px;align-items:center;border-radius:16px;background:rgba(0,0,0,.65)}.x.sur{background:#be123c}
  .p{position:absolute;top:4px;left:4px;height:32px;width:32px;padding:0;align-items:center;border-radius:16px;background:rgba(0,0,0,.65);--mdc-icon-size:18px}.m .p[aria-pressed="true"]{background:#2f7d5b;box-shadow:inset 0 0 0 2px #fff}.m .p::after{content:none!important}
  .m .p:not([aria-pressed="true"]) ha-icon{opacity:.75}
  button[aria-pressed="true"]{box-shadow:inset 0 0 0 3px #fff}
  button:focus-visible{outline:2px solid #fff;outline-offset:2px}
  label{display:flex;align-items:center;gap:12px;margin:14px 4px 0;font-size:12px;font-weight:700}
  input[type=range]{flex:1;min-width:0;height:32px;accent-color:#8fd1b4}
  p{margin:10px 4px 0;font-size:12px;line-height:1.4}[hidden]{display:none!important}`;

class GaletsFond extends HTMLElement {
  static getStubConfig() { return {}; }
  setConfig(config) { this.config = config; }
  getCardSize() { return 3; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(hass) { this._hass = hass; if (!this.shadowRoot) this.construire(); }
  connectedCallback() { cartes.add(this); this.dessiner(); }
  disconnectedCallback() { cartes.delete(this); }
  garder(changement) {
    return this._hass.callWS({ type: "frontend/set_user_data", key: CLE, value: { ...choix, ...changement } })
      .catch((e) => { console.warn("Galets", e); this.dire(tr("Le choix n’a pas pu être enregistré.")); });
  }
  /** Un fond envoyé : le toucher le choisit, ✕ puis « Supprimer ? » l'efface de Home Assistant. */
  partager(nom, oui) {
    return this._hass.callWS({ type: "frontend/set_system_data", key: PARTAGE, value: [...(oui ? [nom] : []), ...partages.filter((n) => n !== nom)] })
      .catch((e) => { console.warn("Galets", e); this.dire(tr("Le choix n’a pas pu être enregistré.")); });
  }
  vignette(nom) {
    const v = el("div", "m"), video = VIDEO.test(nom), choisir = el("button", "", miens().includes(nom) ? (video ? tr("Ma vidéo") : tr("Mon image")) : tr("Partagé")), oter = el("button", "x", "✕");
    v.nom = nom;
    choisir.type = oter.type = "button";
    choisir.onclick = () => this.garder({ image: nom });
    if (video) this.apercu(nom, choisir); else choisir.style.backgroundImage = `url("${adresse(nom)}")`;
    oter.setAttribute("aria-label", tr("Supprimer ce fond"));
    oter.onclick = () => {
      if (oter.classList.toggle("sur")) {
        oter.textContent = tr("Supprimer ?");
        v.minuterie = setTimeout(() => { oter.className = "x"; oter.textContent = "✕"; }, 4000);
      } else { clearTimeout(v.minuterie); this.supprimer(nom); }
    };
    v.append(choisir);
    if (miens().includes(nom)) v.append(oter);
    if (this._hass.user.is_admin) {
      const p = el("button", "p"), icone = el("ha-icon");
      icone.setAttribute("icon", "mdi:account-group");
      p.type = "button";
      p.title = tr("Proposer ce fond à toute la maison");
      p.setAttribute("aria-label", p.title);
      p.setAttribute("aria-pressed", String(partages.includes(nom)));
      p.onclick = () => this.partager(nom, !partages.includes(nom));
      p.append(icone);
      v.append(p);
    }
    return v;
  }
  async apercu(nom, bouton) {
    try {
      const { url } = await this._hass.callWS({ type: "media_source/resolve_media", media_content_id: nom });
      const film = el("video");
      Object.assign(film, { muted: true, playsInline: true, preload: "metadata", src: `${this._hass.hassUrl(url)}#t=0.1` });
      bouton.prepend(film);
    } catch (e) { /* fichier absent : la vignette reste, pour pouvoir l'ôter */ }
  }
  async supprimer(nom) {
    try {
      await this._hass.callWS(VIDEO.test(nom) ? { type: "media_source/local_source/remove", media_content_id: nom } : { type: "image/delete", image_id: nom.split("/")[4] });
      this.dire("");
    } catch (e) {
      if (e?.code === "unauthorized") this.dire(tr("Retiré de votre liste. Seul un administrateur peut effacer le fichier de Home Assistant."));
      else if (e?.code !== "not_found") { console.warn("Galets", e); return this.dire(tr("Ce fond n’a pas pu être supprimé.")); }
    }
    if (partages.includes(nom) && this._hass.user.is_admin) await this.partager(nom, false);
    await this.garder({ miens: miens().filter((n) => n !== nom), mienne: undefined, ...(choix.image === nom ? { image: "" } : {}) });
  }
  dire(texte) { this.message.textContent = texte; this.message.hidden = !texte; }
  async envoyer(fichier) {
    if (!fichier) return;
    if (VIDEOS.includes(fichier.type)) return this.envoyerVideo(fichier);
    if (!FORMATS.includes(fichier.type)) return this.dire(tr("Il faut une image PNG, JPG ou GIF, ou une vidéo MP4 ou WebM."));
    if (fichier.size > TAILLE) return this.dire(tr("Cette image est trop lourde : 10 Mo au maximum."));
    this.dire(tr("Envoi de l’image…"));
    try {
      const corps = new FormData();
      corps.append("file", fichier);
      const r = await this._hass.fetchWithAuth("/api/image/upload", { method: "POST", body: corps });
      if (!r.ok) throw new Error(r.status);
      const image = `/api/image/serve/${(await r.json()).id}/original`;
      this.dire("");
      await this.garder({ image, miens: [image, ...miens()], mienne: undefined });
    } catch (e) { console.warn("Galets", e); this.dire(tr("Home Assistant a refusé cette image.")); }
  }
  async envoyerVideo(fichier) {
    if (!this._hass.user.is_admin) return this.dire(tr("Home Assistant réserve l’envoi de vidéos aux administrateurs. L’un d’eux peut l’envoyer, puis la partager avec toute la maison."));
    if (fichier.size > TAILLE_VIDEO) return this.dire(tr("Cette vidéo est trop lourde : 20 Mo au maximum."));
    this.dire(tr("Envoi de la vidéo…"));
    try {
      const racine = await this._hass.callWS({ type: "media_source/browse_media", media_content_id: "media-source://media_source" });
      /* un seul dossier de médias : c'est la racine elle-même ; plusieurs : le premier */
      const dossier = /^media-source:\/\/media_source\/.+/.test(racine.media_content_id) ? racine.media_content_id : racine.children?.[0]?.media_content_id;
      if (!dossier) throw new Error("media");
      const corps = new FormData();
      corps.append("media_content_id", dossier);
      corps.append("file", fichier, `galets-fond-${Date.now()}.${fichier.type === "video/webm" ? "webm" : "mp4"}`);
      const r = await this._hass.fetchWithAuth("/api/media_source/local_source/upload", { method: "POST", body: corps });
      if (!r.ok) throw new Error(r.status);
      const image = (await r.json()).media_content_id.replace("/./", "/"); /* sinon l'adresse signée est refusée */
      this.dire("");
      await this.garder({ image, miens: [image, ...miens()], mienne: undefined });
    } catch (e) { console.warn("Galets", e); this.dire(tr("Home Assistant a refusé cette vidéo.")); }
  }
  construire() {
    const root = this.attachShadow({ mode: "open" }), carte = el("ha-card"), grille = el("div", "g");
    const fichier = el("input"); fichier.type = "file"; fichier.accept = [...FORMATS, ...VIDEOS].join(); fichier.hidden = true;
    fichier.onchange = () => { this.envoyer(fichier.files[0]); fichier.value = ""; };
    const bouton = (texte, faire) => { const b = el("button", "", texte); b.type = "button"; b.onclick = faire; grille.append(b); return b; };
    this.boutons = [["", bouton(tr("Celui de la page"), () => this.garder({ image: "" }))],
      ...Object.entries(OFFRE).map(([nom, texte]) => { const b = bouton(texte, () => this.garder({ image: nom })); b.style.backgroundImage = `url("${adresse(nom)}")`; return [nom, b]; })];
    this.ajout = bouton(tr("Choisir une image ou une vidéo…"), () => fichier.click());
    this.reglage = el("label", "", tr("Intensité"));
    this.curseur = el("input"); Object.assign(this.curseur, { type: "range", min: 10, max: 100, step: 5 });
    this.curseur.onchange = () => this.garder({ force: Number(this.curseur.value) });
    this.reglage.append(this.curseur);
    this.message = el("p"); this.message.hidden = true; this.message.setAttribute("role", "status");
    carte.append(el("b", "", tr("Mon fond")), grille, this.reglage, this.message, fichier);
    root.append(el("style", "", CSS), carte);
    (window.galetsSurfaces ??= new Set()).add(this);
    this.dessiner();
  }
  dessiner() {
    if (!this.shadowRoot) return;
    const image = choix.image ?? "", liste = [...new Set([...miens(), ...partages])], etat = JSON.stringify([liste, miens(), partages]);
    for (const [nom, b] of this.boutons) b.setAttribute("aria-pressed", String(nom === image));
    if (etat !== this.liste) {
      this.liste = etat;
      this.vignettes?.forEach((v) => v.remove());
      this.vignettes = liste.map((nom) => this.vignette(nom));
      this.ajout.before(...this.vignettes);
    }
    this.vignettes.forEach((v) => v.firstChild.setAttribute("aria-pressed", String(v.nom === image)));
    this.reglage.hidden = !adresse(String(image)) && !VIDEO.test(String(image));
    this.curseur.value = force();
  }
}
if (!customElements.get("galets-fond")) customElements.define("galets-fond", GaletsFond);
