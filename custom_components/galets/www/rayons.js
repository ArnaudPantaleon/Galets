/* Galets : rayons de la liste de courses. Tout se passe dans le navigateur, avec les mots ci-dessous et ceux de marques.js. */
import { MARQUES } from "./marques.js";

export const RAYONS = [
  ["fruits", "Fruits et légumes", "mdi:carrot", "#4B7A2B", `fruit, legume, pomme, poire, banane, orange, citron, clementine, mandarine, pamplemousse, raisin, fraise, framboise, myrtille, cerise, peche,
    abricot, prune, kiwi, mangue, ananas, melon, pasteque, avocat, tomate, salade, laitue, mache, roquette, endive, epinard, carotte, courgette, aubergine, poivron, concombre, radis, navet, betterave, poireau,
    oignon, echalote, ail, pomme de terre, patate, patate douce, chou, chou fleur, brocoli, haricot vert, champignon, celeri, fenouil, potiron, potimarron, courge, butternut, gingembre, persil, basilic, menthe,
    ciboulette, coriandre, asperge, artichaut, litchi, grenade, figue, apple, pear, banana, lemon, lime, grape, strawberry, raspberry, blueberry, cherry, peach, plum, mango, pineapple, avocado, tomato, lettuce, spinach, carrot,
    zucchini, eggplant, pepper, cucumber, onion, garlic, potato, cabbage, cauliflower, broccoli, mushroom, celery, pumpkin, ginger, parsley, basil, vegetable, nectarine, brugnon, rhubarbe, cassis, groseille, mure, datte, coing, kaki, papaye, noix de coco, cresson, blette, rutabaga, topinambour, panais, salsifis, germe de soja, aneth, thym, romarin, laurier, estragon, piment, citronnelle, pomelo, quetsche, mirabelle, crudite, herbe`],
  ["pain", "Boulangerie", "mdi:baguette", "#96602A", `pain, baguette, brioche, croissant, viennoiserie, pain de mie, pain burger, biscotte, wrap, tortilla, pita, galette, bread, bun, bagel, toast, ficelle, chausson aux pommes, pain au chocolat, pain au lait, pain aux raisins, chouquette, focaccia, naan, muffin anglais, sandwich`],
  ["viande", "Viande et poisson", "mdi:food-steak", "#A33A3A", `viande, boeuf, steak, veau, porc, agneau, poulet, dinde, canard, foie gras, chapon, saucisse, saucisson, merguez, chipolata, jambon, lardon, bacon, charcuterie, pate en croute, rillette,
    poisson, saumon, cabillaud, crevette, moule, huitre, surimi, truite, meat, beef, pork, lamb, chicken, turkey, sausage, ham, fish, salmon, shrimp, cod, entrecote, bavette, rumsteck, roti, cote de porc, cote de boeuf, escalope, cordon bleu, nugget, boudin, andouille, andouillette, chorizo, rosette, mortadelle, bresaola, coppa, pate de campagne, terrine, cuisse, magret, pintade, lapin, gigot, cotelette, gambas, bulot, saint jacques, noix de saint jacques, dorade, bar, lieu, merlu, colin, sole, maquereau, hareng, encornet, calamar, poulpe, homard, langoustine, crabe, hache, viande hachee`],
  ["frais", "Frais", "mdi:cheese", "#2B7A86", `fromage, lait, beurre, creme, creme fraiche, yaourt, yahourt, oeuf, comte, emmental, gruyere, mozzarella, parmesan, camembert, brie, chevre, feta, raclette, reblochon, mascarpone, ricotta, fromage blanc,
    petit suisse, skyr, margarine, pate feuilletee, pate brisee, pate sablee, pate a pizza, tofu, houmous, tarama, cheese, milk, butter, cream, yogurt, yoghurt, egg, fromage rape, roquefort, cantal, saint nectaire, morbier, munster, tomme, bleu, burrata, halloumi, cancoillotte, mimolette, gouda, cheddar, flan, mousse au chocolat, creme dessert, riz au lait, kefir, lait fermente, gnocchi, ravioli, tortellini, quiche, tapenade, guacamole, tzatziki, tiramisu, taboule, rillettes de thon, carotte rapee, coleslaw, salade composee, croque monsieur`],
  ["surgeles", "Surgelés", "mdi:snowflake", "#3B6FB0", `surgele, glace, sorbet, glacon, frite, pizza, poisson pane, frozen, ice cream, ice cube, fries, batonnet, esquimau, buche glacee, legume surgele`],
  ["epicerie", "Épicerie", "mdi:noodles", "#A8622B", `farine, pate, spaghetti, coquillette, nouille, riz, semoule, quinoa, lentille, pois chiche, haricot rouge, haricot, mais, conserve, thon, sardine, huile, vinaigre, moutarde, mayonnaise, ketchup, sauce, vinaigrette, mayo, aioli, bearnaise, hollandaise, harissa, tabasco, dressing, mayonnaise, sel, poivre,
    epice, curry, cumin, bouillon, soupe, levure, maizena, chapelure, olive, cornichon, chips, cacahuete, aperitif, cafe, the, tisane, infusion, cereale, muesli, avoine, concentre de tomate, noix, amande, noisette, pois casse,
    flour, pasta, noodle, rice, lentil, chickpea, bean, corn, tuna, oil, vinegar, mustard, salt, spice, soup, yeast, crisps, peanut, coffee, tea, cereal, oat, nut, macaroni, tagliatelle, penne, fusilli, farfalle, lasagne, vermicelle, boulgour, couscous, polenta, petit pois, flageolet, mais doux, tomate pelee, coulis, pesto, bolognaise, carbonara, pulpe de tomate, soja, nuoc mam, lait de coco, paprika, curcuma, cannelle, muscade, herbe de provence, sel de mer, gros sel, fond de veau, cube, court bouillon, safran, ras el hanout, clou de girofle, piment d espelette, fecule, bicarbonate alimentaire, panko, blini, puree, crouton, bretzel, pistache, cajou, noix de cajou, noix de pecan, pignon, graine, fruit sec, pruneau, abricot sec, raisin sec, chicoree, capsule, dosette, chocolat en poudre, flocon, corn flake, galette de riz, capre, anchois, maquereau en boite, plat cuisine, cassoulet, choucroute, crouton, tahin, wasabi, algue, beurre de cacahuete`],
  ["sucre", "Sucré", "mdi:cookie", "#A8487A", `sucre, dessert, gateau, biscuit, cookie, chocolat, bonbon, confiture, miel, nutella, pate a tartiner, compote, madeleine, buche, tarte, sirop d erable, vanille, cacao, pepite de chocolat, chewing gum,
    sugar, cake, chocolate, candy, jam, honey, pie, vanilla, cocoa, sucre roux, sucre glace, cassonade, sucre vanille, sirop d agave, caramel, guimauve, nougat, reglisse, pate de fruit, sablee, gaufre, gaufrette, crepe, cake, muffin, brownie, donut, meringue, macaron, truffe, papillote, calisson, pain d epice, praline, marron glace, creme de marron, gelee, gelifiant, nappage, barre chocolatee, oeuf de paque, financier`],
  ["boissons", "Boissons", "mdi:bottle-wine", "#6B4FA0", `boisson, eau, eau gazeuse, jus, soda, coca, limonade, sirop, biere, vin, champagne, cremant, cidre, whisky, rhum, vodka, pastis, perrier, orangina, ice tea, drink, water, juice, beer, wine, cider, nectar, smoothie, cola, tonic, eau petillante, vin rose, prosecco, porto, muscat, gin, tequila, cognac, armagnac, calvados, liqueur, aperitif anise, vin blanc, vin rouge, biere sans alcool, kombucha, energisant, the glace, cafe glace`],
  ["hygiene", "Hygiène et santé", "mdi:lotion", "#3D7F74", `savon, gel douche, shampoing, shampooing, apres shampoing, dentifrice, brosse a dent, deodorant, rasoir, mousse a raser, coton, coton tige, serviette hygienique, tampon, mouchoir, creme hydratante, creme solaire,
    creme main, pansement, doliprane, paracetamol, medicament, maquillage, demaquillant, preservatif, soap, shower gel, shampoo, toothpaste, toothbrush, razor, tissue, sunscreen, plaster, medicine, gel hydroalcoolique, bain de bouche, fil dentaire, laque, gel coiffant, coloration, cire, lime a ongle, vernis, dissolvant, parfum, eau de toilette, masque, thermometre, vitamine, aspirine, ibuprofene, sirop toux, spray nasal, serum physiologique, protege slip, serviette hygienique, papier hygienique humide, baume, stick levre, ciseau a ongle, compresse, sparadrap, lait corps, lait pour le corps, lait hydratant, lait demaquillant, eau micellaire, eau oxygenee, huile de massage, huile d amande douce, creme de jour, creme de nuit, creme visage, creme anti ride, creme pour les main, sirop contre la toux, sel de bain, pate dentifrice`],
  ["maison", "Maison et entretien", "mdi:spray-bottle", "#566A86", `papier toilette, pq, essuie tout, sopalin, papier sulfurise, papier cuisson, papier alu, aluminium, film alimentaire, sac poubelle, sac congelation, lessive, adoucissant, lave vaisselle, liquide vaisselle, produit vaisselle,
    eponge, javel, vinaigre menager, vinaigre blanc, bicarbonate, nettoyant, desinfectant, anticalcaire, detachant, pile, ampoule, bougie, allumette, briquet, serviette en papier, serviette, filtre a cafe, balai, serpilliere, gant,
    toilet paper, paper towel, baking paper, foil, bin bag, trash bag, detergent, laundry, dishwasher, dish soap, sponge, bleach, cleaner, battery, bulb, candle, match, napkin, papier wc, papier hygienique, papier absorbant, papier cadeau, papier aluminium, film etirable, sac a glacon, boite de conservation, sac cabas, produit wc, bloc wc, desodorisant, deboucheur, sel regenerant, sel lave vaisselle, liquide de rincage, assouplissant, savon noir, savon de marseille, terre de sommiere, white spirit, alcool menager, insecticide, anti moustique, piege, microfibre, lavette, seau, pelle, cintre, pince a linge, ampoule led, rallonge, colle, ruban adhesif, enveloppe, stylo, gobelet, assiette en carton, paille, cure dent, charbon de bois, allume feu, terreau, engrais, eau de javel, eau demineralisee, eau distillee, vinaigre de menage, gel wc, savon vaisselle, papier peint`],
  ["bebe", "Bébé", "mdi:baby-bottle-outline", "#9A5569", `bebe, couche, lait infantile, lait bebe, petit pot, lingette, biberon, liniment, baby, diaper, nappy, wipe, couche culotte, cereale bebe, compote bebe, lait 2e age, lait de suite, eau de toilette bebe, coton bebe, tetine, bavoir, change, lait de toilette, creme change, creme pour le change`],
  ["animaux", "Animaux", "mdi:paw", "#7A6A3A", `croquette, patee, litiere, chat, chien, animal, cat food, dog food, litter, cat, dog, pet, os, friandise chien, friandise chat, foin, graine oiseau, sable chat, antipuce, collier, poisson rouge, hamster`],
  ["autres", "Autres", "mdi:basket", "#5E5A66", ""],
];

const simplifier = (t) => ` ${t.toLowerCase().replace(/œ/g, "oe").replace(/&/g, " et ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean)
  .map((m) => (m.length > 3 ? m.replace(/rries$/, "rry").replace(/(?<=ie)s$|[sx]$/, "") : m)).join(" ")} `;
const MOTS = new Map(RAYONS.flatMap(([cle, , , , mots]) => `${MARQUES[cle] ?? ""},${mots}`.split(",").filter((m) => m.trim()).map((m) => [simplifier(m), cle])));

/** Mots de la personne : « kombucha = boissons, truc = maison ». Le rayon se reconnaît à son nom ou à son début. */
export function lireMots(texte, nommer = (n) => n) {
  const mots = new Map();
  for (const bout of String(texte ?? "").split(/[,;\n]/)) {
    const [mot, rayon] = bout.split("=").map(simplifier);
    if (!rayon?.trim() || !mot.trim()) continue;
    const trouve = RAYONS.find(([cle, nom]) => [cle, nom, nommer(nom)].some((n) => simplifier(n).startsWith(rayon.trimEnd())));
    if (trouve) mots.set(mot, trouve[0]);
  }
  return mots;
}

/** Rayon d'un article : les mots de la personne d'abord, puis l'expression la plus longue. À égalité, en français
 *  le premier mot compte (« jus d'orange »), en anglais le dernier (« orange juice »). */
export function rayonDe(article, perso = new Map(), premier = true) {
  const texte = simplifier(article);
  for (const mots of [perso, MOTS]) {
    let mieux = null;
    for (const [mot, cle] of mots) {
      const place = texte.indexOf(mot);
      if (place < 0) continue;
      const taille = mot.trim().split(" ").length;
      if (!mieux || taille > mieux.taille || (taille === mieux.taille && (premier ? place < mieux.place : place > mieux.place))) mieux = { cle, taille, place };
    }
    if (mieux) return mieux.cle;
  }
  return "autres";
}
