/* Galets : minuteur (entité timer). Aucune dépendance. */
import { tr, LIEU } from "./langue.js";
(() => {
  const SURFACES = (window.galetsSurfaces ??= new Set());
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const secondes = (t) => String(t ?? "0").split(":").reduce((s, v) => s * 60 + Number(v), 0);
  const horloge = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${String(m).padStart(2, "0")}:${x}`;
  };
  /* le navigateur n'autorise le son qu'après un toucher : on prépare la sortie au premier */
  let son = null;
  const preparer = () => { son ??= new (window.AudioContext || window.webkitAudioContext)(); son.resume?.(); };
  addEventListener("pointerdown", preparer, { capture: true, passive: true });
  const bip = () => {
    if (!son) return;
    [0, 0.22, 0.44].forEach((d) => {
      const o = son.createOscillator(), g = son.createGain(), t = son.currentTime + d;
      o.frequency.value = 1046;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(son.destination);
      o.start(t);
      o.stop(t + 0.2);
    });
  };

  /* Mode œufs : temps à partir de l'eau bouillante (frémissante pour les pochés) */
  const OEUFS = {
    coque: { nom: tr("À la coque"), min: 3, conseil: tr("Œufs dans l’eau bouillante") },
    mollet: { nom: tr("Mollet"), min: 5, conseil: tr("Œufs dans l’eau bouillante") },
    dur: { nom: tr("Dur"), min: 12, conseil: tr("Œufs dans l’eau bouillante") },
    poche: { nom: tr("Poché"), min: 3, conseil: tr("Eau frémissante + une cuillère de vinaigre") },
  };
  const bulles = [[70, 0, 1.3, 4], [92, .5, 1.7, 3], [112, .2, 1.1, 5], [134, .9, 1.5, 3], [156, .35, 1.25, 4], [178, .7, 1.6, 5], [196, 1.1, 1.2, 3]]
    .map(([x, d, t, r]) => `<circle class="bulle" cx="${x}" cy="132" r="${r}" style="animation-delay:${d}s;animation-duration:${t}s"/>`).join("");
  const vapeur = [[92, 0], [134, 1.1], [176, .5]]
    .map(([x, d]) => `<path class="vapeur" d="M${x} 52c-10-12 10-16 0-30" style="animation-delay:${d}s"/>`).join("");
  const COQ = "#fbf1dc", TRAIT = "#3b2a20";
  const oeuf = 'M134 62c22 0 36 34 36 52a36 34 0 0 1-72 0c0-18 14-52 36-52z';
  const joues = '<circle cx="113" cy="116" r="5" fill="#f4724a" opacity=".45"/><circle cx="155" cy="116" r="5" fill="#f4724a" opacity=".45"/>';
  const sourire = `<path d="M123 118q11 10 22 0" stroke="${TRAIT}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  const yeux = `<g fill="${TRAIT}"><circle cx="122" cy="104" r="4.5"/><circle cx="146" cy="104" r="4.5"/></g>`;
  const perso = (plus = "", regard = yeux) => `<path d="${oeuf}" fill="${COQ}"/>${regard}${sourire}${joues}${plus}`;
  const eclats = (classe, forme, points) => points.map(([x, y, c], i) => `<g transform="translate(${x} ${y})"><path class="${classe}" d="${forme}" fill="${c}" style="animation-delay:${i * .17}s"/></g>`).join("");
  const coeurs = "M0 4C-9-4-4-12 0-6C4-12 9-4 0 4z", etoile = "M0-9l2.6 6 6.4.6-4.8 4.3 1.4 6.4L0 4l-5.600 3.3 1.4-6.4L-9-3.400l6.4-.6z";

  /* dans la casserole : une façon de cuire par type */
  const CUISSON = `
    <g class="c-base m-base"><g class="bouge">${perso()}</g></g>
    <g class="c-coque"><g class="bouge">${perso(`<path d="M134 62c-4-10 4-16 10-14" stroke="#f0b429" stroke-width="4" fill="none" stroke-linecap="round"/>`)}</g>
      <text class="note" x="178" y="62" fill="#fff" font-size="20">♪</text><text class="note" x="82" y="70" fill="#fff" font-size="16" style="animation-delay:.8s">♫</text></g>
    <g class="c-mollet"><g class="bouge">${perso(`<path class="serviette" d="M104 84q30-12 60 0l-4 9q-26-10-52 0z" fill="#f472b6"/>`,
      `<g stroke="${TRAIT}" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M115 104q7 7 14 0"/><path d="M139 104q7 7 14 0"/></g>`)}</g>
      <text class="note" x="180" y="66" fill="#fff" font-size="18">z</text><text class="note" x="192" y="50" fill="#fff" font-size="14" style="animation-delay:.9s">z</text></g>
    <g class="c-dur"><g class="bouge">${perso(`<path d="M106 86q28-9 56 0v9q-28-9-56 0z" fill="#e53935"/>
      <g stroke="${COQ}" stroke-width="8" fill="none" stroke-linecap="round"><path class="bras" d="M101 118q-24 0-20-26"/><path class="bras" d="M167 118q24 0 20-26"/></g>
      <g fill="#8b95a5"><rect x="66" y="82" width="30" height="7" rx="3"/><rect x="62" y="76" width="7" height="19" rx="3"/><rect x="93" y="76" width="7" height="19" rx="3"/>
        <rect x="172" y="82" width="30" height="7" rx="3"/><rect x="168" y="76" width="7" height="19" rx="3"/><rect x="199" y="76" width="7" height="19" rx="3"/></g>`)}</g>
      <path class="goutte" d="M172 90q7 10 0 13q-7-3 0-13z" fill="#8fd0ff"/></g>
    <g class="c-poche"><g class="tourbillon"><path d="M134 90c34-4 52 14 44 30c-8 14-30 8-40 16c-14 10-44 2-44-18s18-25 40-28z" fill="#fff" opacity=".9"/>
        <circle cx="134" cy="115" r="17" fill="#ffb21f"/></g>
      <g class="yeux-poche" fill="${TRAIT}"><circle cx="128" cy="112" r="3"/><circle cx="141" cy="112" r="3"/></g>
      <g class="cuillere"><path d="M176 30l-18 66" stroke="#c9a06a" stroke-width="7" stroke-linecap="round"/><ellipse cx="156" cy="102" rx="9" ry="13" fill="#c9a06a" transform="rotate(16 156 102)"/></g></g>`;

  /* prêt : chaque cuisson a sa mise en scène */
  const PRET = `
    <g class="p-base"><g class="saut">${perso()}</g></g>
    <g class="p-coque">
      <path d="M96 118h76c-2 22-18 30-28 32v10h18v8h-56v-8h18v-10c-10-2-26-10-28-32z" fill="#4aa8f4"/>
      <path d="M102 120l8-14l8 9l8-11l8 10l8-10l8 11l8-9l8 14c-2 30-62 30-64 0z" fill="${COQ}"/>
      <ellipse cx="134" cy="116" rx="24" ry="7" fill="#ffb21f"/>
      <g fill="${TRAIT}"><circle cx="122" cy="130" r="3.5"/><circle cx="146" cy="130" r="3.5"/></g><path d="M126 138q8 7 16 0" stroke="${TRAIT}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g class="chapeau"><path d="M106 70c4-26 20-36 28-36s24 10 28 36l-8-7l-8 9l-8-10l-8 9l-8-10l-8 11z" fill="${COQ}"/></g>
      <g class="mouillette"><rect x="126" y="24" width="17" height="70" rx="5" fill="#e8b267" stroke="#a9681f" stroke-width="3"/><path class="jaune" d="M127 76h15v13q0 9-7.500 9t-7.500-9z" fill="#ffb21f"/></g></g>
    <g class="p-mollet">
      <g class="moitie g"><path d="M130 56c-22 4-46 40-46 66a34 34 0 0 0 46 30z" fill="${COQ}"/><ellipse cx="112" cy="118" rx="14" ry="22" fill="#ff9d1c"/><ellipse cx="108" cy="110" rx="4" ry="8" fill="#fff" opacity=".5"/></g>
      <g class="moitie d"><path d="M138 56c22 4 46 40 46 66a34 34 0 0 1-46 30z" fill="${COQ}"/><ellipse cx="156" cy="118" rx="14" ry="22" fill="#ff9d1c"/><ellipse cx="152" cy="110" rx="4" ry="8" fill="#fff" opacity=".5"/></g>
      ${eclats("monte-coeur", coeurs, [[134, 66, "#f472b6"], [70, 90, "#e53935"], [200, 84, "#f472b6"], [108, 42, "#e53935"], [170, 46, "#f472b6"]])}</g>
    <g class="p-dur">
      <g class="champion">${perso(`<g stroke="${COQ}" stroke-width="10" fill="none" stroke-linecap="round"><path d="M101 122q-30 6-26-32"/><path d="M167 122q30 6 26-32"/></g>
        <circle cx="79" cy="108" r="11" fill="${COQ}"/><circle cx="189" cy="108" r="11" fill="${COQ}"/>`,
        `<g fill="#16161c"><path d="M107 97h25v8q-2 9-12 9t-13-11z"/><path d="M136 97h25l0 6q-3 11-13 11t-12-9z"/><rect x="128" y="98" width="12" height="4"/></g><path d="M112 100l8 0" stroke="#fff" stroke-width="2"/>`)}</g>
      ${eclats("brille", etoile, [[60, 60, "#f0b429"], [212, 56, "#f0b429"], [96, 36, "#ffd76a"], [180, 30, "#ffd76a"], [134, 26, "#f0b429"]])}</g>
    <g class="p-poche">
      <ellipse cx="134" cy="146" rx="106" ry="20" fill="#e9edf2"/><ellipse cx="134" cy="142" rx="84" ry="13" fill="#cdd5de"/>
      <rect x="82" y="114" width="104" height="30" rx="10" fill="#e8b267" stroke="#a9681f" stroke-width="4"/>
      <g class="depose"><path d="M134 76c32-2 50 16 46 30c-4 12-20 6-26 14c-8 10-22 2-32 2c-20 0-36-6-34-20s24-25 46-26z" fill="#fff"/>
        <g class="tremble"><ellipse cx="134" cy="98" rx="22" ry="18" fill="#ffb21f"/><ellipse cx="126" cy="91" rx="6" ry="4" fill="#fff" opacity=".6"/>
          <g fill="${TRAIT}"><circle cx="127" cy="101" r="3"/><circle cx="142" cy="101" r="3"/></g><path d="M129 107q6 5 11 0" stroke="${TRAIT}" stroke-width="2.500" fill="none" stroke-linecap="round"/></g></g>
      ${eclats("brille", etoile, [[52, 80, "#3f9d4a"], [216, 76, "#3f9d4a"], [90, 52, "#f0b429"], [182, 50, "#f0b429"]])}</g>`;

  const SCENE = `<svg viewBox="0 0 268 176" role="img" aria-label="${tr("La cuisson de l’œuf")}">
    <g class="casserole">${vapeur}
      <path d="M42 64h184v70a26 26 0 0 1-26 26H68a26 26 0 0 1-26-26z" fill="#5b6472"/>
      <rect x="222" y="74" width="40" height="13" rx="6.5" fill="#2f343d"/>
      <path class="eau" d="M50 76q21-8 42 0t42 0t42 0t42 0v58a18 18 0 0 1-18 18H68a18 18 0 0 1-18-18z" fill="#4aa8f4" opacity=".55"/>
      ${bulles}${CUISSON}
      <rect x="36" y="60" width="196" height="9" rx="4.5" fill="#8b95a5"/>
      <g transform="translate(26 148)"><ellipse rx="22" ry="25" fill="${COQ}" stroke="#fff" stroke-width="2"/><ellipse class="coeur" cy="3" rx="12" ry="12" fill="#ffb21f"/></g></g>
    <g class="table">${PRET}
      <g class="fete">${[[40, 40, "#f0b429"], [72, 18, "#f472b6"], [200, 22, "#2dd4bf"], [232, 46, "#8b7cf6"], [110, 10, "#4aa8f4"], [164, 12, "#f4724a"]]
        .map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2" fill="${c}" style="animation-delay:${i * .12}s"/>`).join("")}</g></g>
  </svg>`;

  const REVEIL = `<svg viewBox="0 0 200 170" role="img" aria-label="${tr("Le réveil du minuteur")}">
    <g class="ondes" fill="none" stroke="#ffc45c" stroke-width="5" stroke-linecap="round">
      <path d="M36 44q-14 14-12 34M20 30q-20 24-18 54M164 44q14 14 12 34M180 30q20 24 18 54"/></g>
    <g class="corps">
      <path d="M66 142l-14 18M134 142l14 18" stroke="#8b95a5" stroke-width="10" stroke-linecap="round"/>
      <g class="cloche g"><path d="M42 50a26 26 0 0 1 40-26z" fill="var(--accent-color,#2dd4bf)"/></g>
      <g class="cloche d"><path d="M158 50a26 26 0 0 0-40-26z" fill="var(--accent-color,#2dd4bf)"/></g>
      <rect class="marteau" x="96" y="14" width="8" height="24" rx="4" fill="#8b95a5"/>
      <circle cx="100" cy="92" r="60" fill="var(--primary-color,#f472b6)"/><circle cx="100" cy="92" r="48" fill="#fbf1dc"/>
      <path d="M100 50v8M100 126v8M58 92h8M134 92h8" stroke="#3b2a20" stroke-width="4" stroke-linecap="round"/>
      <g fill="#3b2a20"><circle cx="82" cy="82" r="5"/><circle cx="118" cy="82" r="5"/></g>
      <circle cx="74" cy="104" r="6" fill="#f4724a" opacity=".45"/><circle cx="126" cy="104" r="6" fill="#f4724a" opacity=".45"/>
      <path class="sourire" d="M86 108q14 13 28 0" stroke="#3b2a20" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path class="aiguille" d="M100 92V58" stroke="#3b2a20" stroke-width="5" stroke-linecap="round"/>
      <path class="trotteuse" d="M100 92V52" stroke="#e53935" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="100" cy="92" r="5" fill="#e53935"/></g>
  </svg>`;

  const CSS = `
  :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
  ha-card{display:block;padding:14px 14px 16px;color:#fff;border-radius:30px 18px 28px 20px;
    background:var(--ha-card-background,linear-gradient(155deg,rgba(28,28,36,.44),rgba(20,20,28,.28)));
    backdrop-filter:var(--ha-card-backdrop-filter,blur(16px) saturate(145%));-webkit-backdrop-filter:var(--ha-card-backdrop-filter,blur(16px) saturate(145%));
    border:1px solid rgba(255,255,255,.14);border-top-color:rgba(255,255,255,.24);
    box-shadow:0 8px 24px rgba(0,0,0,.26),inset 0 1px 0 rgba(255,255,255,.08)}
  .haut{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700;--mdc-icon-size:20px}
  .haut span{display:flex;align-items:center;gap:8px}.haut small{font-size:12px;font-weight:500;opacity:.7}
  .temps{font-size:clamp(44px,18cqw,64px);font-weight:700;text-align:center;font-variant-numeric:tabular-nums;line-height:1.15;margin:4px 0}
  .barre{height:10px;border-radius:8px;background:rgba(0,0,0,.4);overflow:hidden}
  .barre i{display:block;height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,var(--primary-color,#f472b6),var(--accent-color,#2dd4bf));transition:width 1s linear}
  .rangee{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px}
  .rangee.durees{flex-wrap:nowrap;gap:6px}
  .durees button{flex:1;min-width:0;max-width:72px;padding:0;line-height:1.1}.durees small{display:block;font-size:10px;font-weight:500;opacity:.75}
  button{font:inherit;font-size:14px;font-weight:700;color:#fff;border:0;cursor:pointer;min-height:44px;min-width:52px;padding:0 14px;
    border-radius:28px 16px 26px 18px;background:rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent;transition:transform .12s}
  button:active{transform:scale(.93)}button:focus-visible{outline:2px solid #fff}
  button.fort{background:var(--primary-color,#f472b6);min-width:120px}
  button[hidden]{display:none}
  /* tablettes et téléphones : un dessin animé à l'intérieur fait clignoter la carte */
  @media (pointer:coarse){
    /* le dessin reste figé à l'intérieur ; on balance tout le bloc, ce qui ne redessine rien */
    .cuit *{animation:none!important}.barre i{transition:none}
    .reveil.cuit,.scene.cuit{will-change:transform;transform-origin:50% 90%;animation:balance 2.4s ease-in-out infinite}}
  @keyframes balance{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
  @media (prefers-reduced-motion:reduce){.reveil.cuit,.scene.cuit{animation:none}}
  :host([fini]) ha-card{outline:3px solid #ffc45c;border-color:#ffc45c;animation:sonne 1.2s ease-in-out infinite}
  .fini .temps{animation:pouls .9s ease-in-out infinite}
  @keyframes sonne{0%,100%{box-shadow:0 0 0 0 rgba(255,196,92,.35)}50%{box-shadow:0 0 0 9px rgba(255,196,92,.35),0 0 28px 6px rgba(255,196,92,.55)}}
  @keyframes pouls{50%{transform:scale(1.08)}}
  @media (prefers-reduced-motion:reduce){:host([fini]) ha-card,.fini .temps{animation:none}}
  :host{container-type:inline-size}
  .onglets{display:flex;gap:6px;justify-content:center;margin:10px 0 0}
  .onglets button{min-height:36px;font-size:12px;opacity:.7}
  .onglets button[aria-pressed="true"],.choix button[aria-pressed="true"]{opacity:1;background:var(--primary-color,#f472b6)}
  .scene{max-width:340px;margin:4px auto 0}.scene svg{display:block;width:100%;height:auto;overflow:visible}
  .conseil{text-align:center;font-size:12px;opacity:.8;margin:2px 0 6px}
  [hidden]{display:none!important}
  .bulle{fill:#fff;opacity:0}.vapeur{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;opacity:0}
  .fete rect,.note,.goutte{opacity:0}.table,[class^="c-"],[class^="p-"]{display:none}
  .t-base .c-base,.t-coque .c-coque,.t-mollet .c-mollet,.t-dur .c-dur,.t-poche .c-poche{display:inline}
  .fini .casserole{display:none}.fini .table{display:inline}
  .fini.t-base .p-base,.fini.t-coque .p-coque,.fini.t-mollet .p-mollet,.fini.t-dur .p-dur,.fini.t-poche .p-poche{display:inline}
  .bouge,.saut,.champion,.tourbillon,.yeux-poche,.cuillere,.chapeau,.mouillette,.moitie,.depose,.tremble,.bras,.brille,.monte-coeur{transform-box:fill-box;transform-origin:center}
  .cuit .bulle{animation:monte 1.3s ease-in infinite}.cuit .vapeur,.fini .vapeur{animation:fume 2.4s ease-out infinite}
  .cuit .eau{animation:remue 1.6s ease-in-out infinite alternate}.cuit .note,.cuit .goutte{animation:fume 1.9s ease-out infinite}
  .cuit .c-base .bouge{animation:flotte 1.1s ease-in-out infinite}
  .cuit .c-coque .bouge{animation:trotte .7s ease-in-out infinite}
  .cuit .c-mollet .bouge{animation:berce 3s ease-in-out infinite}
  .cuit .c-dur .bouge{animation:pompe 1s ease-in-out infinite}
  .cuit .c-dur .bras{animation:serre 1s ease-in-out infinite}
  .cuit .tourbillon{animation:tourne 3.2s linear infinite}
  .cuit .cuillere{animation:touille 1.6s ease-in-out infinite}
  .t-poche .bulle{animation-duration:3s!important;r:2px}
  .fini .saut{animation:saute .8s cubic-bezier(.3,.7,.4,1) infinite}
  .fini .fete rect{animation:confetti 1.2s ease-out infinite}
  .fini .chapeau{animation:chapeau 1.8s cubic-bezier(.3,.7,.4,1) infinite}
  .fini .mouillette{animation:trempe 1.8s ease-in-out infinite}
  .fini .moitie.g{animation:ouvre-g 1.6s ease-in-out infinite alternate}.fini .moitie.d{animation:ouvre-d 1.6s ease-in-out infinite alternate}
  .fini .monte-coeur{animation:envolee 1.8s ease-out infinite}
  .fini .champion{animation:pose 1.2s ease-in-out infinite}.fini .brille{animation:scintille 1s ease-in-out infinite}
  .fini .depose{animation:depose 2.4s cubic-bezier(.3,.7,.4,1) infinite}.fini .tremble{animation:gelee .5s ease-in-out infinite alternate}
  @keyframes flotte{0%,100%{transform:translateY(0) rotate(-7deg)}50%{transform:translateY(-9px) rotate(7deg)}}
  @keyframes trotte{0%,100%{transform:translate(-9px,0) rotate(-10deg)}25%{transform:translate(0,-13px)}50%{transform:translate(9px,0) rotate(10deg)}75%{transform:translate(0,-13px)}}
  @keyframes berce{0%,100%{transform:translateX(-16px) rotate(-22deg)}50%{transform:translateX(16px) rotate(22deg)}}
  @keyframes pompe{0%,100%{transform:translateY(5px) scale(1.04,.95)}50%{transform:translateY(-11px) scale(.97,1.04)}}
  @keyframes serre{50%{transform:translateY(-7px)}}
  @keyframes tourne{to{transform:rotate(360deg)}}
  @keyframes touille{0%,100%{transform:translateX(-52px) rotate(-22deg)}50%{transform:translateX(16px) rotate(12deg)}}
  @keyframes saute{0%,100%{transform:translateY(0) scale(1.06,.94)}45%{transform:translateY(-44px) scale(.96,1.05) rotate(9deg)}}
  @keyframes chapeau{0%{transform:translate(0,26px)}35%,70%{transform:translate(52px,-10px) rotate(38deg)}100%{transform:translate(0,26px)}}
  @keyframes trempe{0%,100%{transform:translateY(-14px) rotate(-6deg)}50%{transform:translateY(24px) rotate(4deg)}}
  @keyframes ouvre-g{to{transform:translateX(-22px) rotate(-18deg)}}@keyframes ouvre-d{to{transform:translateX(22px) rotate(18deg)}}
  @keyframes envolee{0%{opacity:0;transform:translateY(16px) scale(.6)}35%{opacity:1}100%{opacity:0;transform:translateY(-34px) scale(1.4)}}
  @keyframes pose{50%{transform:scale(1.08) rotate(-4deg)}}
  @keyframes scintille{0%,100%{transform:scale(.4) rotate(0);opacity:.3}50%{transform:scale(1.2) rotate(40deg);opacity:1}}
  @keyframes depose{0%{opacity:0;transform:translateY(-70px)}25%{opacity:1;transform:translateY(4px) scale(1.08,.9)}35%,92%{opacity:1;transform:translateY(0)}100%{opacity:0}}
  @keyframes gelee{from{transform:scale(1.07,.93)}to{transform:scale(.94,1.06)}}
  @keyframes monte{0%{opacity:0;transform:translateY(0)}20%{opacity:.8}100%{opacity:0;transform:translateY(-52px)}}
  @keyframes fume{0%{opacity:0;transform:translateY(8px)}35%{opacity:.6}100%{opacity:0;transform:translateY(-16px)}}
  @keyframes remue{to{transform:translateX(-7px)}}
  @keyframes confetti{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(46px)}}
  .reveil{max-width:170px;margin:8px auto 0}.reveil svg{display:block;width:100%;height:auto;overflow:visible}
  .ondes{opacity:0}.aiguille,.trotteuse{transform-origin:100px 92px}.corps{transform-origin:100px 150px}
  .cloche,.marteau{transform-box:fill-box;transform-origin:center bottom}
  .cuit .corps{animation:tic 1s steps(2,end) infinite}.cuit .trotteuse{animation:tourne 8s steps(32,end) infinite}
  .fini .corps{animation:secoue .24s linear infinite}.fini .marteau{animation:frappe .12s linear infinite alternate}
  .fini .ondes{animation:scintille-onde .6s ease-in-out infinite}
  @keyframes tic{50%{transform:rotate(3deg)}}
  @keyframes secoue{0%,100%{transform:translateX(-5px) rotate(-8deg)}50%{transform:translateX(5px) rotate(8deg)}}
  @keyframes frappe{from{transform:rotate(-38deg)}to{transform:rotate(38deg)}}
  @keyframes scintille-onde{50%{opacity:1}}
  @media (prefers-reduced-motion:reduce){.reveil *,.scene *{animation:none!important}}`;

  /* Fenêtre de fin, posée sur la page entière pour être au milieu de l'écran */
  const FENETRE = `
  :host{display:block;position:fixed;inset:0;z-index:99999}
  .voile{box-sizing:border-box;display:grid;place-items:center;height:100%;padding:16px;background:rgba(8,6,12,.72);animation:apparait .25s}
  .boite{box-sizing:border-box;width:min(94vw,520px);max-height:100%;overflow:auto;padding:24px 20px;text-align:center;color:#fff;
    border-radius:44px 28px 42px 30px;background:rgba(40,22,34,.97);outline:4px solid #ffc45c;animation:sonne 1.2s ease-in-out infinite,surgit .35s cubic-bezier(.3,1.5,.5,1)}
  .boite h2{margin:0 0 6px;font-size:clamp(26px,7vw,36px)}
  .boite .scene,.boite .reveil{max-width:min(100%,52vh,380px);margin:10px auto}
  .boite button{min-height:60px;font-size:18px;padding:0 26px}.boite button.fort{min-width:200px}
  @keyframes apparait{from{opacity:0}}@keyframes surgit{from{transform:scale(.6);opacity:0}}
  @media (prefers-reduced-motion:reduce){.voile,.boite{animation:none}}`;

  let creation = null; /* plusieurs cartes, un seul minuteur créé */
  /* les cartes en train de sonner, pour les faire taire toutes d'un coup */
  const SONNENT = (window.galetsSonnent ??= new Set());

  class GaletsMinuteur extends HTMLElement {
    setConfig(config) {
      /* sans entité, la carte prend le premier minuteur de la maison, ou propose d'en créer un */
      if (config.entity && !config.entity.startsWith("timer.")) throw new Error(tr("Choisir un minuteur (entité timer)"));
      this.config = config;
      this.durees = (config.durees ?? [1, 3, 5, 10, 15, 30]).map(Number).filter((n) => n > 0);
    }
    getCardSize() { return 4; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    connectedCallback() { this.horloge = setInterval(() => this.dessiner(), 500); }
    disconnectedCallback() { clearInterval(this.horloge); this.taire(); }
    set hass(hass) {
      this._hass = hass;
      if (!this.config.entity) {
        const entity = Object.keys(hass.states).sort().find((id) => id.startsWith("timer."));
        if (!entity) return this.proposer();
        this.config = { ...this.config, entity };
      }
      this.vide?.remove();
      this.vide = null;
      if (!this.cadre) this.construire();
      this.dessiner();
    }
    /* aucun minuteur dans la maison : la carte le crée elle-même, sans passer par les réglages */
    proposer() {
      if (this.vide) return;
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      const carte = el("ha-card"), texte = el("p"), admin = this._hass.user?.is_admin;
      texte.setAttribute("role", "status");
      const bouton = el("button", "fort", tr("Réessayer"));
      bouton.hidden = true;
      const creer = async () => {
        bouton.hidden = true;
        texte.textContent = tr("Préparation du minuteur…");
        try {
          await (creation ??= this.creer());
        } catch (e) {
          creation = null;
          console.warn("Galets", e);
          texte.textContent = tr("Le minuteur n’a pas pu être créé.");
          bouton.hidden = false;
        }
      };
      bouton.onclick = creer;
      carte.append(texte, bouton);
      this.vide = el("div");
      this.vide.append(el("style", "", "ha-card{padding:18px;display:grid;gap:12px;justify-items:start}p{margin:0;font-size:14px}button{min-height:46px;padding:0 18px;border:0;border-radius:24px 14px 22px 16px;font:inherit;font-weight:700;cursor:pointer;color:var(--text-primary-color,#fff);background:var(--primary-color,#0097b2)}[hidden]{display:none}"), carte);
      root.append(this.vide);
      /* Home Assistant réserve la création aux administrateurs */
      if (admin) creer();
      else texte.textContent = tr("Le minuteur sera prêt dès qu’un administrateur aura ouvert cette carte.");
    }
    async creer() {
      /* jamais deux : on demande d'abord à Home Assistant ce qui existe */
      const existants = await this._hass.callWS({ type: "timer/list" });
      if (existants.length) return;
      /* « restore » : un minuteur en cours survit à un redémarrage */
      await this._hass.callWS({ type: "timer/create", name: this.config.name || tr("Minuteur"), duration: "00:05:00", restore: true });
    }
    oeuf() {
      const v = this.config.oeuf ? this._hass.states[this.config.oeuf]?.state : (this.local === undefined ? this.garde() : this.local);
      return OEUFS[v] ? v : null;
    }
    /* sans liste « oeuf », le choix est gardé sur cet appareil pour survivre à un rechargement */
    garde() { try { return localStorage.getItem(`galets_oeuf_${this.config.entity}`); } catch { return null; } }
    noter(v) {
      this.local = v;
      try { localStorage.setItem(`galets_oeuf_${this.config.entity}`, v ?? "aucun"); } catch { /* stockage refusé */ }
      if (this.config.oeuf) this._hass.callService("input_select", "select_option", { entity_id: this.config.oeuf, option: v ?? "aucun" });
    }
    cuire(cle) {
      this.onglet = "oeufs";
      this.choisie = null;
      this.noter(cle);
      this.appeler("start", { duration: OEUFS[cle].min * 60 });
    }
    /* l'heure de fin attendue est gardée sur l'appareil : un minuteur fini pendant un rechargement sonne quand même */
    finGardee() { try { return Number(localStorage.getItem(`galets_fin_${this.config.entity}`)) || null; } catch { return null; } }
    garderFin(v) { try { if (v) localStorage.setItem(`galets_fin_${this.config.entity}`, v); else localStorage.removeItem(`galets_fin_${this.config.entity}`); } catch { /* stockage refusé */ } }
    appeler(service, data = {}) { if (this.alarme) this.acquitter(); return this._hass.callService("timer", service, { entity_id: this.config.entity, ...data }); }
    reste() {
      const s = this._hass.states[this.config.entity];
      if (s?.state === "active") return Math.max(0, Math.round((new Date(s.attributes.finishes_at) - Date.now()) / 1000));
      if (s?.state === "paused") return secondes(s.attributes.remaining);
      return 0;
    }
    /* Arrêter ou Reporter : toutes les copies se taisent, ici et (avec le bouton partagé) sur les autres écrans et la notification */
    acquitter() {
      this.garderFin(null);
      [...SONNENT].forEach((c) => { c.taire(); c.dessiner(); });
      if (this.config.arret) this._hass.callService("input_button", "press", { entity_id: this.config.arret });
    }
    sonner() {
      /* une carte retirée de l'écran ne doit pas sonner : aucun bouton ne l'arrêterait */
      if (this.alarme || !this.isConnected) return;
      [...SONNENT].forEach((c) => c.taire());
      SONNENT.add(this);
      let n = 0;
      bip();
      /* le son s'arrête au bout d'une minute, la fenêtre reste */
      this.alarme = setInterval(() => { if (++n <= 60) bip(); }, 1000);
      this.ouvrir();
      this.cadre.classList.add("fini");
      this.toggleAttribute("fini", true);
    }
    taire() { SONNENT.delete(this); this.fenetre?.remove(); this.fenetre = null; clearInterval(this.alarme); this.alarme = null; this.cadre?.classList.remove("fini"); this.removeAttribute("fini"); }
    ouvrir() {
      this.fenetre?.remove();
      const cuisson = this.oeuf(), hote = el("div"), root = hote.attachShadow({ mode: "open" });
      const voile = el("div", "voile"), boite = el("div", "boite");
      boite.setAttribute("role", "alertdialog");
      boite.setAttribute("aria-modal", "true");
      const titre = cuisson ? tr("Œuf {0} prêt !", OEUFS[cuisson].nom.toLowerCase()) : tr("C’est prêt !");
      boite.setAttribute("aria-label", titre);
      const dessin = el("div", cuisson ? `scene t-${cuisson} fini` : "reveil fini");
      dessin.innerHTML = cuisson ? SCENE : REVEIL;
      const bouton = (texte, action, cls) => { const b = el("button", cls, texte); b.onclick = action; return b; };
      const arreter = bouton(tr("Arrêter"), () => this.acquitter(), "fort");
      const actions = el("div", "rangee"), reports = el("div", "rangee");
      actions.append(arreter);
      reports.append(...[1, 5].map((m) => bouton(tr("Reporter {0} min", m), () => this.appeler("start", { duration: m * 60 }))));
      boite.append(el("h2", "", titre), dessin, actions, reports);
      voile.append(boite);
      root.append(el("style", "", CSS + FENETRE), voile);
      hote.addEventListener("keydown", (e) => { if (e.key === "Escape") arreter.click(); });
      document.body.append(hote);
      this.fenetre = hote;
      arreter.focus({ preventScroll: true });
    }
    ajouter(s) {
      const etat = this._hass.states[this.config.entity]?.state;
      if (etat === "active") return this.appeler("start", { duration: this.reste() + s });
      this.choisie = Math.max(60, (this.choisie ?? secondes(this._hass.states[this.config.entity]?.attributes.duration)) + s);
      this.taire();
      this.dessiner();
    }
    construire() {
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      this.cadre = el("div");
      const carte = el("ha-card"), haut = el("div", "haut"), titre = el("span"), ic = el("ha-icon");
      ic.setAttribute("icon", "mdi:timer-outline");
      titre.append(ic, el("b", "", this.config.name ?? tr("Minuteur")));
      if (this.config.name === "") titre.style.visibility = "hidden"; // nom vide : un titre est déjà posé au-dessus
      this.info = el("small");
      haut.append(titre, this.info);
      this.temps = el("div", "temps");
      this.temps.setAttribute("role", "timer");
      const barre = el("div", "barre");
      this.jauge = el("i");
      barre.append(this.jauge);
      const bouton = (texte, action, cls) => { const b = el("button", cls, texte); b.onclick = action; return b; };
      /* toutes les durées sur une ligne : le nombre, et « min » dessous */
      const choix = el("div", "rangee durees");
      choix.append(...this.durees.map((m) => {
        const b = bouton(String(m), () => { this.choisie = null; this.noter(null); this.appeler("start", { duration: m * 60 }); });
        b.append(el("small", "", "min"));
        return b;
      }));
      this.choix = choix;
      const onglets = el("div", "onglets");
      this.ongletMin = bouton(tr("Minuteur"), () => { this.onglet = "minuteur"; this.dessiner(); });
      this.ongletOeufs = bouton(tr("Œufs"), () => { this.onglet = "oeufs"; this.dessiner(); });
      onglets.append(this.ongletMin, this.ongletOeufs);
      this.scene = el("div", "scene");
      this.scene.innerHTML = SCENE;
      this.conseil = el("div", "conseil");
      this.reveil = el("div", "reveil");
      this.reveil.innerHTML = REVEIL;
      this.oeufs = el("div", "rangee choix");
      this.boutonsOeufs = Object.entries(OEUFS).map(([cle, o]) => [cle, bouton(`${o.nom} · ${o.min} min`, () => this.cuire(cle))]);
      this.oeufs.append(...this.boutonsOeufs.map(([, b]) => b));
      const actions = el("div", "rangee");
      this.moins = bouton("− 1", () => this.ajouter(-60));
      this.principal = bouton(tr("Démarrer"), () => {
        const etat = this._hass.states[this.config.entity]?.state;
        if (this.alarme) return this.acquitter();
        if (etat === "active") return this.appeler("pause");
        if (etat === "paused") return this.appeler("start");
        const duree = this.choisie ?? secondes(this._hass.states[this.config.entity].attributes.duration);
        this.choisie = null;
        this.appeler("start", { duration: duree });
      }, "fort");
      this.plus = bouton("+ 1", () => this.ajouter(60));
      this.stop = bouton(tr("Annuler"), () => { this.fin = null; this.garderFin(null); this.appeler("cancel"); });
      actions.append(this.moins, this.principal, this.plus, this.stop);
      carte.append(haut, onglets, this.scene, this.reveil, this.temps, barre, this.conseil, choix, this.oeufs, actions);
      this.cadre.append(carte);
      root.append(el("style", "", CSS), this.cadre);
      SURFACES.add(this);
    }
    dessiner() {
      if (!this._hass || !this.cadre) return;
      const s = this._hass.states[this.config.entity];
      if (!s) { this.temps.textContent = "?"; this.info.textContent = tr("Minuteur introuvable"); return; }
      const etat = s.state, reste = this.reste();
      /* quelqu'un a arrêté la sonnerie sur un autre écran */
      const arret = this._hass.states[this.config.arret]?.state;
      if (this.alarme && this.vuArret !== undefined && arret !== this.vuArret) { this.garderFin(null); this.taire(); }
      this.vuArret = arret;
      if (etat === "active" && this.alarme && new Date(s.attributes.finishes_at).getTime() > Date.now() + 3000) this.taire();
      if (this.fin === undefined) {
        const garde = this.finGardee();
        /* au-delà de dix minutes, on ne sonne plus */
        this.fin = garde && Date.now() - garde < 600000 ? garde : null;
      }
      if (etat === "active") { this.fin = new Date(s.attributes.finishes_at).getTime(); this.garderFin(this.fin); }
      else if (etat === "paused") { this.fin = null; this.garderFin(null); }
      else if (this.fin) {
        /* repos : terminé si le changement date de l'heure prévue, sinon annulé avant la fin ;
           et pas si la sonnerie a déjà été arrêtée ailleurs */
        if (new Date(s.last_changed).getTime() >= this.fin - 1500 && !(Date.parse(arret) >= this.fin)) this.sonner();
        else this.garderFin(null);
        this.fin = null;
      }
      const duree = secondes(s.attributes.duration), repos = etat === "idle";
      const montre = repos ? (this.alarme ? 0 : this.choisie ?? duree) : reste;
      this.temps.textContent = horloge(montre);
      this.jauge.style.width = repos ? (this.alarme ? "100%" : "0%") : `${Math.min(100, (100 * (duree - reste)) / (duree || 1))}%`;
      this.info.textContent = this.alarme ? tr("C’est prêt !") : etat === "active"
        ? tr("Fin à {0}", new Date(s.attributes.finishes_at).toLocaleTimeString(LIEU, { hour: "2-digit", minute: "2-digit" }))
        : etat === "paused" ? tr("En pause") : "";
      this.principal.textContent = this.alarme ? tr("Arrêter la sonnerie") : etat === "active" ? tr("Pause") : etat === "paused" ? tr("Reprendre") : tr("Démarrer");
      this.stop.hidden = repos;
      this.moins.hidden = this.plus.hidden = !!this.alarme;
      const cuisson = this.oeuf();
      /* un œuf lancé depuis un autre écran ouvre l'onglet tout seul */
      if (cuisson && etat !== "idle" && this.vu !== cuisson) this.onglet = "oeufs";
      this.vu = etat === "idle" ? null : cuisson;
      const mode = this.onglet === "oeufs";
      this.ongletMin.setAttribute("aria-pressed", String(!mode));
      this.ongletOeufs.setAttribute("aria-pressed", String(mode));
      this.scene.hidden = this.oeufs.hidden = this.conseil.hidden = !mode;
      this.choix.hidden = mode;
      this.principal.hidden = mode && repos && !this.alarme;
      this.moins.hidden = this.plus.hidden = !!this.alarme || (mode && repos);
      this.boutonsOeufs.forEach(([cle, b]) => b.setAttribute("aria-pressed", String(cle === cuisson && (!repos || !!this.alarme))));
      this.temps.hidden = this.jauge.parentElement.hidden = mode && repos && !this.alarme;
      this.reveil.hidden = mode;
      if (!mode) {
        this.reveil.className = `reveil${this.alarme ? " fini" : etat === "active" ? " cuit" : ""}`;
        /* la grande aiguille fait un tour pendant le décompte */
        const tour = this.alarme || repos ? 0 : (360 * (duree - reste)) / (duree || 1);
        this.reveil.querySelector(".aiguille").style.transform = `rotate(${tour}deg)`;
        return;
      }
      const enCours = cuisson && !repos;
      this.scene.className = `scene t-${cuisson ?? "base"}${this.alarme ? " fini" : etat === "active" && enCours ? " cuit" : ""}`;
      this.conseil.textContent = this.alarme ? (cuisson ? tr("Œuf {0} prêt !", OEUFS[cuisson].nom.toLowerCase()) : tr("C’est prêt !"))
        : cuisson && !repos ? OEUFS[cuisson].conseil : tr("Choisis la cuisson quand l’eau bout");
      /* le jaune, en coupe, prend peu à peu : coulant, puis crémeux, puis ferme */
      const but = { coque: .2, mollet: .55, dur: 1, poche: .25 }[cuisson] ?? 0;
      const avance = this.alarme ? 1 : repos ? 0 : Math.min(1, Math.max(0, 1 - reste / (duree || 1)));
      const coeur = this.scene.querySelector(".coeur"), cuit = but * avance;
      coeur.style.fill = `hsl(${36 + 14 * cuit} 100% ${56 + 16 * cuit}%)`;
    }
  }
  if (!customElements.get("galets-minuteur")) customElements.define("galets-minuteur", GaletsMinuteur);
})();


