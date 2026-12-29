/* Galets : grande fenêtre quand on sonne (image en direct, haut-parleur, micro). Carte invisible à poser sur une page. */
import { tr } from "./langue.js";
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

  const note = (f, debut, sources) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + debut;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + 1.2);
    sources.push(o);
  };

  class GaletsSonnette extends HTMLElement {
    static getStubConfig() { return { declencheur: "", camera: "", name: tr("On sonne à la porte") }; }
    static getConfigForm() {
      return {
        schema: [
          { name: "declencheur", required: true, selector: { entity: { domain: ["input_boolean", "binary_sensor"] } } },
          { name: "camera", required: true, selector: { entity: { domain: "camera" } } },
          { name: "name", selector: { text: {} } },
        ],
        computeLabel: (s) => ({ declencheur: tr("Allumé quand on sonne"), camera: tr("Caméra en direct"), name: tr("Titre") })[s.name],
      };
    }
    constructor() {
      super();
      this.connectedWhileHidden = true;
      this.attachShadow({ mode: "open" });
    }
    setConfig(config) {
      if (!config.declencheur || !config.camera) throw new Error(tr("Indiquer « declencheur » et « camera »"));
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
      const s = hass.states[this.config.declencheur];
      if (!s || this._preview) return;
      if (s.state === "on") {
        /* une seule fenêtre par coup de sonnette, même avec plusieurs copies de la carte */
        if (window.galetsSonnetteVue !== s.last_changed) { window.galetsSonnetteVue = s.last_changed; this.ouvrir(); }
      } else if (ouverte && !ouverte.repondu) ouverte.fermer();
    }

    async ouvrir() {
      ouverte?.fermer();
      const hote = document.createElement("div");
      hote.className = "galets-sonnette-fenetre";
      const r = hote.attachShadow({ mode: "open" });
      r.innerHTML = `<style>${CSS}</style><div class="f" role="dialog" aria-modal="true">
        <h2><i>🔔</i> <span></span></h2><div class="v"></div>
        <div class="b"><button class="fort" data-a="repondre">${tr("📞 Répondre")}</button><button data-a="hp">${tr("🔇 Haut-parleur coupé")}</button>
        <button data-a="son" hidden>🔔 ${tr("Activer la sonnerie")}</button><button class="stop" data-a="fermer">✖ ${tr("Fermer")}</button></div><p></p></div>`;
      r.querySelector("h2 span").textContent = this.config.name || tr("On sonne à la porte");
      const $ = (q) => r.querySelector(q), sources = [];
      let flux, micro = "off", parle = false;
      const taire = () => { clearTimeout(f.minuterie); sources.splice(0).forEach((o) => { try { o.stop(); } catch (e) { /* déjà arrêtée */ } }); };
      const sonner = async () => {
        taire();
        try { contexte(); await Promise.race([audio.resume(), new Promise((ok) => setTimeout(ok, 300))]); } catch (e) { return; }
        if (!hote.isConnected) return;
        const bloque = audio.state !== "running";
        $('[data-a="son"]').hidden = !bloque;
        if (bloque) return;
        [0, 2.4, 4.8].forEach((d) => { note(660, d, sources); note(520, d + 0.55, sources); });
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
      const autre = () => { fermer(); this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.config.camera } })); };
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
        let caps;
        try { caps = await this._hass.callWS({ type: "camera/capabilities", entity_id: this.config.camera }); } catch (err) { /* ancienne version */ }
        if (!caps?.two_way_audio) {
          $("p").textContent = tr("Pour parler au visiteur, active « Audio bidirectionnel » dans Paramètres → Système → Labs, puis recharge la page.");
          return dessiner();
        }
        parle = true;
        await flux.toggleMicrophone();
        dessiner();
      });
      window.addEventListener("keydown", touche);
      const racine = document.querySelector("home-assistant")?.shadowRoot || document.body;
      racine.appendChild(hote);
      sonner();

      /* le lecteur vidéo de Home Assistant n'est chargé qu'à la demande */
      if (!customElements.get("ha-camera-stream") && window.loadCardHelpers) {
        const aides = await window.loadCardHelpers();
        const tmp = aides.createCardElement({ type: "picture-entity", entity: this.config.camera, camera_view: "live" });
        tmp.hass = this._hass;
        await customElements.whenDefined("hui-picture-entity-card");
        const cache = document.createElement("div");
        cache.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;opacity:0";
        cache.appendChild(tmp); r.appendChild(cache);
        await Promise.race([customElements.whenDefined("ha-camera-stream"), new Promise((ok) => setTimeout(ok, 6000))]);
        cache.remove();
      }
      if (!hote.isConnected) return;
      const etat = this._hass.states[this.config.camera];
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

