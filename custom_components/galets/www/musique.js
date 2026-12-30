/** Carte « Galets » : chercher une musique (à la voix ou au clavier) et la lancer sur un lecteur Music Assistant. */
import { tr } from "./langue.js";
(() => {
  const SURFACES = (window.galetsSurfaces ??= new Set());
  const ICI = "ici"; // choix « Cet appareil »
  const GROUPES = [["tracks", tr("Titres")], ["artists", tr("Artistes")], ["albums", tr("Albums")], ["playlists", tr("Listes de lecture")], ["radio", tr("Radios")]];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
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
    .temps input{flex:1;min-width:0;height:28px;margin:0;padding:0;border:0;background:transparent;border-radius:0;accent-color:var(--primary-color,#f472b6);cursor:pointer}
    .temps input:disabled{cursor:default}
    b,small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    b{font-size:14px}small{font-size:12px;opacity:.8}
    h3{margin:4px 4px 8px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;opacity:.8}
    .grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
    .r{display:flex;align-items:center;gap:10px;min-width:0;padding:6px 10px 6px 6px;border-radius:18px;background:rgba(0,0,0,.3)}
    .r>div:last-child{flex:1;min-width:0}
    .r:active{transform:scale(.98)}
    .r[data-etat]{box-shadow:inset 0 0 0 2px var(--primary-color,#f472b6)}
    .i{flex:none;width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,.1) center/cover;display:grid;place-items:center}
    .artists .i{border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
    .msg{font-size:14px;opacity:.85;padding:4px 6px}
    [hidden]{display:none!important}`;

  /* envoie le micro par paquets ; chargé dans le fil audio du navigateur */
  const CAPTEUR = `registerProcessor("galets-micro",class extends AudioWorkletProcessor{constructor(){super();this.t=[];this.n=0}
    process(e){const c=e[0][0];if(c){this.t.push(c.slice());this.n+=c.length;if(this.n>=1600){const s=new Int16Array(this.n);let i=0;
    for(const b of this.t)for(const v of b)s[i++]=Math.max(-1,Math.min(1,v))*32767;this.port.postMessage(s,[s.buffer]);this.t=[];this.n=0}}return true}})`;
  const duree = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const INVITE = tr("Touche le champ et dis ce que tu veux écouter.");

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
    construire() {
      const root = this.attachShadow({ mode: "open" });
      const carte = el("ha-card");
      const form = el("form");
      this.champ = el("input");
      Object.assign(this.champ, { type: "search", readOnly: true, placeholder: tr("Artiste, titre, album…"), enterKeyHint: "search", autocomplete: "off" });
      this.champ.setAttribute("aria-label", tr("Chercher une musique"));
      /* la recherche part toute seule quand on arrête d'écrire ou de dicter */
      this.champ.addEventListener("input", () => { clearTimeout(this.attente); this.attente = setTimeout(() => this.chercher(), 900); });
      /* toucher le champ : on écoute ; le clavier ne s'ouvre que par son bouton */
      this.champ.addEventListener("click", () => { if (this.champ.readOnly) this.ecouter(); });
      this.champ.addEventListener("blur", () => { this.champ.readOnly = true; });
      form.addEventListener("submit", (e) => { e.preventDefault(); this.champ.blur(); this.chercher(true); });
      const effacer = this.bouton("rond", "mdi:close", tr("Effacer"), () => { this.arreter(); this.champ.value = ""; this.chercher(); });
      const clavier = this.bouton("rond", "mdi:keyboard", tr("Écrire au clavier"), () => { this.arreter(); this.champ.readOnly = false; this.champ.focus(); });
      this.micro = this.bouton("rond micro", "mdi:microphone", tr("Dicter"), () => this.ecouter());
      form.append(this.champ, effacer, clavier, this.micro);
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
      this.pause = this.bouton("rond", "mdi:play-pause", tr("Lecture ou pause"), agir("media_play_pause"));
      const boutons = el("div", "boutons");
      boutons.append(this.bouton("rond", "mdi:skip-previous", tr("Précédent"), agir("media_previous_track")), this.pause,
        this.bouton("rond", "mdi:skip-next", tr("Suivant"), agir("media_next_track")));
      /* barre de progression : toucher ou glisser pour sauter dans le titre */
      this.temps = el("div", "temps");
      this.ecoule = el("span"); this.total = el("span");
      this.barre = el("input");
      Object.assign(this.barre, { type: "range", min: 0, step: 1 });
      this.barre.setAttribute("aria-label", tr("Position dans le titre"));
      this.barre.addEventListener("input", () => { this.glisse = true; this.ecoule.textContent = duree(this.barre.value); });
      this.barre.addEventListener("change", () => {
        this.glisse = false;
        const position = Number(this.barre.value);
        this.saut = { position, a: Date.now(), avant: this._hass.states[this.lecteur]?.attributes.media_position_updated_at };
        this._hass.callService("media_player", "media_seek", { entity_id: this.lecteur, seek_position: position });
        this.avancer();
      });
      this.temps.append(this.ecoule, this.barre, this.total);
      this.cours.append(texte, boutons, this.temps);
      this.resultats = el("div");
      this.message = el("div", "msg", INVITE);
      carte.append(form, this.etiquette, this.cours, this.message, this.resultats);
      root.append(el("style", "", CSS), carte);
      SURFACES.add(this);
      modelePrecis?.then(() => this._hass && (this.hass = this._hass));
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
      /* pendant la lecture, le choix du lecteur rejoint le bandeau : on voit où ça joue */
      if (this.cours.hidden) { if (this.etiquette.parentNode === this.cours) this.cours.before(this.etiquette); }
      else if (this.etiquette.parentNode !== this.cours) this.cours.prepend(this.etiquette);
      this.avancer();
      if (!this.cours.hidden && e.state === "playing") this.horloge ??= setInterval(() => this.avancer(), 500);
      else this.arreterHorloge();
    }
    arreterHorloge() { clearInterval(this.horloge); this.horloge = undefined; }
    avancer() {
      const e = this._hass.states[this.lecteur];
      const a = e?.attributes ?? {};
      this.temps.hidden = !(a.media_duration > 0);
      if (this.temps.hidden || this.glisse) return;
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
      position = Math.min(position, a.media_duration);
      this.barre.max = Math.round(a.media_duration);
      this.barre.value = Math.round(position);
      this.barre.disabled = !(a.supported_features & 2);
      this.ecoule.textContent = duree(position);
      this.total.textContent = duree(a.media_duration);
    }
    dire(texte) { this.message.textContent = texte; this.message.hidden = !texte; }
    async chercher(force) {
      clearTimeout(this.attente);
      const nom = this.champ.value.trim();
      if (!force && nom === this.dernier) return;
      this.dernier = nom;
      const tour = (this.tour = (this.tour ?? 0) + 1);
      if (nom.length < 2) { this.resultats.replaceChildren(); this.dire(INVITE); return; }
      this.dire(tr("Recherche…"));
      try {
        const fiche = await this._hass.callWS({ type: "config/entity_registry/get", entity_id: this.lecteur || this.tous[0] });
        const { response } = await this._hass.callWS({ type: "call_service", domain: "music_assistant", service: "search",
          service_data: { config_entry_id: fiche.config_entry_id, name: nom, limit: 6 }, return_response: true });
        if (tour !== this.tour) return; // une recherche plus récente est partie
        this.montrer(response);
      } catch (erreur) {
        if (tour !== this.tour) return;
        this.dernier = undefined;
        this.resultats.replaceChildren();
        this.dire(this.tous.length ? tr("La recherche n’a pas abouti. Réessaie.") : tr("Aucun lecteur Music Assistant disponible."));
      }
    }
    disconnectedCallback() { this.arreter(); this.arreterHorloge(); }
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
        this.dire(tr("Micro indisponible : autorise-le pour cette page, ou écris au clavier."));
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
        grille.append(...reponse[cle].map((m) => this.ligne(m)));
        bloc.append(el("h3", "", nom), grille);
        return bloc;
      });
      this.resultats.replaceChildren(...blocs);
      this.dire(blocs.length ? "" : tr("Rien trouvé."));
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
    async lancer(m, ligne, sous) {
      if (ligne.dataset.etat) return;
      this.debloquer(); // avant toute attente : le navigateur n'autorise le son que pendant le toucher
      const avant = sous.textContent;
      ligne.dataset.etat = "envoi";
      sous.textContent = tr("Lancement…"); // YouTube peut mettre une dizaine de secondes
      try {
        const lecteur = await this.cible();
        await this._hass.callService("music_assistant", "play_media", { media_id: m.uri, media_type: m.media_type, enqueue: "replace" }, { entity_id: lecteur });
      } catch (erreur) {
        console.warn("Galets musique", erreur);
        this.dire(`${tr("La lecture n’a pas démarré. Réessaie.")} (${erreur?.message ?? erreur?.code ?? erreur})`);
      }
      sous.textContent = avant;
      delete ligne.dataset.etat;
    }
  }

  if (!customElements.get("galets-musique")) {
    customElements.define("galets-musique", GaletsMusique);
    (window.customCards ||= []).push({ type: "galets-musique", name: tr("Galets · Musique"), description: tr("Chercher une musique et la lancer sur un lecteur Music Assistant") });
  }
})();
