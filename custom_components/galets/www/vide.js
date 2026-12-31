/* Galets : ce qu'une carte affiche quand la maison n'a pas l'appareil qu'il lui faut (au lieu d'une erreur). */
export const vide = (carte, texte) => {
  const root = carte.shadowRoot || carte.attachShadow({ mode: "open" });
  let bloc = root.querySelector(".galets-vide");
  if (!texte) return bloc?.remove();
  if (!bloc) {
    bloc = document.createElement("ha-card");
    bloc.className = "galets-vide";
    bloc.setAttribute("role", "status");
    bloc.style.cssText = "display:block;height:auto;padding:16px 18px;font-size:14px;color:var(--primary-text-color)";
    root.append(bloc);
  }
  bloc.textContent = texte;
};
/* premier appareil d'un domaine, dans l'ordre alphabétique */
export const premier = (hass, domaine) => Object.keys(hass.states).sort().find((id) => id.startsWith(domaine + "."));
