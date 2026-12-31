/* Galets : grande fenêtre quand on sonne (image en direct, haut-parleur, micro). Carte invisible à poser sur une page. */
import { tr, FR, LANGUE } from "./langue.js";
import { vide } from "./vide.js";
(() => {
  const CSS = `
    :host{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:rgba(10,6,12,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:var(--paper-font-body1_-_font-family,system-ui);color:var(--primary-text-color,#fff)}
    .f{box-sizing:border-box;width:min(94vw,760px);max-height:96vh;overflow:auto;padding:16px;background:var(--card-background-color,#241522);border:3px solid #ffc45c;border-radius:34px 18px;display:grid;gap:12px;animation:in .35s cubic-bezier(.3,1.5,.6,1),lueur 1.4s ease-in-out infinite alternate}
    h2{margin:0;text-align:center;font-size:clamp(22px,4vw,32px)}
    h2 i{display:inline-block;font-style:normal;animation:cloche .7s ease-in-out 6}
    .v{height:min(56vh,620px);border-radius:22px;overflow:hidden;background:#000;display:grid;align-items:center}
    .v>*{display:block;width:100%;height:100%}
    .b{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
    button{font:inherit;font-weight:700;font-size:17px;border:0;min-height:56px;padding:0 22px;border-radius:24px 12px;cursor:pointer;color:inherit;background:rgba(127,127,127,.22);display:flex;align-items:center;gap:8px}
    button.fort{background:#2e9e62;color:#fff}
    button.actif{background:var(--primary-color,#f472b6);color:#fff}
    button.stop{background:#d64545;color:#fff}
    p{margin:0;text-align:center;font-size:14px;opacity:.85}
    p:empty,[hidden]{display:none!important}
    @media (max-width:600px){.v{height:46vh}button{min-height:48px;font-size:15px}}
    @keyframes in{from{transform:scale(.7);opacity:0}}
    @keyframes lueur{to{box-shadow:0 0 34px 6px rgba(255,196,92,.55)}}
    @keyframes cloche{25%{transform:rotate(22deg)}75%{transform:rotate(-22deg)}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

  let audio, ouverte;
  const contexte = () => (audio ??= new (window.AudioContext || window.webkitAudioContext)());
  /* les navigateurs n'autorisent le son qu'après un premier toucher sur la page */
  window.addEventListener("pointerdown", () => contexte().resume(), { once: true, capture: true });

  /* Carillon « ding, dong ». Un haut-parleur de tablette rend mal les sons graves : des harmoniques l'aident à porter,
     et le compresseur monte le niveau sans saturer. */
  const HARMONIQUES = [[1, 1], [2, .7], [3, .45], [4.2, .3], [5.4, .15]];
  const sortie = (volume) => {
    const c = audio.createDynamicsCompressor(), g = audio.createGain(), adoucir = audio.createWaveShaper();
    c.threshold.value = -24; c.ratio.value = 12; c.attack.value = .002; c.release.value = .15;
    /* les crêtes sont arrondies : plus fort, sans jamais saturer le haut-parleur */
    adoucir.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3));
    g.gain.value = volume;
    c.connect(adoucir).connect(g).connect(audio.destination);
    return c;
  };
  const note = (f, t, vers, sources) => HARMONIQUES.forEach(([rang, force]) => {
    const o = audio.createOscillator(), g = audio.createGain(), duree = 1.5 / Math.sqrt(rang);
    o.frequency.value = f * rang;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.8 * force, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + duree);
    o.connect(g).connect(vers);
    o.start(t); o.stop(t + duree + .05);
    sources.push(o);
  });
  const carillon = (t, vers, sources) => { note(784, t, vers, sources); note(622, t + .5, vers, sources); };

  /* La voix. Avec un moteur vocal de Home Assistant, dans la langue du texte ; sinon celle de l'appareil, si elle est locale.
     L'application Android n'a pas de voix à elle : il lui faut un moteur. */
  const choisirLangue = (connues, voulue) => connues?.find((l) => l.toLowerCase() === voulue.toLowerCase())
    ?? connues?.find((l) => l.slice(0, 2).toLowerCase() === voulue.slice(0, 2).toLowerCase());
  const lireVoix = async (hass, moteur, texte, langue) => {
    const { provider } = await hass.callWS({ type: "tts/engine/get", engine_id: moteur });
    const parlee = choisirLangue(provider?.supported_languages, langue);
    if (!parlee) return null;
    const { url } = await hass.callWS({ type: "media_source/resolve_media",
      media_content_id: `media-source://tts/${moteur}?message=${encodeURIComponent(texte)}&language=${encodeURIComponent(parlee)}` });
    const r = await fetch(hass.hassUrl ? hass.hassUrl(url) : url);
    return r.ok ? audio.decodeAudioData(await r.arrayBuffer()) : null;
  };
  const voixLocale = (langue) => {
    const voix = window.speechSynthesis?.getVoices().filter((v) => v.localService) ?? [];
    return voix.find((v) => choisirLangue([v.lang.replace("_", "-")], langue));
  };

  /* sans réglage, seuls des noms qui désignent clairement une sonnette sont retenus : pas de fenêtre au hasard */
  const SONNE = /(_ding$|doorbell|sonnette|visitor|visiteur|sonnerie)/;
  const trouver = (hass, config) => {
    const ids = Object.keys(hass.states).sort(), appareil = (id) => hass.entities?.[id]?.device_id;
    const declencheur = config.declencheur || ids.find((id) => id.startsWith("binary_sensor.") && SONNE.test(id));
    const camera = config.camera || (declencheur && ids.find((id) => id.startsWith("camera.") && appareil(id) && appareil(id) === appareil(declencheur)))
      || ids.find((id) => id.startsWith("camera.") && /(doorbell|sonnette|door|porte|entree)/.test(id));
    return declencheur && camera ? { declencheur, camera } : null;
  };

  class GaletsSonnette extends HTMLElement {
    static getStubConfig() { return { name: tr("On sonne à la porte"), volume: 100, annonce: true }; }
    static getConfigForm() {
      return {
        schema: [
          { name: "declencheur", selector: { entity: { domain: ["input_boolean", "binary_sensor"] } } },
          { name: "camera", selector: { entity: { domain: "camera" } } },
          { name: "name", selector: { text: {} } },
          { name: "volume", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
          { name: "annonce", selector: { boolean: {} } },
          { name: "phrase", selector: { text: {} } },
          { name: "voix", selector: { entity: { domain: "tts" } } },
        ],
        computeLabel: (s) => ({ declencheur: tr("Allumé quand on sonne"), camera: tr("Caméra en direct"), name: tr("Titre"),
          volume: tr("Volume de la sonnerie"), annonce: tr("Annoncer à voix haute"), phrase: tr("Phrase à dire (facultatif)"), voix: tr("Moteur vocal, nécessaire dans l’application Android") })[s.name],
      };
    }
    constructor() {
      super();
      this.connectedWhileHidden = true;
      this.attachShadow({ mode: "open" });
    }
    setConfig(config) {
      this.config = config;
      this.visibilite();
    }
    set preview(v) { this._preview = v; this.visibilite(); }
    set editMode(v) { this._preview = v; this.visibilite(); }
    visibilite() {
      /* invisible, sauf en mode édition pour pouvoir la retrouver */
      this.hidden = !this._preview;
      this.shadowRoot.innerHTML = this._preview
        ? `<ha-card style="display:block;padding:14px;text-align:center">🔔 ${tr("Fenêtre de sonnette (invisible hors édition)")}</ha-card>` : "";
    }
    getCardSize() { return 0; }
    set hass(hass) {
      this._hass = hass;
      if (!this.config.declencheur || !this.config.camera) {
        const trouve = trouver(hass, this.config);
        if (trouve) this.config = { ...this.config, ...trouve };
        /* la carte est invisible : le message ne se voit qu'en mode édition */
        vide(this, trouve || !this._preview ? "" : tr("Aucune sonnette reconnue : choisis la caméra et le déclencheur dans les réglages."));
        if (!trouve) return;
      }
      const s = hass.states[this.config.declencheur];
      if (!s || this._preview) return;
      if (s.state === "on") {
        /* une seule fenêtre par coup de sonnette, même avec plusieurs copies de la carte */
        if (window.galetsSonnetteVue !== s.last_changed) {
          window.galetsSonnetteVue = s.last_changed;
          if (ouverte?.repondu) return; /* on ne coupe pas une conversation */
          /* plusieurs sonnettes : l'image est celle de la porte où l'on sonne */
          const la = s.attributes?.camera, appareil = (id) => hass.entities?.[id]?.device_id;
          this.camera = la && hass.states[la] && appareil(la) !== appareil(this.config.camera) ? la : this.config.camera;
          this.ouvrir();
        }
      } else if (ouverte && !ouverte.repondu) ouverte.fermer();
    }

    async ouvrir() {
      ouverte?.fermer();
      const camera = this.camera ?? this.config.camera;
      const hote = document.createElement("div");
      hote.className = "galets-sonnette-fenetre";
      const r = hote.attachShadow({ mode: "open" });
      r.innerHTML = `<style>${CSS}</style><div class="f" role="dialog" aria-modal="true">
        <h2><i>🔔</i> <span></span></h2><div class="v"></div>
        <div class="b"><button class="fort" data-a="repondre">${tr("📞 Répondre")}</button><button data-a="hp">${tr("🔇 Haut-parleur coupé")}</button>
        <button data-a="son" hidden>🔔 ${tr("Activer la sonnerie")}</button><button class="stop" data-a="fermer">✖ ${tr("Fermer")}</button></div><p></p></div>`;
      r.querySelector("h2 span").textContent = this.config.name || tr("On sonne à la porte");
      const $ = (q) => r.querySelector(q), sources = [];
      let flux, micro = "off", parle = false, parole = false;
      const taire = () => { clearTimeout(f.minuterie); sources.splice(0).forEach((o) => { try { o.stop(); } catch (e) { /* déjà arrêtée */ } }); if (parole) { parole = false; window.speechSynthesis?.cancel(); } };
      const sonner = async () => {
        taire();
        try { contexte(); await Promise.race([audio.resume(), new Promise((ok) => setTimeout(ok, 300))]); } catch (e) { return; }
        if (!hote.isConnected) return;
        const bloque = audio.state !== "running";
        $('[data-a="son"]').hidden = !bloque;
        if (bloque) return;
        const volume = Math.min(100, Math.max(0, Number(this.config.volume ?? 100))) / 100;
        if (!volume) return;
        const vers = sortie(volume), debut = audio.currentTime + .05;
        carillon(debut, vers, sources);
        carillon(debut + 1.3, vers, sources);
        const reprendre = (attente) => { const t = Math.max(audio.currentTime + attente, debut + 3.4); [0, 1.3].forEach((d) => carillon(t + d, vers, sources)); };
        if (this.config.annonce === false) return reprendre(0);
        /* deux carillons, la phrase, puis encore deux carillons */
        const phrase = this.config.phrase || tr("Quelqu’un sonne à la porte"), langue = this.config.phrase ? LANGUE : FR ? "fr" : "en";
        const encours = sources[0];
        const son = this.config.voix ? await Promise.race([lireVoix(this._hass, this.config.voix, phrase, langue).catch(() => null), new Promise((ok) => setTimeout(ok, 6000, null))]) : null;
        if (!hote.isConnected || sources[0] !== encours) return; /* fermé, répondu ou nouvelle sonnerie entre-temps */
        const t = Math.max(audio.currentTime + .05, debut + 3);
        if (son) {
          const lecteur = audio.createBufferSource(), gain = audio.createGain();
          lecteur.buffer = son; gain.gain.value = 2;
          lecteur.connect(gain).connect(vers);
          lecteur.start(t);
          sources.push(lecteur);
          return reprendre(t - audio.currentTime + son.duration + .4);
        }
        const voix = voixLocale(langue);
        if (!voix) return reprendre(0);
        f.minuterie = setTimeout(() => {
          const dire = new SpeechSynthesisUtterance(phrase);
          Object.assign(dire, { voice: voix, lang: voix.lang, volume });
          dire.onend = () => { if (parole && hote.isConnected) { parole = false; reprendre(.4); } };
          parole = true;
          window.speechSynthesis.speak(dire);
        }, Math.max(0, (t - audio.currentTime) * 1000));
      };
      const dessiner = () => {
        const hp = $('[data-a="hp"]'), rep = $('[data-a="repondre"]');
        const ouvert = flux && !flux.muted;
        hp.textContent = ouvert ? tr("🔊 Haut-parleur") : tr("🔇 Haut-parleur coupé");
        hp.classList.toggle("actif", !!ouvert);
        rep.textContent = micro === "on" ? tr("🎙️ Micro ouvert") : micro === "connecting" ? tr("⏳ Connexion du micro…") : parle ? tr("🎙️ Micro coupé") : tr("📞 Répondre");
        rep.className = micro === "on" ? "actif" : "fort";
        if (micro === "denied") $("p").textContent = tr("Le micro est refusé : autorise-le pour Home Assistant dans les réglages de l’appareil.");
      };
      const fermer = () => {
        taire();
        if (micro === "on" || micro === "connecting") flux?.toggleMicrophone();
        window.removeEventListener("keydown", touche);
        hote.remove();   /* retirer le lecteur arrête la vidéo */
        if (ouverte === f) ouverte = undefined;
      };
      const touche = (e) => e.key === "Escape" && fermer();
      const autre = () => { fermer(); this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: camera } })); };
      const f = ouverte = { fermer, repondu: false };
      r.addEventListener("click", async (e) => {
        const a = e.target.closest("button")?.dataset.a;
        if (!a) return;
        if (a === "fermer") return fermer();
        if (a === "son") return sonner();
        taire();
        f.repondu = true;   /* on ne ferme plus tout seul une conversation */
        if (!flux) return;
        if (a === "hp") { flux.muted = !flux.muted; return dessiner(); }
        /* sans HTTPS, seule la fenêtre de Home Assistant sait utiliser le micro de l'application */
        if (!window.isSecureContext) return autre();
        flux.muted = false;
        if (typeof flux.toggleMicrophone !== "function") {
          $("p").textContent = tr("Pour parler au visiteur, il faut une version plus récente de Home Assistant.");
          return dessiner();
        }
        let caps;
        try { caps = await this._hass.callWS({ type: "camera/capabilities", entity_id: camera }); } catch (err) { /* ancienne version */ }
        if (!hote.isConnected) return; /* fermée entre-temps : le micro reste éteint */
        if (!caps?.two_way_audio) {
          $("p").textContent = tr("Pour parler au visiteur, active « Audio bidirectionnel » dans Paramètres → Système → Labs, puis recharge la page.");
          return dessiner();
        }
        parle = true;
        await flux.toggleMicrophone();
        if (!hote.isConnected && micro !== "off") return flux.toggleMicrophone();
        dessiner();
      });
      window.addEventListener("keydown", touche);
      const racine = document.querySelector("home-assistant")?.shadowRoot || document.body;
      racine.appendChild(hote);
      sonner();

      /* le lecteur vidéo de Home Assistant n'est chargé qu'à la demande */
      if (!customElements.get("ha-camera-stream") && window.loadCardHelpers) {
        const aides = await window.loadCardHelpers();
        const tmp = aides.createCardElement({ type: "picture-entity", entity: camera, camera_view: "live" });
        tmp.hass = this._hass;
        await customElements.whenDefined("hui-picture-entity-card");
        const cache = document.createElement("div");
        cache.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;opacity:0";
        cache.appendChild(tmp); r.appendChild(cache);
        await Promise.race([customElements.whenDefined("ha-camera-stream"), new Promise((ok) => setTimeout(ok, 6000))]);
        cache.remove();
      }
      if (!hote.isConnected) return;
      const etat = this._hass.states[camera];
      if (!etat || !customElements.get("ha-camera-stream")) {
        $("p").textContent = tr("Image en direct indisponible.");
        return;
      }
      flux = document.createElement("ha-camera-stream");
      flux.stateObj = etat;
      flux.muted = true;
      flux.fitMode = "contain";
      flux.addEventListener("microphone-changed", (e) => { micro = e.detail.state; dessiner(); });
      $(".v").appendChild(flux);
    }
  }

  if (!customElements.get("galets-sonnette")) {
    customElements.define("galets-sonnette", GaletsSonnette);
    (window.customCards ||= []).push({ type: "galets-sonnette", name: tr("Galets · Fenêtre de sonnette"), description: tr("Grande fenêtre avec image, son et micro quand on sonne") });
  }
})();

