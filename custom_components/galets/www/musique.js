/** Carte « Galets » : chercher une musique (à la voix ou au clavier) et la lancer sur un lecteur Music Assistant. */
import { tr } from "./langue.js";
import { vague, LECTEUR } from "./galets.js";
(() => {
  const SURFACES = (window.galetsSurfaces ??= new Set());
  const ICI = "ici"; // choix « Cet appareil »
  /* adresse YouTube Music (ou YouTube) collée dans la recherche : la liste ou le titre qu'elle désigne */
  function lireAdresse(texte) {
    let u;
    try { u = new URL(/^https?:\/\//i.test(texte) ? texte : `https://${texte}`); } catch { return null; }
    const hote = u.hostname.replace(/^(www|m|music)\./, "");
    if (hote !== "youtube.com" && hote !== "youtu.be") return null;
    const liste = u.searchParams.get("list") ?? /^\/browse\/VL([\w-]+)/.exec(u.pathname)?.[1];
    const titre = u.searchParams.get("v") ?? (hote === "youtu.be" ? u.pathname.slice(1) : null);
    const [type, id] = liste ? ["playlist", liste] : ["track", titre];
    return /^[\w-]+$/.test(id ?? "") ? { media_type: type, id } : null;
  }
  /* l'adresse interne dépend du module installé : « YouTube Music » ou sa version sans compte, qui préfixe les listes de VL */
  function adresseInterne(source, { media_type, id }) {
    const vl = source.startsWith("ytmusic_free") && media_type === "playlist" && !id.startsWith("VL") ? "VL" : "";
    return `${source}://${media_type}/${vl}${id}`;
  }
  const GROUPES = [["miennes", tr("Mes listes de lecture")], ["tracks", tr("Titres")], ["artists", tr("Artistes")], ["albums", tr("Albums")], ["playlists", tr("Listes de la communauté")], ["radio", tr("Radios")]];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  /* curseur « Liquid Galet » : mêmes value, max, disabled et évènements input/change qu'un curseur natif */
  function curseur(nom, pas) {
    const z = el("div", "lg swiper");
    z.setAttribute("role", "slider");
    z.setAttribute("aria-label", nom);
    z.setAttribute("aria-valuemin", "0");
    z.tabIndex = 0;
    z.innerHTML = `<div class="eau"><div class="corps"></div></div>`;
    const eau = z.firstChild;
    eau.append(vague(7), vague(9));
    let valeur = 0, max = 100, bloque = false, tenu = false;
    const peindre = () => {
      eau.style.width = `${6 + (max ? valeur / max : 0) * 94}%`;
      z.setAttribute("aria-valuemax", String(max));
      z.setAttribute("aria-valuenow", String(valeur));
    };
    const borner = (v) => Math.round(Math.min(max, Math.max(0, Number(v) || 0)));
    Object.defineProperties(z, {
      value: { get: () => valeur, set: (v) => { valeur = borner(v); peindre(); } },
      max: { get: () => max, set: (v) => { max = Number(v) || 0; valeur = borner(valeur); peindre(); } },
      disabled: { get: () => bloque, set: (v) => { bloque = v; z.setAttribute("aria-disabled", String(Boolean(v))); } },
    });
    const viser = (e) => {
      const r = z.getBoundingClientRect();
      z.value = ((e.clientX - r.left) / r.width) * max;
      z.dispatchEvent(new Event("input"));
    };
    z.onpointerdown = (e) => { if (bloque) return; tenu = true; z.setPointerCapture?.(e.pointerId); viser(e); };
    z.onpointermove = (e) => { if (tenu) viser(e); };
    z.onpointerup = () => { if (!tenu) return; tenu = false; z.dispatchEvent(new Event("change")); };
    z.onpointercancel = () => { tenu = false; z.dispatchEvent(new Event("annule")); };
    z.onkeydown = (e) => {
      const sens = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!sens || bloque) return;
      e.preventDefault();
      z.value = valeur + sens * pas;
      z.dispatchEvent(new Event("change"));
    };
    peindre();
    return z;
  }
  const CSS = `
    :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
    ha-card{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:14px;color:#fff;border-radius:30px 18px 28px 20px;
      background:linear-gradient(155deg,rgba(28,28,36,.58),rgba(20,20,28,.42));
      backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
      border:1px solid rgba(255,255,255,.14);border-top-color:rgba(255,255,255,.24);
      box-shadow:0 8px 24px rgba(0,0,0,.26),inset 0 1px 0 rgba(255,255,255,.08)}
    button,input,select{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
    button{border:0;background:none;padding:0;cursor:pointer;text-align:left}
    form{display:flex;gap:8px;margin:0}
    input{flex:1;min-width:0;height:52px;padding:0 20px;font-size:17px;border-radius:26px 18px 26px 18px;
      background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.2);outline:none}
    input:focus{border-color:var(--primary-color,#f472b6)}
    input::placeholder{color:rgba(255,255,255,.65)}
    .rond{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:56% 44% 50% 50%/48% 52% 48% 52%;background:rgba(0,0,0,.38)}
    .charge{position:relative}
    .charge ha-icon{visibility:hidden}
    .charge::after{content:"";position:absolute;inset:0;margin:auto;box-sizing:border-box;width:24px;height:24px;border-radius:50%;border:3px solid rgba(255,255,255,.3);border-top-color:#fff;animation:tourne .8s linear infinite}
    .grand.charge::after{width:38px;height:38px;border-width:4px}
    .epingle .retirer.charge{opacity:1}
    @keyframes tourne{to{transform:rotate(1turn)}}
    .micro{background:color-mix(in srgb,var(--primary-color,#f472b6) 75%,#000)}
    .micro.actif{animation:ecoute 1s ease-in-out infinite}
    @keyframes ecoute{50%{box-shadow:0 0 0 8px color-mix(in srgb,var(--primary-color,#f472b6) 40%,transparent)}}
    @media (prefers-reduced-motion:reduce){.micro.actif{animation:none;box-shadow:0 0 0 4px #fff}}
    .lecteur{position:relative;justify-self:start;display:flex;align-items:center;max-width:100%;border-radius:22px 16px 22px 16px;
      background:color-mix(in srgb,var(--primary-color,#f472b6) 28%,rgba(0,0,0,.45));border:1px solid color-mix(in srgb,var(--primary-color,#f472b6) 55%,transparent)}
    .lecteur:focus-within{border-color:#fff}
    .lecteur ha-icon{position:absolute;pointer-events:none;--mdc-icon-size:20px}
    .lecteur ha-icon:first-child{left:16px}.lecteur ha-icon:last-child{right:20px}
    select{appearance:none;-webkit-appearance:none;height:44px;max-width:100%;padding:0 56px 0 46px;font-size:15px;font-weight:700;background:transparent;border:0;outline:none;cursor:pointer;text-overflow:ellipsis}
    option{background:#1c1c24;color:#fff;font-weight:500}
    .cours{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 8px 8px 8px;border-radius:24px 16px;background:rgba(0,0,0,.34)}
    .cours .boutons{display:flex;gap:6px;margin-left:auto}
    .cours .texte{flex:1 1 90px;min-width:0;padding-left:8px}
    .temps{flex:1 1 100%;display:flex;align-items:center;gap:8px;padding:0 6px;font-size:12px;font-variant-numeric:tabular-nums}
    .temps .lg,.volume .lg{flex:1;min-width:0;height:34px;padding:0;cursor:pointer;touch-action:pan-y}
    .temps .lg[aria-disabled=true]{cursor:default}
    .lg:focus-visible{outline:2px solid #fff}
    b,small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    b{font-size:14px}small{font-size:12px;opacity:.8}
    h3{margin:4px 4px 8px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;opacity:.8}
    .grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
    .epingle{display:flex;gap:4px;align-items:center;min-width:0}
    .epingle>.r{flex:1;min-width:0}
    .epingle .retirer{flex:none;width:40px;height:40px;border-radius:50%;text-align:center;opacity:.6}
    .epingle .retirer.sur{background:var(--error-color,#c0392b);color:#fff;opacity:1}
    .epingler{display:flex;gap:8px;margin-top:8px;align-items:center}
    .epingler input{height:44px;padding:0 16px;font-size:16px;border-radius:22px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.3)}
    .epingler button{flex:none;min-height:44px;padding:0 18px;border-radius:22px;background:var(--primary-color,#f472b6);color:var(--text-primary-color,#fff);font-weight:600}
    .r{display:flex;align-items:center;gap:10px;min-width:0;padding:6px 10px 6px 6px;border-radius:18px;background:rgba(0,0,0,.3)}
    .r>div:last-child{flex:1;min-width:0}
    .r:active{transform:scale(.98)}
    .r[data-etat]{box-shadow:inset 0 0 0 2px var(--primary-color,#f472b6)}
    .i{flex:none;width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,.1) center/cover;display:grid;place-items:center}
    .artists .i{border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
    .msg{font-size:14px;opacity:.85;padding:4px 6px}
    .cours .texte{cursor:pointer}
    .cours .mini{flex:none;width:52px;height:52px;border-radius:16px 10px 14px 12px;background:center/cover;cursor:pointer}
    .cours .mini[hidden]{display:none}
    .cours .mini:not([hidden])+.texte{padding-left:0}
    dialog{box-sizing:border-box;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;color:#fff;background:#14141a;overflow:hidden;
      /* barre d'état, caméra et barre de gestes du téléphone : l'application Home Assistant donne leur taille, sinon le navigateur */
      --haut:var(--safe-area-inset-top,env(safe-area-inset-top,0px));--bas:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px));
      --gauche:var(--safe-area-inset-left,env(safe-area-inset-left,0px));--droite:var(--safe-area-inset-right,env(safe-area-inset-right,0px))}
    .fond{position:absolute;inset:-60px;background:center/cover;filter:blur(48px) brightness(.42) saturate(150%)}
    .vue{position:relative;box-sizing:border-box;height:100%;display:grid;gap:24px;--bord:24px;padding:calc(var(--bord) + var(--haut)) calc(var(--bord) + var(--droite)) calc(var(--bord) + var(--bas)) calc(var(--bord) + var(--gauche));grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
    .fermer{position:absolute;z-index:1;top:calc(16px + var(--haut));right:calc(16px + var(--droite))}
    .gauche{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;min-height:0;text-align:center}
    .pochette{flex:0 1 auto;width:min(100%,52vh);min-height:0;aspect-ratio:1;border-radius:36px 20px 32px 24px;background:rgba(255,255,255,.08) center/cover;display:grid;place-items:center;--mdc-icon-size:96px;box-shadow:0 18px 50px rgba(0,0,0,.5)}
    .gauche>.noms{width:100%}.noms b{font-size:26px}.noms small{font-size:18px}
    .gauche .temps,.gauche .volume{flex:none;box-sizing:border-box;width:min(100%,520px)}
    .gauche .boutons{display:flex;gap:18px;align-items:center}
    .gauche .boutons .rond{width:64px;height:64px;--mdc-icon-size:32px}
    .gauche .boutons .rond.grand{width:80px;height:80px;--mdc-icon-size:44px;background:color-mix(in srgb,var(--primary-color,#f472b6) 75%,#000)}
    .volume{display:flex;align-items:center;gap:12px}
    .gauche .lg{height:40px}
    .droite{display:flex;flex-direction:column;gap:12px;min-height:0;margin-top:64px;padding:14px;border-radius:30px 18px 28px 20px;background:rgba(0,0,0,.34)}
    .onglets{display:flex;gap:8px}
    .onglets button{flex:1;height:44px;text-align:center;font-weight:700;border-radius:22px 16px;background:rgba(255,255,255,.08)}
    .onglets button[aria-selected=true]{background:color-mix(in srgb,var(--primary-color,#f472b6) 70%,#000)}
    .defile{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
    .paroles p{margin:0;padding:8px 6px;font-size:24px;font-weight:700;line-height:1.3;opacity:.38;transition:opacity .25s}
    .paroles p.ici{opacity:1}
    .paroles.fixes p{font-size:18px;opacity:.9;padding:3px 6px}
    .suivants .r{margin-bottom:8px;width:100%;border:0;text-align:left;cursor:pointer}
    .suivants .r[data-etat]{animation:attente 1s ease-in-out infinite}
    @keyframes attente{50%{opacity:.5}}
    @media (orientation:portrait){.vue{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:14px;--bord:16px}
      .pochette{width:min(60%,24vh)}.droite{margin-top:0}.gauche{padding-top:40px;gap:8px}}
    @media (max-height:520px) and (orientation:landscape){.gauche{gap:6px}.pochette{width:min(100%,34vh)}.noms b{font-size:18px}.noms small{font-size:14px}.droite{margin-top:56px}}
    [hidden]{display:none!important}`;

  /* envoie le micro par paquets ; chargé dans le fil audio du navigateur */
  const CAPTEUR = `registerProcessor("galets-micro",class extends AudioWorkletProcessor{constructor(){super();this.t=[];this.n=0}
    process(e){const c=e[0][0];if(c){this.t.push(c.slice());this.n+=c.length;if(this.n>=1600){const s=new Int16Array(this.n);let i=0;
    for(const b of this.t)for(const v of b)s[i++]=Math.max(-1,Math.min(1,v))*32767;this.port.postMessage(s,[s.buffer]);this.t=[];this.n=0}}return true}})`;
  const duree = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  /* paroles au format LRC : « [01:23.45]texte », plusieurs repères possibles par ligne */
  const lireLrc = (lrc) => {
    const lignes = [];
    for (const ligne of String(lrc ?? "").split(/\r?\n/)) {
      const reperes = [...ligne.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      const texte = ligne.replace(/\[[^\]]*\]|<\d+:\d+(?:\.\d+)?>/g, "").trim();
      for (const [, min, s] of reperes) lignes.push({ a: Number(min) * 60 + Number(s), texte });
    }
    return lignes.sort((x, y) => x.a - y.a);
  };
  const INVITE = tr("Écris, ou touche le micro et dis ce que tu veux écouter.");

  /* modèle de l'appareil qui affiche la page (tablette ou téléphone Android) : son lecteur porte souvent ce nom */
  const simple = (t) => String(t ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  let modele = simple(/Android [^;)]*; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/.exec(navigator.userAgent)?.[1]);
  const modelePrecis = navigator.userAgentData?.getHighEntropyValues?.(["model"]).then((v) => { modele = simple(v.model) || modele; }).catch(() => {});
  const ici = (nom) => modele.length >= 4 && simple(nom).includes(modele);

  /* le navigateur devient lui-même un lecteur ; partagé entre les pages pour que la musique continue */
  const navigateur = () => {
    const ua = navigator.userAgent;
    const systeme = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : "Linux";
    /* un suffixe propre à ce navigateur : c'est par son nom qu'on le retrouve dans Home Assistant */
    let marque; try { marque = localStorage.getItem("galets_musique_marque"); } catch { /* stockage refusé */ }
    if (!marque) {
      marque = Math.random().toString(36).slice(2, 6).toUpperCase();
      try { localStorage.setItem("galets_musique_marque", marque); } catch { /* stockage refusé */ }
    }
    return `Navigateur ${systeme} ${marque}`;
  };
  /* identité rangée à part : un nom donné reste lié à une seule identité dans Music Assistant */
  const RANGEMENT = {
    getItem: (cle) => { try { return localStorage.getItem(`galets2_${cle}`); } catch { return null; } },
    setItem: (cle, valeur) => { try { localStorage.setItem(`galets2_${cle}`, valeur); } catch { /* stockage refusé */ } },
    removeItem: (cle) => { try { localStorage.removeItem(`galets2_${cle}`); } catch { /* stockage refusé */ } },
  };
  /* écran verrouillé et notifications du téléphone : titre, pochette et boutons */
  function annoncer(ici) {
    const session = navigator.mediaSession;
    const { lecteur, etat } = ici;
    if (!session || !lecteur || !etat) return;
    const piste = etat.serverState?.metadata;
    const commandes = etat.serverState?.controller?.supported_commands ?? [];
    const joue = etat.groupState?.playback_state ? etat.groupState.playback_state === "playing" : etat.isPlaying;
    if (piste?.title) {
      /* la pochette passe par Home Assistant : celle de Music Assistant, en http, serait refusée en https */
      const hass = document.querySelector("home-assistant")?.hass ?? ici.hass;
      const vignette = hass.states[entiteDe(hass, ici.nom)]?.attributes.entity_picture;
      const src = vignette ? new URL(hass.hassUrl(vignette), location.href).href : piste.artwork_url?.startsWith("https:") ? piste.artwork_url : "";
      const cle = [piste.title, piste.artist, piste.album, src].join("|");
      if (cle !== ici.affiche) {
        ici.affiche = cle;
        session.metadata = new MediaMetadata({ title: piste.title, artist: piste.artist ?? "", album: piste.album ?? "", artwork: src ? [{ src }] : [] });
      }
      session.playbackState = joue ? "playing" : "paused";
      /* sans cela, le téléphone affiche la durée du son silencieux qui maintient la lecture */
      const temps = lecteur.trackProgress;
      /* nouveau titre annoncé mais pas encore de son : le compteur attend à zéro */
      if ((lecteur.scheduler?.measureBufferedPlaybackRunwaySec?.() ?? 1) > 0) ici.entendu = piste.title;
      const attend = joue && ici.entendu !== piste.title;
      if (temps?.durationMs > 0) {
        const position = attend ? 0 : Math.min(Math.max(temps.positionMs, 0), temps.durationMs) / 1000;
        try { session.setPositionState({ duration: temps.durationMs / 1000, position, playbackRate: attend ? 0.0001 : 1 }); } catch { /* valeurs refusées */ }
      }
    }
    for (const [bouton, commande] of [["play", "play"], ["pause", "pause"], ["previoustrack", "previous"], ["nexttrack", "next"]]) {
      try { session.setActionHandler(bouton, commandes.includes(commande) ? () => lecteur.sendCommand(commande) : null); } catch { /* bouton inconnu de ce navigateur */ }
    }
    /* toucher la barre de progression : Music Assistant saute à cet endroit du titre */
    try {
      session.setActionHandler("seekto", ({ seekTime }) => {
        const hass = document.querySelector("home-assistant")?.hass ?? ici.hass;
        hass.callService("media_player", "media_seek", { entity_id: entiteDe(hass, ici.nom), seek_position: seekTime });
      });
    } catch { /* barre fixe sur ce navigateur */ }
  }
  function preparer(hass) {
    return (window.galetsIci ??= (async () => {
      const { SendspinPlayer } = await import("./sendspin.js");
      /* adresse signée par Home Assistant : valable un jour, pour ce seul relais */
      const { path } = await hass.callWS({ type: "auth/sign_path", path: "/api/galets/sendspin", expires: 86400 });
      const url = new URL(hass.hassUrl(path), location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      const ici = { ne: Date.now(), nom: navigateur(), hass };
      /* la position et la pochette arrivent après coup : on les rafraîchit */
      ici.rafraichir = setInterval(() => annoncer(ici), 1000);
      ici.lecteur = new SendspinPlayer({ url: url.href, clientName: ici.nom, storage: RANGEMENT, productName: "Galets", manufacturer: "Galets", codecs: ["flac", "pcm"], onStateChange: (etat) => { ici.etat = etat; annoncer(ici); },
        /* jamais de nouvel essai avec la même adresse : après un redémarrage de Home Assistant sa signature ne vaut plus rien */
        reconnect: { maxAttempts: 0, onExhausted: () => { ici.perdu = true; clearInterval(ici.rafraichir); window.galetsIci = undefined; ici.lecteur.destroy(); } } });
      return ici;
    })().catch((erreur) => { window.galetsIci = undefined; throw erreur; }));
  }
  /* l'entité que Home Assistant a créée pour ce navigateur. Music Assistant lui donne son propre
     identifiant : seul le nom annoncé permet de la reconnaître */
  const entiteDe = (hass, nom) => {
    const appareils = new Set(Object.values(hass.devices ?? {}).filter((d) => d.name === nom).map((d) => d.id));
    const trouvees = Object.values(hass.entities ?? {}).filter((e) => appareils.has(e.device_id) && e.platform === "music_assistant" && e.entity_id.startsWith("media_player.")).map((e) => e.entity_id);
    return trouvees.find((id) => hass.states[id] && hass.states[id].state !== "unavailable");
  };

  /* le dessin de « Cet appareil » : téléphone, tablette ou ordinateur */
  const dessinDIci = () => {
    const ua = navigator.userAgent;
    const tactile = /Android|iPhone|iPad/.test(ua) || (/Mac OS/.test(ua) && navigator.maxTouchPoints > 1);
    if (!tactile) return "mdi:monitor";
    return Math.min(screen.width, screen.height) >= 600 ? "mdi:tablet" : "mdi:cellphone";
  };

  class GaletsMusique extends HTMLElement {
    static getStubConfig() { return {}; }
    static getConfigForm() {
      return {
        schema: [{ name: "player", selector: { entity: { domain: "media_player", integration: "music_assistant" } } }],
        computeLabel: () => tr("Lecteur"),
      };
    }
    setConfig(config) { this.config = config; }
    getCardSize() { return 8; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    set hass(hass) {
      this._hass = hass;
      if (!this.shadowRoot) this.construire();
      const lecteurs = Object.values(hass.entities ?? {}).filter((e) => e.platform === "music_assistant" && e.entity_id.startsWith("media_player.") && !e.hidden)
        .map((e) => e.entity_id)/* sans type de lecteur, c'est un simple écran (tableau de bord affiché sur un Nest Hub) */
        .filter((id) => hass.states[id]?.attributes.mass_player_type && hass.states[id].state !== "unavailable").sort();
      /* « Cet appareil » d'abord : son lecteur Music Assistant s'il en a un (tablette), sinon le navigateur */
      if (this.moi?.perdu) this.moi = this.nomNavigateur = undefined; // connexion coupée : on repartira d'une adresse neuve
      this.natif = lecteurs.find((id) => ici(hass.states[id].attributes.friendly_name));
      this.tous = lecteurs;
      const moi = this.nomNavigateur ? entiteDe(hass, this.nomNavigateur) : undefined;
      const autres = lecteurs.filter((id) => id !== this.natif && id !== moi);
      this.choisi = autres.includes(this.voulu) ? this.voulu : ICI;
      this.lecteur = this.config.player || (this.choisi === ICI ? this.natif || moi : this.choisi);
      const cle = autres.map((id) => `${id}:${hass.states[id].attributes.friendly_name}`).join();
      if (cle !== this.cleLecteurs) {
        this.cleLecteurs = cle;
        this.choix.replaceChildren(Object.assign(el("option", "", tr("Cet appareil")), { value: ICI }),
          ...autres.map((id) => Object.assign(el("option", "", hass.states[id].attributes.friendly_name || id), { value: id })));
      }
      this.etiquette.hidden = !!this.config.player;
      this.choix.value = this.choisi;
      this.dessin.setAttribute("icon", this.choisi === ICI ? dessinDIci() : "mdi:speaker");
      /* le navigateur se prépare à l'avance : le son doit être débloqué au moment même du toucher */
      if (!this.config.player && this.choisi === ICI && !this.natif) this.preparerIci();
      this.etatLecteur();
    }
    bouton(cls, icone, label, action) {
      const b = el("button", cls);
      b.type = "button";
      b.setAttribute("aria-label", label);
      const i = document.createElement("ha-icon");
      i.setAttribute("icon", icone);
      b.append(i);
      if (action) b.addEventListener("click", action);
      return b;
    }
    /* précédent ou suivant ; on peut rappuyer pendant le chargement pour sauter plusieurs titres */
    boutonPasser(service) {
      const suivant = service === "media_next_track";
      return this.bouton(`rond ${service}`, suivant ? "mdi:skip-next" : "mdi:skip-previous", tr(suivant ? "Suivant" : "Précédent"), () => this.passer(service));
    }
    /* le dessin du bouton laisse la place à un rond qui tourne */
    charge(boutons, oui) {
      for (const b of boutons) if (b.classList.contains("charge") !== oui) { b.classList.toggle("charge", oui); b.setAttribute("aria-busy", oui); }
    }
    construire() {
      const root = this.attachShadow({ mode: "open" });
      const carte = el("ha-card");
      const form = el("form");
      this.champ = el("input");
      Object.assign(this.champ, { type: "search", placeholder: tr("Artiste, titre, album…"), enterKeyHint: "search", autocomplete: "off" });
      this.champ.setAttribute("aria-label", tr("Chercher une musique"));
      /* la recherche part toute seule quand on arrête d'écrire ou de dicter */
      this.champ.addEventListener("input", () => { clearTimeout(this.attente); this.attente = setTimeout(() => this.chercher(), 900); });
      form.addEventListener("submit", (e) => { e.preventDefault(); this.champ.blur(); this.chercher(true); });
      const effacer = this.bouton("rond", "mdi:close", tr("Effacer"), () => { this.arreter(); this.champ.value = ""; this.chercher(); });
      this.micro = this.bouton("rond micro", "mdi:microphone", tr("Dicter"), () => this.ecouter());
      this.boutonListes = this.bouton("rond", "mdi:playlist-music", tr("Mes listes de lecture"), () => this.mesListes());
      form.append(this.champ, effacer, this.micro, this.boutonListes);
      this.choix = el("select");
      this.choix.setAttribute("aria-label", tr("Lecteur"));
      this.choix.addEventListener("change", () => {
        const ancien = this.lecteur;
        this.voulu = this.choix.value;
        this.debloquer(); // tout de suite, pendant le toucher
        this.hass = this._hass;
        this.suivre(ancien);
      });
      this.etiquette = el("div", "lecteur");
      this.dessin = document.createElement("ha-icon");
      const fleche = document.createElement("ha-icon");
      fleche.setAttribute("icon", "mdi:chevron-down");
      this.etiquette.append(this.dessin, this.choix, fleche);
      this.cours = el("div", "cours");
      const texte = el("div", "texte");
      this.titre = el("b"); this.artiste = el("small");
      texte.append(this.titre, this.artiste);
      const agir = (service) => () => this._hass.callService("media_player", service, { entity_id: this.lecteur });
      this.pause = this.bouton("rond pause", "mdi:play-pause", tr("Lecture ou pause"), agir("media_play_pause"));
      const boutons = el("div", "boutons");
      boutons.append(this.boutonPasser("media_previous_track"), this.pause, this.boutonPasser("media_next_track"));
      /* barre de progression : toucher ou glisser pour sauter dans le titre */
      this.temps = el("div", "temps");
      this.ecoule = el("span"); this.total = el("span");
      this.barre = curseur(tr("Position dans le titre"), 5);
      this.barre.addEventListener("annule", () => { this.glisse = false; });
      this.barre.addEventListener("input", () => { this.glisse = true; this.ecoule.textContent = duree(this.barre.value); });
      this.barre.addEventListener("change", () => this.sauter(Number(this.barre.value)));
      this.temps.append(this.ecoule, this.barre, this.total);
      const agrandir = this.bouton("rond agrandir", "mdi:arrow-expand", tr("Agrandir le lecteur"), () => this.ouvrir());
      texte.addEventListener("click", () => this.ouvrir());
      const radio = this.bouton("rond radio-ici", "mdi:radio-tower", tr("Radio de l’artiste"), () => this.radioEnCours());
      boutons.append(radio, agrandir);
      this.mini = el("div", "mini");
      this.mini.addEventListener("click", () => this.ouvrir());
      this.cours.append(this.mini, texte, boutons, this.temps);
      this.resultats = el("div");
      this.message = el("div", "msg", INVITE);
      carte.append(form, this.etiquette, this.cours, this.message, this.resultats);
      root.append(el("style", "", LECTEUR + CSS), carte, this.construireVue(agir));
      SURFACES.add(this);
      modelePrecis?.then(() => this._hass && (this.hass = this._hass));
    }
    construireVue(agir) {
      const vue = (this.vue = el("dialog"));
      vue.setAttribute("aria-label", tr("Lecteur en grand"));
      this.fond = el("div", "fond");
      const contenu = el("div", "vue");
      const gauche = el("div", "gauche");
      this.pochette = el("div", "pochette");
      const noms = el("div", "noms");
      this.vueTitre = el("b"); this.vueArtiste = el("small");
      noms.append(this.vueTitre, this.vueArtiste);
      const temps = el("div", "temps");
      this.vueEcoule = el("span"); this.vueTotal = el("span");
      this.vueBarre = curseur(tr("Position dans le titre"), 5);
      this.vueBarre.addEventListener("annule", () => { this.glisse = false; });
      this.vueBarre.addEventListener("input", () => { this.glisse = true; this.vueEcoule.textContent = duree(this.vueBarre.value); });
      this.vueBarre.addEventListener("change", () => this.sauter(Number(this.vueBarre.value)));
      temps.append(this.vueEcoule, this.vueBarre, this.vueTotal);
      this.vuePause = this.bouton("rond grand pause", "mdi:play", tr("Lecture ou pause"), agir("media_play_pause"));
      const boutons = el("div", "boutons");
      boutons.append(this.boutonPasser("media_previous_track"), this.vuePause, this.boutonPasser("media_next_track"));
      const radio = this.bouton("rond radio-ici", "mdi:radio-tower", tr("Radio de l’artiste"), () => this.radioEnCours());
      boutons.append(radio);
      this.volume = el("div", "volume");
      this.son = curseur(tr("Volume"), 5);
      this.son.addEventListener("annule", () => { this.regle = false; });
      const regler = (niveau, sens) => {
        const tel = this.telephone();
        if (tel) { this.reglerTelephone(tel, sens ? tel.niveau + sens : Math.round(niveau / 100 * tel.max)); return; }
        this.son.value = Math.min(100, Math.max(0, niveau));
        this._hass.callService("media_player", "volume_set", { entity_id: this.lecteur, volume_level: this.son.value / 100 });
      };
      this.son.addEventListener("input", () => { this.regle = true; });
      this.son.addEventListener("change", () => { this.regle = false; regler(Number(this.son.value)); });
      this.volume.append(this.bouton("rond", "mdi:volume-minus", tr("Baisser le volume"), () => regler(Number(this.son.value) - 5, -1)),
        this.son, this.bouton("rond", "mdi:volume-plus", tr("Monter le volume"), () => regler(Number(this.son.value) + 5, 1)));
      gauche.append(this.pochette, noms, temps, boutons, this.volume);
      const droite = el("div", "droite");
      const onglets = el("div", "onglets");
      onglets.setAttribute("role", "tablist");
      this.paroles = el("div", "defile paroles");
      this.suivants = el("div", "defile suivants");
      const choisir = (panneau) => {
        for (const [o, p] of this.onglets) { o.setAttribute("aria-selected", p === panneau); p.hidden = p !== panneau; }
        this.ligneIci = undefined;
        this.defiler();
      };
      this.onglets = [[tr("Paroles"), this.paroles], [tr("À suivre"), this.suivants]].map(([nom, panneau]) => {
        const o = el("button", "", nom);
        o.type = "button";
        o.setAttribute("role", "tab");
        o.addEventListener("click", () => choisir(panneau));
        onglets.append(o);
        return [o, panneau];
      });
      droite.append(onglets, this.paroles, this.suivants);
      /* un doigt sur les paroles suspend le défilement quelques secondes */
      for (const geste of ["pointerdown", "wheel"]) this.paroles.addEventListener(geste, () => { this.main = Date.now(); }, { passive: true });
      contenu.append(gauche, droite);
      vue.append(this.fond, contenu, this.bouton("rond fermer", "mdi:close", tr("Fermer"), () => vue.close()));
      vue.addEventListener("close", () => { this.cleVue = undefined; });
      choisir(this.paroles);
      return vue;
    }
    ouvrir() {
      if (this.vue.open) return;
      this.cleVue = undefined;
      this.vue.showModal();
      this.etatLecteur();
    }
    /* recopie l'état du lecteur dans la vue agrandie ; paroles et file à chaque nouveau titre */
    majVue() {
      if (!this.vue.open) return;
      if (this.cours.hidden) { this.vue.close(); return; }
      const e = this._hass.states[this.lecteur];
      const a = e.attributes;
      for (const c of [this.vueBarre, this.son]) c.classList.toggle("joue", e.state === "playing");
      this.vueTitre.textContent = a.media_title;
      this.vueArtiste.textContent = [a.media_artist, a.media_album_name].filter(Boolean).join(" · ");
      this.vuePause.firstChild.setAttribute("icon", e.state === "playing" ? "mdi:pause" : "mdi:play");
      const image = a.entity_picture ? `url(${JSON.stringify(this._hass.hassUrl?.(a.entity_picture) ?? a.entity_picture)})` : "";
      if (image !== this.image) {
        this.image = image;
        this.pochette.style.backgroundImage = this.fond.style.backgroundImage = image;
        const note = document.createElement("ha-icon");
        note.setAttribute("icon", "mdi:music-note");
        this.pochette.replaceChildren(...(image ? [] : [note]));
      }
      const tel = this.telephone();
      this.volume.hidden = !tel && (!(a.supported_features & 4) || a.volume_level === undefined);
      if (!this.regle) {
        if (tel) this.son.value = Math.round(tel.niveau / tel.max * 100);
        else if (a.volume_level !== undefined) this.son.value = Math.round(a.volume_level * 100);
      }
      const cle = [this.lecteur, a.media_content_id, a.media_title].join("|");
      if (cle !== this.cleVue) {
        this.cleVue = cle;
        this.charger(cle, a.media_title);
      }
      this.defiler();
    }
    /* « Cet appareil » sur un téléphone Android : la page ne peut pas toucher au volume du système,
       l'application compagnon si (capteur « volume de la musique » activé). Rien de sûr : on ne devine pas */
    telephone() {
      const hass = this._hass, ua = navigator.userAgent;
      if (this.config.player || this.choisi !== ICI || this.natif || modele.length < 4 || !/Home Assistant\//.test(ua) || !/Android/.test(ua)) return;
      if (!this.moi || this.lecteur !== entiteDe(hass, this.moi.nom)) return;
      const trouves = Object.values(hass.entities ?? {})
        .filter((e) => e.platform === "mobile_app" && e.entity_id.endsWith("_volume_level_music") && simple(hass.devices?.[e.device_id]?.model) === modele);
      if (trouves.length !== 1) return; // deux appareils du même modèle : impossible de savoir lequel on tient
      const capteur = hass.states[trouves[0].entity_id];
      const service = `mobile_app_${String(hass.devices[trouves[0].device_id].name).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;
      const niveau = Number(capteur?.state), max = Number(capteur?.attributes.max);
      if (!(max > 0) || !Number.isFinite(niveau) || !hass.services?.notify?.[service]) return;
      /* juste après un réglage, on garde le cran choisi en attendant que le téléphone le confirme */
      const v = this.sonVoulu;
      const attend = v && v.avant === capteur.last_updated && Date.now() < v.fin;
      return { service, max, niveau: attend ? v.cran : niveau, date: capteur.last_updated };
    }
    reglerTelephone(tel, voulu) {
      const cran = Math.min(tel.max, Math.max(0, voulu));
      this.son.value = Math.round(cran / tel.max * 100);
      this.sonVoulu = { cran, avant: tel.date, fin: Date.now() + 5000 };
      this._hass.callService("notify", tel.service, { message: "command_volume_level", data: { media_stream: "music_stream", command: cran, ttl: 0, priority: "high" } });
      /* le lecteur reste à fond : c'est le volume du téléphone qui dose */
      if (this._hass.states[this.lecteur]?.attributes.volume_level < 1) this._hass.callService("media_player", "volume_set", { entity_id: this.lecteur, volume_level: 1 });
    }
    async charger(cle, titre, essai = 0) {
      const demander = (type) => this._hass.callWS({ type, entity_id: this.lecteur }).catch(() => null);
      const vide = (texte) => [el("div", "msg", texte)];
      this.lignes = [];
      this.paroles.classList.remove("fixes");
      this.paroles.replaceChildren(...vide(tr("Recherche…")));
      this.suivants.replaceChildren(...vide(tr("Recherche…")));
      demander("galets/musique/file").then((file) => {
        if (cle !== this.cleVue) return;
        const liste = file?.suivants?.map((m) => {
          const ligne = el("button", "r");
          ligne.type = "button";
          ligne.addEventListener("click", () => this.jouer(m.id, ligne));
          const image = el("div", "i");
          if (m.image) image.style.backgroundImage = `url(${JSON.stringify(m.image)})`;
          else { const i = document.createElement("ha-icon"); i.setAttribute("icon", "mdi:music-note"); image.append(i); }
          const texte = el("div");
          texte.append(el("b", "", m.titre), el("small", "", m.duree ? duree(m.duree) : ""));
          ligne.append(image, texte);
          return ligne;
        });
        this.suivants.replaceChildren(...(!liste ? vide(tr("File d’attente indisponible.")) : liste.length ? liste : vide(tr("Rien d’autre dans la file."))));
      });
      const paroles = await demander("galets/musique/paroles");
      if (cle !== this.cleVue) return;
      /* Music Assistant annonce parfois le titre suivant un peu après : on redemande */
      if (paroles?.titre && !titre.startsWith(paroles.titre) && essai < 2) {
        setTimeout(() => cle === this.cleVue && this.charger(cle, titre, essai + 1), 2000);
        return;
      }
      const synchro = lireLrc(paroles?.synchro);
      this.lignes = synchro.map((l) => ({ a: l.a, p: el("p", "", l.texte || "♪") }));
      this.ligneIci = undefined;
      this.paroles.scrollTop = 0;
      this.paroles.classList.toggle("fixes", !synchro.length);
      this.paroles.replaceChildren(...(synchro.length ? this.lignes.map((l) => l.p)
        : paroles?.texte ? paroles.texte.split(/\r?\n/).map((t) => el("p", "", t || " ")) : vide(paroles ? tr("Pas de paroles pour ce titre.") : tr("Paroles indisponibles."))));
      this.defiler();
    }
    async passer(service) {
      const tour = (this.tourPasse = (this.tourPasse ?? 0) + 1), avant = this.repere(this.lecteur);
      this.charge(this.shadowRoot.querySelectorAll(".media_previous_track,.media_next_track"), false);
      const boutons = this.shadowRoot.querySelectorAll(`.${service}`);
      this.charge(boutons, true);
      try {
        await this._hass.callService("media_player", service, { entity_id: avant.lecteur });
        await this.demarre(avant, 15000, () => tour === this.tourPasse);
      } catch (erreur) {
        console.warn("Galets musique", erreur);
      }
      if (tour === this.tourPasse) this.charge(boutons, false);
    }
    /* ce que joue un lecteur avant une commande, pour reconnaître le moment où la suite démarre */
    repere(lecteur) {
      const e = this._hass.states[lecteur], a = e?.attributes ?? {}, joue = e?.state === "playing";
      const ecoule = joue && a.media_position_updated_at ? (Date.now() - new Date(a.media_position_updated_at).getTime()) / 1000 : 0;
      return { lecteur, joue, etat: e?.state, titre: a.media_content_id ?? a.media_title, position: (a.media_position ?? 0) + ecoule };
    }
    /* Home Assistant répond avant que la musique parte : on attend un autre titre, ou le même repris au début, et le son sur cet appareil */
    async demarre(avant, limite, encore = () => true) {
      for (const fin = Date.now() + limite; Date.now() < fin && encore(); await new Promise((suite) => setTimeout(suite, 250))) {
        const m = this.repere(avant.lecteur), autre = m.titre !== avant.titre;
        if (autre && m.etat === "paused") return;
        if (m.joue && (autre || !avant.joue || m.position < avant.position - 2) && !(avant.lecteur === this.lecteur && this.muet())) return;
      }
    }
    /* cet appareil devrait jouer, mais n'a pas encore reçu de son */
    muet() {
      if (!this.moi || this.lecteur !== entiteDe(this._hass, this.moi.nom)) return false;
      return (this.moi.lecteur.scheduler?.measureBufferedPlaybackRunwaySec?.() ?? 1) <= 0;
    }
    /* entre deux titres, sans appui : le bouton lecture montre que ça charge */
    majCharge() {
      const etat = this._hass.states[this.lecteur]?.state;
      if (etat === "buffering" || (etat === "playing" && this.muet())) this.videDepuis ??= Date.now();
      else this.videDepuis = undefined;
      const vide = this.videDepuis ? Date.now() - this.videDepuis : 0;
      this.charge([this.pause, this.vuePause].filter(Boolean), vide > 600 && vide < 30000 && !this.shadowRoot.querySelector(".charge:not(.pause)"));
    }
    /* toucher un titre de la file le lance tout de suite */
    async jouer(item, ligne) {
      ligne.dataset.etat = "envoi";
      try {
        await this._hass.callWS({ type: "galets/musique/jouer", entity_id: this.lecteur, item });
      } catch {
        delete ligne.dataset.etat;
        ligne.querySelector("small").textContent = tr("Impossible de lancer ce titre.");
      }
    }
    /* la ligne chantée s'allume et reste au milieu */
    defiler() {
      if (!this.vue?.open || !this.lignes?.length || this.paroles.hidden) return;
      const position = this.position() + 0.3;
      let ici = -1;
      while (ici + 1 < this.lignes.length && this.lignes[ici + 1].a <= position) ici++;
      if (ici === this.ligneIci) return;
      this.ligneIci = ici;
      this.lignes.forEach((l, i) => l.p.classList.toggle("ici", i === ici));
      if (Date.now() - (this.main ?? 0) < 5000) return;
      const p = this.lignes[Math.max(ici, 0)].p;
      this.paroles.scrollTo({ top: p.offsetTop - (this.paroles.clientHeight - p.offsetHeight) / 2, behavior: "smooth" });
    }
    sauter(position) {
      this.glisse = false;
      this.saut = { position, a: Date.now(), avant: this._hass.states[this.lecteur]?.attributes.media_position_updated_at };
      this._hass.callService("media_player", "media_seek", { entity_id: this.lecteur, seek_position: position });
      this.avancer();
    }
    preparerIci() {
      preparer(this._hass).then((moi) => {
        if (this.nomNavigateur) return;
        this.moi = moi;
        this.nomNavigateur = moi.nom;
        this.hass = this._hass;
      }).catch(() => {});
    }
    debloquer() {
      if (!this.config.player && this.choisi !== undefined && (this.voulu ?? ICI) === ICI && !this.natif) this.moi?.lecteur.unlock().catch(() => {});
    }
    /* rend le lecteur à utiliser ; pour le navigateur, le connecte et attend qu'il apparaisse */
    async cible() {
      if (this.config.player || this.choisi !== ICI || this.natif) return this.lecteur;
      const moi = this.moi && !this.moi.perdu ? this.moi : (this.moi = await preparer(this._hass));
      if (Date.now() - moi.ne > 80000000 && !moi.lecteur.isConnected) { window.galetsIci = this.moi = this.nomNavigateur = undefined; throw new Error("adresse périmée"); }
      if (!moi.lecteur.isConnected) await moi.lecteur.connect();
      for (let essai = 0; essai < 40; essai++) {
        const id = entiteDe(this._hass, moi.nom);
        if (id) {
          this.lecteur = id;
          this.etatLecteur();
          return id;
        }
        await new Promise((fin) => setTimeout(fin, 500));
      }
      throw new Error("navigateur absent de Music Assistant");
    }
    async suivre(ancien) {
      if (!["playing", "paused", "buffering"].includes(this._hass.states[ancien]?.state)) return;
      try {
        await this.deplacer(ancien, await this.cible());
      } catch {
        this.dire(tr("La musique n’a pas pu changer de lecteur. Réessaie."));
      }
    }
    /* la musique en cours suit le lecteur choisi */
    async deplacer(source, cible) {
      const etat = this._hass.states[source]?.state;
      if (source === cible || !["playing", "paused", "buffering"].includes(etat)) return;
      try {
        await this._hass.callService("music_assistant", "transfer_queue", { source_player: source, auto_play: etat !== "paused" }, { entity_id: cible });
      } catch {
        this.dire(tr("La musique n’a pas pu changer de lecteur. Réessaie."));
      }
    }
    etatLecteur() {
      const e = this._hass.states[this.lecteur];
      const a = e?.attributes ?? {};
      this.cours.hidden = !a.media_title || !["playing", "paused", "buffering"].includes(e.state);
      this.titre.textContent = a.media_title ?? "";
      this.artiste.textContent = a.media_artist ?? "";
      const vignette = a.entity_picture ? `url(${JSON.stringify(this._hass.hassUrl?.(a.entity_picture) ?? a.entity_picture)})` : "";
      this.mini.hidden = !vignette;
      if (vignette !== this.vignette) this.mini.style.backgroundImage = this.vignette = vignette;
      /* pendant la lecture, le choix du lecteur rejoint le bandeau : on voit où ça joue */
      if (this.cours.hidden) { if (this.etiquette.parentNode === this.cours) this.cours.before(this.etiquette); }
      else if (this.etiquette.parentNode !== this.cours) this.cours.prepend(this.etiquette);
      this.barre.classList.toggle("joue", e?.state === "playing");
      this.avancer();
      if (!this.cours.hidden && e.state !== "paused") this.horloge ??= setInterval(() => this.avancer(), 500);
      else this.arreterHorloge();
    }
    arreterHorloge() { clearInterval(this.horloge); this.horloge = undefined; }
    position() {
      const e = this._hass.states[this.lecteur];
      const a = e?.attributes ?? {};
      const joue = e.state === "playing";
      const depuis = (t) => Math.max(0, (Date.now() - t) / 1000);
      let position = (a.media_position ?? 0) + (joue && a.media_position_updated_at ? depuis(new Date(a.media_position_updated_at).getTime()) : 0);
      /* juste après un saut, on garde l'endroit choisi en attendant que le lecteur le confirme */
      if (this.saut && this.saut.avant === a.media_position_updated_at && depuis(this.saut.a) < 5) position = this.saut.position + (joue ? depuis(this.saut.a) : 0);
      else this.saut = undefined;
      /* sur cet appareil, un nouveau titre attend à zéro que le son arrive */
      if (this.moi && this.lecteur === entiteDe(this._hass, this.moi.nom)) {
        if ((this.moi.lecteur.scheduler?.measureBufferedPlaybackRunwaySec?.() ?? 1) > 0) this.moi.entendu = a.media_title;
        if (joue && this.moi.entendu !== a.media_title) position = 0;
      }
      return Math.min(position, a.media_duration || position);
    }
    avancer() {
      this.majCharge();
      const a = this._hass.states[this.lecteur]?.attributes ?? {};
      this.temps.hidden = !(a.media_duration > 0);
      if (this.vue) this.vueBarre.parentNode.hidden = this.temps.hidden;
      this.majVue();
      if (this.temps.hidden || this.glisse) return;
      const position = this.position();
      for (const [barre, ecoule, total] of [[this.barre, this.ecoule, this.total], [this.vueBarre, this.vueEcoule, this.vueTotal]]) {
        barre.max = Math.round(a.media_duration);
        barre.value = Math.round(position);
        barre.disabled = !(a.supported_features & 2);
        ecoule.textContent = duree(position);
        total.textContent = duree(a.media_duration);
      }
    }
    dire(texte) { this.message.textContent = texte; this.message.hidden = !texte; }
    async chercher(force) {
      clearTimeout(this.attente);
      const nom = this.champ.value.trim();
      if (!force && nom === this.dernier) return;
      this.dernier = nom;
      this.listesOuvertes = false;
      const tour = (this.tour = (this.tour ?? 0) + 1);
      if (nom.length < 2) { this.resultats.replaceChildren(); this.dire(INVITE); return; }
      const adresse = lireAdresse(nom);
      if (adresse) {
        /* pas de recherche : l'adresse se lit telle quelle, même si la liste n'apparaît nulle part */
        this.resultats.replaceChildren();
        this.dire(tr("Recherche…"));
        const source = await this.sourceYoutube().catch(() => null);
        if (tour !== this.tour) return;
        if (!source) { this.dernier = undefined; this.dire(tr("YouTube Music n’est pas disponible dans Music Assistant.")); return; }
        const ligne = this.ligne({ ...adresse, uri: adresseInterne(source, adresse), name: adresse.media_type === "playlist" ? tr("Lire la liste collée") : tr("Lire le titre collé") });
        ligne.querySelector("small").textContent = "YouTube Music";
        this.resultats.replaceChildren(ligne, this.epinglage(adresse));
        this.dire("");
        return;
      }
      this.dire(tr("Recherche…"));
      try {
        const musique = await this.musique();
        const [response, miennes] = await Promise.all([
          musique("search", { name: nom, limit: 6 }),
          musique("get_library", { media_type: "playlist", search: nom, limit: 12 }).then((r) => r?.items ?? [], () => []),
        ]);
        if (tour !== this.tour) return; // une recherche plus récente est partie
        /* les listes de ta bibliothèque sont à part ; les autres viennent des services de musique */
        const noms = new Set(miennes.map((m) => m.name));
        this.montrer({ ...response, miennes, playlists: response?.playlists?.filter((m) => !m.uri?.startsWith("library://") && !noms.has(m.name)) });
      } catch (erreur) {
        if (tour !== this.tour) return;
        this.dernier = undefined;
        this.resultats.replaceChildren();
        this.dire(this.tous.length ? tr("La recherche n’a pas abouti. Réessaie.") : tr("Aucun lecteur Music Assistant disponible."));
      }
    }
    /* un service Music Assistant du lecteur choisi, avec sa réponse */
    async musique() {
      const fiche = await this._hass.callWS({ type: "config/entity_registry/get", entity_id: this.lecteur || this.tous[0] });
      return async (service, donnees) => (await this._hass.callWS({ type: "call_service", domain: "music_assistant", service,
        service_data: { config_entry_id: fiche.config_entry_id, ...donnees }, return_response: true })).response;
    }
    /* le nom du module YouTube Music de ce Music Assistant, lu sur un résultat de recherche */
    async sourceYoutube() {
      if (this.youtube) return this.youtube;
      const reponse = await (await this.musique())("search", { name: "music", media_type: ["track"], limit: 5 });
      return (this.youtube = reponse?.tracks?.map((m) => m.uri?.split("://")[0]).find((s) => s?.startsWith("ytmusic")));
    }
    /* toutes mes listes sans rien écrire ; un second toucher les range */
    async mesListes() {
      clearTimeout(this.attente);
      this.arreter();
      this.champ.value = "";
      this.dernier = "";
      const tour = (this.tour = (this.tour ?? 0) + 1);
      this.resultats.replaceChildren();
      this.listesOuvertes = !this.listesOuvertes;
      if (!this.listesOuvertes) { this.dire(INVITE); return; }
      this.dire(tr("Recherche…"));
      try {
        const reponse = await (await this.musique())("get_library", { media_type: "playlist", limit: 100, order_by: "name" });
        if (tour !== this.tour) return;
        this.montrer({ miennes: reponse?.items });
        this.montrerEpingles(tour);
        this.montrerMixes(tour);
      } catch {
        if (tour !== this.tour) return;
        this.listesOuvertes = false;
        this.dire(tr("La recherche n’a pas abouti. Réessaie."));
      }
    }
    /* un lien collé se garde sous un nom : l'adresse reste, le mix continue de changer chez YouTube */
    epinglage(adresse) {
      const zone = el("div", "epingler"), nom = el("input"), ok = el("button", "", tr("Épingler"));
      nom.maxLength = 80;
      nom.placeholder = tr("Nom à donner, ex. Mix découvertes");
      nom.setAttribute("aria-label", tr("Nom de l’épingle"));
      ok.type = "button";
      const garder = async () => {
        const name = nom.value.trim();
        if (!name) { nom.focus(); return; }
        ok.disabled = true;
        try {
          await this._hass.callWS({ type: "galets/musique/epingler", name, media_type: adresse.media_type, item: adresse.id });
          zone.replaceChildren(el("small", "", tr("Épinglé : retrouve-le dans « Mes listes ».")));
        } catch {
          ok.disabled = false;
          this.dire(tr("L’épingle n’a pas été enregistrée. Réessaie."));
        }
      };
      ok.addEventListener("click", garder);
      nom.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); garder(); } });
      zone.append(nom, ok);
      return zone;
    }
    /* les liens épinglés passent devant mes listes */
    async montrerEpingles(tour) {
      const reponse = await this._hass.callWS({ type: "galets/musique/epingles" }).catch(() => null);
      if (tour !== this.tour || !reponse?.epingles?.length) return;
      const source = await this.sourceYoutube().catch(() => null);
      if (tour !== this.tour || !source) return;
      const bloc = el("section", "epingles"), grille = el("div", "grille");
      grille.append(...reponse.epingles.map(({ name, media_type, item }) => {
        const case_ = el("div", "epingle");
        const retirer = this.bouton("retirer", "mdi:close", `${tr("Retirer l’épingle")} ${name}`, async () => {
          /* deux touchers : on ne perd pas une épingle par mégarde */
          if (!retirer.classList.contains("sur")) {
            retirer.classList.add("sur");
            setTimeout(() => retirer.classList.remove("sur"), 3000);
            return;
          }
          try {
            await this._hass.callWS({ type: "galets/musique/desepingler", media_type, item });
            case_.remove();
            if (!grille.childElementCount) bloc.remove();
          } catch {
            this.dire(tr("L’épingle n’a pas été retirée. Réessaie."));
          }
        });
        case_.append(this.ligne({ name, media_type, uri: adresseInterne(source, { media_type, id: item }) }), retirer);
        return case_;
      }));
      bloc.append(el("h3", "", tr("Épinglés")), grille);
      this.resultats.prepend(bloc);
      this.dire("");
    }
    /* les rangées « Mixés pour vous » de YouTube Music, quand le compte y est connecté ; elles arrivent après mes listes */
    async montrerMixes(tour) {
      const reponse = await this._hass.callWS({ type: "galets/musique/mixes", entity_id: this.lecteur || this.tous[0] }).catch(() => null);
      if (tour !== this.tour || !reponse?.rangees?.length) return;
      this.resultats.append(...reponse.rangees.map(({ nom, titres }) => {
        const bloc = el("section", "mixes"), grille = el("div", "grille");
        grille.append(...titres.map((m) => this.ligne(m)));
        bloc.append(el("h3", "", nom), grille);
        return bloc;
      }));
      this.dire("");
    }
    disconnectedCallback() { this.vue?.close(); this.arreter(); this.arreterHorloge(); }
    /* dictée : le son du micro part vers la reconnaissance vocale de Home Assistant (pipeline préféré) */
    async ecouter() {
      if (this.ecoute) { this.finDeParole(); return; } // deuxième toucher : « j'ai fini »
      const e = (this.ecoute = { paquets: [] });
      clearTimeout(this.attente);
      this.champ.value = "";
      this.champ.placeholder = tr("Je t’écoute…");
      this.micro.classList.add("actif");
      this.dire("");
      try {
        e.flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
        if (this.ecoute !== e) { e.flux.getTracks().forEach((p) => p.stop()); return; }
        e.audio = new AudioContext({ sampleRate: 16000 });
        const code = URL.createObjectURL(new Blob([CAPTEUR], { type: "text/javascript" }));
        await e.audio.audioWorklet.addModule(code).finally(() => URL.revokeObjectURL(code));
        const noeud = new AudioWorkletNode(e.audio, "galets-micro");
        noeud.port.onmessage = ({ data }) => { e.paquets.push(data); this.envoyer(e); };
        e.audio.createMediaStreamSource(e.flux).connect(noeud);
        noeud.connect(e.audio.destination);
        if (this.ecoute !== e) return;
        e.stop = await this._hass.connection.subscribeMessage((m) => this.evenement(e, m),
          { type: "assist_pipeline/run", start_stage: "stt", end_stage: "stt", input: { sample_rate: e.audio.sampleRate } }, { resubscribe: false });
        if (this.ecoute !== e) { e.stop(); return; }
        e.limite = setTimeout(() => this.finDeParole(), 10000);
      } catch {
        if (this.ecoute !== e) return;
        this.arreter();
        this.dire(tr("Micro indisponible : autorise-le pour cette page, ou écris dans le champ."));
      }
    }
    envoyer(e) {
      if (e.canal === undefined) return; // en attente du serveur : les paquets sont gardés
      for (const son of e.paquets.splice(0)) {
        const trame = new Uint8Array(1 + son.byteLength);
        trame[0] = e.canal;
        trame.set(new Uint8Array(son.buffer), 1);
        this._hass.connection.socket.send(trame);
      }
    }
    couperMicro(e) {
      e.flux?.getTracks().forEach((p) => p.stop());
      e.audio?.close();
      e.flux = e.audio = null;
    }
    finDeParole() {
      const e = this.ecoute;
      if (!e) return;
      if (e.canal === undefined) { this.arreter(); this.dire(INVITE); return; }
      clearTimeout(e.limite);
      this.envoyer(e);
      this._hass.connection.socket.send(new Uint8Array([e.canal]));
      this.couperMicro(e);
      e.canal = undefined;
      e.paquets = [];
      this.champ.placeholder = tr("Je cherche ce que tu as dit…");
      e.limite = setTimeout(() => { this.arreter(); this.dire(tr("Je n’ai rien entendu. Réessaie.")); }, 20000);
    }
    evenement(e, { type, data }) {
      if (this.ecoute !== e) return;
      if (type === "run-start") { e.canal = data.runner_data.stt_binary_handler_id; this.envoyer(e); }
      else if (type === "stt-vad-end") this.finDeParole();
      else if (type === "stt-end") {
        const texte = (data.stt_output?.text ?? "").trim().replace(/[.!?…]+$/, "").replace(/^(joue|mets|lance)(-moi)?\s+/i, "");
        this.arreter();
        this.champ.value = texte;
        if (texte) this.chercher(true); else this.dire(tr("Je n’ai rien entendu. Réessaie."));
      } else if (type === "error") { this.arreter(); this.dire(tr("Je n’ai rien entendu. Réessaie.")); }
    }
    arreter() {
      const e = this.ecoute;
      if (!e) return;
      this.ecoute = null;
      clearTimeout(e.limite);
      this.couperMicro(e);
      e.stop?.()?.catch?.(() => {});
      this.champ.placeholder = tr("Artiste, titre, album…");
      this.micro.classList.remove("actif");
    }
    montrer(reponse) {
      const blocs = GROUPES.filter(([cle]) => reponse?.[cle]?.length).map(([cle, nom]) => {
        const bloc = el("section", cle);
        const grille = el("div", "grille");
        grille.append(...reponse[cle].map((m) => (cle === "artists" ? this.avecRadio(m) : this.ligne(m))));
        bloc.append(el("h3", "", nom), grille);
        return bloc;
      });
      this.resultats.replaceChildren(...blocs);
      this.dire(blocs.length ? "" : tr("Rien trouvé."));
    }
    /* un artiste : le toucher comme avant, ou lancer sa radio */
    avecRadio(m) {
      const case_ = el("div", "epingle"), ligne = this.ligne(m);
      const radio = this.bouton("retirer radio", "mdi:radio-tower", `${tr("Radio de")} ${m.name}`, () => this.lancer(m, ligne, ligne.querySelector("small"), radio));
      case_.append(ligne, radio);
      return case_;
    }
    /* la radio de l'artiste qu'on écoute : Music Assistant enchaîne avec des titres proches */
    async radioEnCours() {
      if (this.radioPart) return;
      this.radioPart = true;
      this.debloquer();
      const boutons = this.shadowRoot.querySelectorAll(".radio-ici");
      this.charge(boutons, true);
      try {
        const avant = this.repere(this.lecteur);
        const { artiste } = await this._hass.callWS({ type: "galets/musique/artiste", entity_id: avant.lecteur });
        if (!artiste) { this.dire(tr("Pas d’artiste connu pour ce titre.")); this.vue.close(); return; }
        await this._hass.callService("music_assistant", "play_media", { media_id: artiste.uri, media_type: "artist", enqueue: "replace", radio_mode: true }, { entity_id: avant.lecteur });
        await this.demarre(avant, 40000);
        this.dire(`${tr("Radio de")} ${artiste.name}`);
      } catch (erreur) {
        console.warn("Galets musique", erreur);
        this.dire(tr("La radio n’a pas démarré. Réessaie."));
        this.vue.close(); // le message est sur la carte, derrière
      } finally {
        this.radioPart = false;
        this.charge(boutons, false);
      }
    }
    ligne(m) {
      const b = el("button", "r");
      b.type = "button";
      const image = el("div", "i");
      if (/^(https?:|\/)/.test(m.image ?? "")) image.style.backgroundImage = `url(${JSON.stringify(m.image)})`;
      else { const i = document.createElement("ha-icon"); i.setAttribute("icon", "mdi:music-note"); image.append(i); }
      const texte = el("div");
      const sous = el("small", "", [m.artists?.map((a) => a.name).join(", "), m.album?.name].filter(Boolean).join(" · "));
      texte.append(el("b", "", m.version ? `${m.name} (${m.version})` : m.name), sous);
      b.append(image, texte);
      b.addEventListener("click", () => this.lancer(m, b, sous));
      return b;
    }
    async lancer(m, ligne, sous, radio) {
      if (ligne.dataset.etat) return;
      this.debloquer(); // avant toute attente : le navigateur n'autorise le son que pendant le toucher
      const avant = sous.textContent;
      ligne.dataset.etat = "envoi";
      sous.textContent = tr("Lancement…"); // YouTube peut mettre une vingtaine de secondes
      if (radio) this.charge([radio], true);
      try {
        const lecteur = await this.cible(), repere = this.repere(lecteur);
        await this._hass.callService("music_assistant", "play_media", { media_id: m.uri, media_type: m.media_type, enqueue: "replace", ...(radio && { radio_mode: true }) }, { entity_id: lecteur });
        await this.demarre(repere, 40000);
      } catch (erreur) {
        console.warn("Galets musique", erreur);
        this.dire(`${tr("La lecture n’a pas démarré. Réessaie.")} (${erreur?.message ?? erreur?.code ?? erreur})`);
      }
      sous.textContent = avant;
      if (radio) this.charge([radio], false);
      delete ligne.dataset.etat;
    }
  }

  if (!customElements.get("galets-musique")) {
    customElements.define("galets-musique", GaletsMusique);
    (window.customCards ||= []).push({ type: "galets-musique", name: tr("Galets · Musique"), description: tr("Chercher une musique et la lancer sur un lecteur Music Assistant") });
  }
})();
