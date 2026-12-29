/* Galets : déchèterie ouverte ou fermée. Horaires d'été et d'hiver, fermée les jours fériés (France). */
import { tr, FR } from "./langue.js";
(() => {
  const JOURS = [tr("dimanche"), tr("lundi"), tr("mardi"), tr("mercredi"), tr("jeudi"), tr("vendredi"), tr("samedi")];
  const paques = (a) => {
    const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
    const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
    const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44);
    return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
  };
  const ferie = (d) => {
    const cle = (x) => `${x.getMonth() + 1}-${x.getDate()}`;
    const p = paques(d.getFullYear());
    const mobiles = [1, 39, 50].map((n) => cle(new Date(p.getFullYear(), p.getMonth(), p.getDate() + n)));
    return ["1-1", "5-1", "5-8", "7-14", "8-15", "11-1", "11-11", "12-25", ...mobiles].includes(cle(d));
  };
  const DEFAUTS = { nom: tr("Déchèterie"), ete_matin: "09:30-12:30", ete_apresmidi: "13:30-18:00", hiver_matin: "09:30-12:30", hiver_apresmidi: "13:30-16:30",
    debut_ete: 4, fin_ete: 10, jours_fermes: ["0"], sans_matin: ["4"], feries: true };
  const lire = (texte) => {
    const m = String(texte ?? "").match(/(\d{1,2})[:h](\d{2})?\s*-\s*(\d{1,2})[:h](\d{2})?/);
    return m ? [+m[1] * 60 + +(m[2] ?? 0), +m[3] * 60 + +(m[4] ?? 0)] : null;
  };
  /* plages du jour, en minutes */
  const plages = (d, c) => {
    const jour = String(d.getDay()), mois = d.getMonth() + 1;
    if (c.jours_fermes.includes(jour) || (c.feries && ferie(d))) return [];
    const saison = mois >= c.debut_ete && mois <= c.fin_ete ? "ete" : "hiver";
    return [c.sans_matin.includes(jour) ? null : lire(c[saison + "_matin"]), lire(c[saison + "_apresmidi"])].filter(Boolean);
  };
  const heure = (m) => !FR ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`;
  const etat = (maintenant, config) => {
    const c = { ...DEFAUTS, ...config };
    const m = maintenant.getHours() * 60 + maintenant.getMinutes();
    const aujourdhui = plages(maintenant, c);
    const enCours = aujourdhui.find(([a, b]) => m >= a && m < b);
    const horaires = aujourdhui.length ? tr("Aujourd’hui : ") + aujourdhui.map(([a, b]) => `${heure(a)} – ${heure(b)}`).join(tr(" et "))
      : ferie(maintenant) ? tr("Jour férié : fermée") : tr("Pas d’ouverture aujourd’hui");
    if (enCours) return { ouvert: true, texte: tr("Ouverte jusqu’à {0}", heure(enCours[1])), horaires };
    for (let n = 0; n < 10; n++) {
      const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + n);
      const suite = plages(d, c).find(([a]) => n > 0 || a > m);
      if (suite) {
        const quand = n === 0 ? "" : n === 1 ? tr("demain ") : `${JOURS[d.getDay()]} `;
        return { ouvert: false, texte: tr("Fermée, ouvre {0}à {1}", quand, heure(suite[0])), horaires };
      }
    }
    return { ouvert: false, texte: tr("Fermée"), horaires };
  };
  window.galetsDecheterie = etat;

  class GaletsDecheterie extends HTMLElement {
    setConfig(config) { this.config = config; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    getCardSize() { return 1; }
    set hass(_) { if (!this.shadowRoot) this.construire(); }
    connectedCallback() { this.minuterie = setInterval(() => this.dessiner(), 30000); this.dessiner(); }
    disconnectedCallback() { clearInterval(this.minuterie); }
    construire() {
      this.attachShadow({ mode: "open" }).innerHTML = `<style>
        :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
        ha-card{display:flex;align-items:center;gap:12px;padding:10px 14px;color:#fff;border:1px solid rgba(255,255,255,.14);
          border-radius:38px 18px 34px 22px;backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
          background:linear-gradient(105deg,var(--c),rgba(20,20,28,.3));box-shadow:0 8px 24px rgba(0,0,0,.26)}
        i{flex:none;display:grid;place-items:center;width:42px;height:42px;background:var(--a);border-radius:62% 38% 55% 45%/48% 55% 45% 52%}
        b,small{display:block;line-height:1.3}b{font-size:13px}small{font-size:11px;opacity:.85}
      </style><ha-card><i><ha-icon icon="mdi:recycle"></ha-icon></i><div><b></b><small></small></div></ha-card>`;
      this.dessiner();
    }
    dessiner() {
      if (!this.shadowRoot) return;
      const e = etat(new Date(), this.config), carte = this.shadowRoot.querySelector("ha-card");
      carte.style.setProperty("--c", e.ouvert ? "rgba(46,158,79,.7)" : "rgba(100,116,139,.55)");
      carte.style.setProperty("--a", e.ouvert ? "#2E9E4F" : "#64748B");
      const nom = this.config?.nom ?? DEFAUTS.nom;
      this.shadowRoot.querySelector("b").textContent = nom ? `${nom} · ${e.texte}` : e.texte.charAt(0).toUpperCase() + e.texte.slice(1);
      this.shadowRoot.querySelector("small").textContent = e.horaires;
      (window.galetsSurfaces ??= new Set()).add(this);
    }
  }
  if (!customElements.get("galets-decheterie")) customElements.define("galets-decheterie", GaletsDecheterie);
})();

