// Règles de création de personnage — D&D 5e (Manuel des joueurs, termes de la version française).
// Utilisé par l'assistant de création pas à pas de la table.

const CARACS = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];
const NOMS_CARACS = { FOR: "Force", DEX: "Dextérité", CON: "Constitution", INT: "Intelligence", SAG: "Sagesse", CHA: "Charisme" };
const TABLEAU_STANDARD = [15, 14, 13, 12, 10, 8];

const REGLES = {
  peuples: [
    { id: "humain", nom: "Humain", bonus: { FOR: 1, DEX: 1, CON: 1, INT: 1, SAG: 1, CHA: 1 },
      desc: "Polyvalent et ambitieux. +1 à toutes les caractéristiques.", alignement: null,
      noms: ["Aldric", "Mira", "Tomas", "Elena"] },
    { id: "elfe", nom: "Elfe", bonus: { DEX: 2 },
      desc: "Gracieux et ancien. +2 Dextérité, vision dans le noir, transe au lieu de sommeil.", alignement: "chaotique-bon",
      noms: ["Aelar", "Sylvaë", "Thamior", "Naïlo"],
      sousRaces: [
        { id: "haut-elfe", nom: "Haut-elfe", bonus: { INT: 1 }, desc: "+1 Intelligence, un tour de magie de magicien, une langue de plus." },
        { id: "elfe-bois", nom: "Elfe des bois", bonus: { SAG: 1 }, desc: "+1 Sagesse, plus rapide, se cache facilement dans la nature." },
        { id: "drow", nom: "Elfe noir (drow)", bonus: { CHA: 1 }, desc: "+1 Charisme, vision dans le noir supérieure, magie innée ; sensible au soleil." },
      ] },
    { id: "nain", nom: "Nain", bonus: { CON: 2 },
      desc: "Robuste et tenace. +2 Constitution, résistance au poison, vision dans le noir.", alignement: "loyal-bon",
      noms: ["Brokk", "Hilda", "Torvin", "Gunnlod"],
      sousRaces: [
        { id: "nain-collines", nom: "Nain des collines", bonus: { SAG: 1 }, pvParNiveau: 1, desc: "+1 Sagesse, +1 point de vie par niveau." },
        { id: "nain-montagnes", nom: "Nain des montagnes", bonus: { FOR: 2 }, desc: "+2 Force, maîtrise des armures légères et intermédiaires." },
      ] },
    { id: "halfelin", nom: "Halfelin", bonus: { DEX: 2 },
      desc: "Petit, chanceux et courageux. +2 Dextérité, relance les 1 naturels.", alignement: "loyal-bon",
      noms: ["Perrin", "Rosie", "Milo", "Tilly"],
      sousRaces: [
        { id: "pied-leger", nom: "Pied-léger", bonus: { CHA: 1 }, desc: "+1 Charisme, peut se cacher derrière une créature plus grande." },
        { id: "robuste", nom: "Robuste", bonus: { CON: 1 }, desc: "+1 Constitution, résistance au poison." },
      ] },
    { id: "gnome", nom: "Gnome", bonus: { INT: 2 },
      desc: "Curieux et inventif. +2 Intelligence, résiste à la magie mentale.", alignement: "neutre-bon",
      noms: ["Fizwick", "Nissa", "Boddin", "Elli"],
      sousRaces: [
        { id: "gnome-forets", nom: "Gnome des forêts", bonus: { DEX: 1 }, desc: "+1 Dextérité, illusion mineure, parle aux petits animaux." },
        { id: "gnome-roches", nom: "Gnome des roches", bonus: { CON: 1 }, desc: "+1 Constitution, bricoleur de petits mécanismes." },
      ] },
    { id: "demi-elfe", nom: "Demi-elfe", bonus: { CHA: 2 }, bonusLibres: 2,
      desc: "Entre deux mondes, charismatique. +2 Charisme, +1 à deux autres caractéristiques, deux compétences en plus.", alignement: "chaotique-neutre",
      noms: ["Lorien", "Sariel", "Kael", "Isolde"] },
    { id: "demi-orc", nom: "Demi-orc", bonus: { FOR: 2, CON: 1 },
      desc: "Puissant et endurant. +2 Force, +1 Constitution, se relève une fois à 1 PV.", alignement: "chaotique-neutre",
      noms: ["Grosh", "Ushna", "Thokk", "Varga"] },
    { id: "drakeide", nom: "Drakéide", bonus: { FOR: 2, CHA: 1 },
      desc: "Descendant des dragons. +2 Force, +1 Charisme, souffle draconique.", alignement: "loyal-bon",
      noms: ["Kriv", "Sora", "Arjhan", "Vyrra"], titreSousRace: "Ascendance draconique",
      sousRaces: [
        { id: "noir", nom: "Noir", bonus: {}, desc: "Souffle d'acide (ligne), résistance à l'acide." },
        { id: "bleu", nom: "Bleu", bonus: {}, desc: "Souffle de foudre (ligne), résistance à la foudre." },
        { id: "airain", nom: "Airain", bonus: {}, desc: "Souffle de feu (ligne), résistance au feu." },
        { id: "bronze", nom: "Bronze", bonus: {}, desc: "Souffle de foudre (ligne), résistance à la foudre." },
        { id: "cuivre", nom: "Cuivre", bonus: {}, desc: "Souffle d'acide (ligne), résistance à l'acide." },
        { id: "or", nom: "Or", bonus: {}, desc: "Souffle de feu (cône), résistance au feu." },
        { id: "rouge", nom: "Rouge", bonus: {}, desc: "Souffle de feu (cône), résistance au feu." },
        { id: "argent", nom: "Argent", bonus: {}, desc: "Souffle de froid (cône), résistance au froid." },
        { id: "blanc", nom: "Blanc", bonus: {}, desc: "Souffle de froid (cône), résistance au froid." },
        { id: "vert", nom: "Vert", bonus: {}, desc: "Souffle de poison (cône), résistance au poison." },
      ] },
    { id: "tieffelin", nom: "Tieffelin", bonus: { CHA: 2, INT: 1 },
      desc: "Héritage infernal. +2 Charisme, +1 Intelligence, résistance au feu, magie innée.", alignement: "chaotique-neutre",
      noms: ["Morthos", "Kallista", "Akmen", "Nyx"] },
  ],

  // ordre : caractéristiques à remplir en priorité avec le tableau standard
  classes: [
    { id: "barbare", nom: "Barbare", de: 12, ordre: ["FOR", "CON", "DEX", "SAG", "CHA", "INT"], equipement: [["une hache à deux mains", "une épée à deux mains (arme de guerre de corps à corps)"], ["deux hachettes", "une masse d'armes (arme courante)"]], equipementFixe: "un sac d'explorateur et quatre javelines",
      desc: "Guerrier sauvage porté par sa rage." },
    { id: "barde", nom: "Barde", de: 8, ordre: ["CHA", "DEX", "CON", "SAG", "INT", "FOR"], equipement: [["une rapière", "une épée longue", "une dague de plus (arme courante)"], ["un sac de diplomate", "un sac d'artiste"], ["un luth", "une flûte (autre instrument de musique)"]], equipementFixe: "une armure de cuir et une dague",
      desc: "Artiste dont la musique est magique." },
    { id: "clerc", nom: "Clerc", de: 8, ordre: ["SAG", "CON", "FOR", "DEX", "CHA", "INT"], equipement: [["une masse d'armes", "un marteau de guerre (si ton domaine donne la maîtrise des armes de guerre)"], ["une armure d'écailles", "une armure de cuir", "une cotte de mailles (si ton domaine donne la maîtrise des armures lourdes)"], ["une arbalète légère et 20 carreaux", "une lance (arme courante)"], ["un sac d'ecclésiastique", "un sac d'explorateur"]], equipementFixe: "un bouclier et un symbole sacré",
      desc: "Prêtre qui soigne et combat au nom d'un dieu." },
    { id: "druide", nom: "Druide", de: 8, ordre: ["SAG", "CON", "DEX", "INT", "CHA", "FOR"], equipement: [["un bouclier en bois", "un bâton (arme courante)"], ["un cimeterre", "une serpe (arme courante de corps à corps)"]], equipementFixe: "une armure de cuir, un sac d'explorateur et un focaliseur druidique",
      desc: "Gardien de la nature, peut prendre forme animale." },
    { id: "ensorceleur", nom: "Ensorceleur", de: 6, ordre: ["CHA", "CON", "DEX", "SAG", "INT", "FOR"], equipement: [["une arbalète légère et 20 carreaux", "un bâton (arme courante)"], ["une sacoche à composantes", "un focaliseur arcanique"], ["un sac d'exploration souterraine", "un sac d'explorateur"]], equipementFixe: "deux dagues",
      desc: "Magie innée, coulant dans son sang." },
    { id: "guerrier", nom: "Guerrier", de: 10, ordre: ["FOR", "CON", "DEX", "SAG", "CHA", "INT"], equipement: [["une cotte de mailles", "une armure de cuir, un arc long et 20 flèches"], ["une épée longue et un bouclier", "deux armes de guerre (par exemple deux épées courtes)"], ["une arbalète légère et 20 carreaux", "deux hachettes"], ["un sac d'exploration souterraine", "un sac d'explorateur"]], equipementFixe: "",
      desc: "Maître des armes et des armures." },
    { id: "magicien", nom: "Magicien", de: 6, ordre: ["INT", "CON", "DEX", "SAG", "CHA", "FOR"], equipement: [["un bâton", "une dague"], ["une sacoche à composantes", "un focaliseur arcanique"], ["un sac d'érudit", "un sac d'explorateur"]], equipementFixe: "un grimoire",
      desc: "Érudit des arcanes, grimoire de sorts." },
    { id: "moine", nom: "Moine", de: 8, ordre: ["DEX", "SAG", "CON", "FOR", "INT", "CHA"], equipement: [["une épée courte", "un bâton (arme courante)"], ["un sac d'exploration souterraine", "un sac d'explorateur"]], equipementFixe: "dix fléchettes",
      desc: "Arts martiaux et énergie du ki." },
    { id: "occultiste", nom: "Occultiste", de: 8, ordre: ["CHA", "CON", "DEX", "SAG", "INT", "FOR"], equipement: [["une arbalète légère et 20 carreaux", "un bâton (arme courante)"], ["une sacoche à composantes", "un focaliseur arcanique"], ["un sac d'érudit", "un sac d'exploration souterraine"]], equipementFixe: "une armure de cuir, une arme courante (une serpe) et deux dagues",
      desc: "Pouvoirs tirés d'un pacte avec un être puissant." },
    { id: "paladin", nom: "Paladin", de: 10, ordre: ["FOR", "CHA", "CON", "SAG", "DEX", "INT"], equipement: [["une épée longue et un bouclier", "deux armes de guerre (par exemple une épée longue et un marteau de guerre)"], ["cinq javelines", "une masse d'armes (arme courante de corps à corps)"], ["un sac d'ecclésiastique", "un sac d'explorateur"]], equipementFixe: "une cotte de mailles et un symbole sacré",
      desc: "Chevalier sacré lié par un serment." },
    { id: "rodeur", nom: "Rôdeur", de: 10, ordre: ["DEX", "SAG", "CON", "FOR", "INT", "CHA"], equipement: [["une armure d'écailles", "une armure de cuir"], ["deux épées courtes", "deux hachettes (armes courantes de corps à corps)"], ["un sac d'exploration souterraine", "un sac d'explorateur"]], equipementFixe: "un arc long et un carquois de 20 flèches",
      desc: "Chasseur et pisteur des terres sauvages." },
    { id: "roublard", nom: "Roublard", de: 8, ordre: ["DEX", "CON", "INT", "SAG", "CHA", "FOR"], equipement: [["une rapière", "une épée courte"], ["un arc court et un carquois de 20 flèches", "une épée courte"], ["un sac de cambrioleur", "un sac d'exploration souterraine", "un sac d'explorateur"]], equipementFixe: "une armure de cuir, deux dagues et des outils de voleur",
      desc: "Discret, agile, attaques sournoises." },
  ],

  historiques: [
    { id: "acolyte", nom: "Acolyte", equipement: "un symbole sacré, un livre de prières, 5 bâtons d'encens, des habits de cérémonie, des vêtements communs et 15 po", passes: ["A grandi dans un temple après avoir été abandonné sur ses marches", "A quitté son temple après avoir découvert la corruption d'un grand prêtre", "Cherche une relique sacrée volée à son ordre"],
      desc: "A servi dans un temple.", classes: ["clerc", "paladin", "druide"],
      traits: ["Cite les textes sacrés à tout propos", "Voit des présages partout", "Patient et serein, même face au danger"] },
    { id: "artisan", nom: "Artisan de guilde", equipement: "des outils d'artisan, une lettre de recommandation de la guilde, des vêtements de voyage et 15 po", passes: ["A quitté l'atelier familial pour prouver son talent ailleurs", "Doit rembourser une dette à sa guilde après une commande ratée", "Recherche le secret d'une technique de fabrication perdue"],
      desc: "Membre d'une guilde de métier.", classes: ["magicien", "guerrier"],
      traits: ["Perfectionniste, déteste le travail bâclé", "Juge tout objet à sa fabrication", "Toujours prêt à négocier"] },
    { id: "artiste", nom: "Artiste", equipement: "un instrument de musique, le cadeau d'un admirateur, un costume et 15 po", passes: ["A fui une troupe itinérante après un scandale", "Veut composer la ballade qui le rendra célèbre", "A chanté pour un noble qui le poursuit de sa colère"],
      desc: "Musicien, acteur ou conteur.", classes: ["barde", "ensorceleur", "occultiste"],
      traits: ["Adore être le centre de l'attention", "A une histoire pour chaque occasion", "Change d'humeur comme de chanson"] },
    { id: "charlatan", nom: "Charlatan", equipement: "des vêtements fins, un kit de déguisement, des outils d'escroquerie et 15 po", passes: ["A escroqué la mauvaise personne et doit se faire oublier", "A vendu de faux remèdes de ville en ville", "Cherche à racheter ses fautes, sans trop y croire"],
      desc: "Escroc aux mille visages.", classes: ["roublard", "barde", "occultiste"],
      traits: ["Ment aussi naturellement qu'il respire", "Flatte tout le monde", "Ne résiste jamais à un bon pari"] },
    { id: "criminel", nom: "Criminel", equipement: "un pied-de-biche, des vêtements sombres avec capuche et 15 po", passes: ["A trahi sa bande pour sauver sa peau", "A été chargé d'un dernier coup avant de raccrocher", "A purgé une peine et veut repartir de zéro"],
      desc: "Contacts dans la pègre.", classes: ["roublard", "rodeur"],
      traits: ["Repère toujours la sortie la plus proche", "Ne fait confiance à personne", "Reste calme quand tout dérape"] },
    { id: "enfant-rues", nom: "Enfant des rues", equipement: "un petit couteau, une carte de sa ville natale, une souris apprivoisée, un souvenir de ses parents, des vêtements communs et 10 po", passes: ["A survécu seul dans les ruelles depuis l'âge de six ans", "Recherche le parent qui l'a abandonné", "Doit sa vie à un vieux mendiant qui l'a protégé"],
      desc: "A grandi seul en ville.", classes: ["roublard", "moine"],
      traits: ["Garde toujours de la nourriture en réserve", "Se méfie des gens riches", "Débrouillard en toute situation"] },
    { id: "ermite", nom: "Ermite", equipement: "un étui à parchemins rempli de notes, une couverture d'hiver, des vêtements communs, un kit d'herboriste et 5 po", passes: ["A vécu dix ans dans une grotte et en est sorti avec une révélation", "S'est retiré du monde après une tragédie", "A reçu en rêve une vision qu'il doit comprendre"],
      desc: "A vécu isolé, détient un secret.", classes: ["druide", "moine", "clerc"],
      traits: ["Parle peu, mais toujours avec justesse", "Mal à l'aise en foule", "Fasciné par les mystères du monde"] },
    { id: "heros", nom: "Héros du peuple", equipement: "des outils d'artisan, une pelle, une marmite en fer, des vêtements communs et 10 po", passes: ["A défendu son village contre des pillards", "A tenu tête au seigneur local pour protéger les paysans", "A été désigné par une prophétie qu'il ne comprend pas"],
      desc: "Humble origine, destin héroïque.", classes: ["guerrier", "paladin", "rodeur", "barbare"],
      traits: ["Défend toujours les plus faibles", "Fait confiance trop facilement", "Têtu une fois décidé"] },
    { id: "marin", nom: "Marin", equipement: "un cabillot, 15 m de corde en soie, un porte-bonheur, des vêtements communs et 10 po", passes: ["Seul survivant du naufrage de son navire", "A déserté un équipage de pirates", "Cherche le capitaine qui l'a abandonné sur une île"],
      desc: "Des années en mer.", classes: ["guerrier", "barbare", "rodeur"],
      traits: ["Jure comme un charretier", "Supporte mal la terre ferme", "Toujours une chanson de bord en tête"] },
    { id: "noble", nom: "Noble", equipement: "des vêtements fins, une chevalière, une lettre de noblesse et 25 po", passes: ["Déshérité après un conflit avec sa famille", "Veut restaurer l'honneur d'une maison déchue", "A fui un mariage arrangé"],
      desc: "Rang, richesse et privilèges.", classes: ["paladin", "ensorceleur", "barde"],
      traits: ["Exige d'être traité selon son rang", "Généreux envers ceux qui le servent", "Cache un secret de famille"] },
    { id: "sage", nom: "Sage", equipement: "une bouteille d'encre noire, une plume, un petit couteau, la lettre d'un collègue disparu, des vêtements communs et 10 po", passes: ["Poursuit une énigme qui obsédait son maître disparu", "A été chassé de l'académie pour ses idées interdites", "Écrit une encyclopédie et part vérifier les légendes"],
      desc: "Des années d'études.", classes: ["magicien", "clerc", "occultiste"],
      traits: ["Corrige les erreurs des autres", "Pose mille questions", "Oublie tout quand il lit"] },
    { id: "sauvageon", nom: "Sauvageon", equipement: "un bâton, un piège de chasse, un trophée d'animal, des vêtements de voyage et 10 po", passes: ["Élevé par une tribu nomade loin de toute ville", "A suivi la trace d'une bête légendaire", "Son territoire a été détruit par une menace inconnue"],
      desc: "A grandi loin de la civilisation.", classes: ["barbare", "rodeur", "druide"],
      traits: ["Préfère les animaux aux gens", "Méfiant envers la magie des villes", "Ne tient pas en place"] },
    { id: "soldat", nom: "Soldat", equipement: "un insigne de grade, un trophée pris à un ennemi, un jeu de dés, des vêtements communs et 10 po", passes: ["Seul survivant d'une bataille où toute son unité a péri", "A quitté l'armée après avoir refusé un ordre injuste", "Cherche l'officier qui a trahi son régiment"],
      desc: "Ancien membre d'une armée.", classes: ["guerrier", "paladin", "barbare"],
      traits: ["Obéit aux ordres, en donne volontiers", "Hanté par une ancienne bataille", "Toujours prêt au combat"] },
  ],

  alignements: [
    { id: "loyal-bon", nom: "Loyal bon", desc: "Fait le bien en respectant les règles." },
    { id: "neutre-bon", nom: "Neutre bon", desc: "Fait le bien, sans s'encombrer des lois." },
    { id: "chaotique-bon", nom: "Chaotique bon", desc: "Fait le bien, en suivant sa conscience." },
    { id: "loyal-neutre", nom: "Loyal neutre", desc: "Suit un code ou une loi avant tout." },
    { id: "neutre", nom: "Neutre", desc: "Pragmatique, évite les extrêmes." },
    { id: "chaotique-neutre", nom: "Chaotique neutre", desc: "Libre, suit ses envies." },
    { id: "loyal-mauvais", nom: "Loyal mauvais", desc: "Prend ce qu'il veut, en respectant un code." },
    { id: "neutre-mauvais", nom: "Neutre mauvais", desc: "Égoïste, sans scrupule." },
    { id: "chaotique-mauvais", nom: "Chaotique mauvais", desc: "Violent et imprévisible." },
  ],
};

const trouver = (liste, id) => (liste || []).find(x => x.id === id);
const modificateur = v => Math.floor((v - 10) / 2);
const signe = n => (n >= 0 ? "+" : "") + n;

// Bonus raciaux totaux (peuple + sous-race ; pour le demi-elfe, +1 aux deux caractéristiques les plus utiles à la classe)
function bonusRaciaux(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple);
  if (!peuple) return {};
  const total = { ...peuple.bonus };
  const sr = trouver(peuple.sousRaces, choix.sousRace);
  for (const [c, v] of Object.entries(sr?.bonus || {})) total[c] = (total[c] || 0) + v;
  if (peuple.bonusLibres) {
    const classe = trouver(REGLES.classes, choix.classe);
    const ordre = (classe?.ordre || CARACS).filter(c => !(c in peuple.bonus));
    ordre.slice(0, peuple.bonusLibres).forEach(c => total[c] = (total[c] || 0) + 1);
  }
  return total;
}

// Tableau standard réparti selon la classe, plus les bonus raciaux ; PV de niveau 1
function calculerPersonnage(choix) {
  const classe = trouver(REGLES.classes, choix.classe);
  const peuple = trouver(REGLES.peuples, choix.peuple);
  const sr = trouver(peuple?.sousRaces, choix.sousRace);
  const base = {};
  (classe?.ordre || CARACS).forEach((c, i) => base[c] = TABLEAU_STANDARD[i]);
  const bonus = bonusRaciaux(choix);
  const caracs = {};
  CARACS.forEach(c => caracs[c] = (base[c] || 10) + (bonus[c] || 0));
  const pv = classe ? classe.de + modificateur(caracs.CON) + (sr?.pvParNiveau || 0) : null;
  return { caracs, bonus, pv, de: classe?.de };
}

// Classes conseillées : celles dont les caractéristiques principales profitent des bonus du peuple
function classesConseillees(choix) {
  // Bonus fixes du peuple et de la sous-race (les +1 libres du demi-elfe s'adaptent à toute classe)
  const peuple = trouver(REGLES.peuples, choix.peuple);
  const bonus = { ...(peuple?.bonus || {}) };
  for (const [c, v] of Object.entries(trouver(peuple?.sousRaces, choix.sousRace)?.bonus || {})) bonus[c] = (bonus[c] || 0) + v;
  // ⭐ si la caractéristique principale de la classe reçoit un bonus ; rien si toutes sont égales (humain)
  const valeurs = CARACS.map(c => bonus[c] || 0);
  if (Math.max(...valeurs) === Math.min(...valeurs)) return [];
  return REGLES.classes.filter(c => (bonus[c.ordre[0]] || 0) >= 1).map(c => c.id);
}

// Équipement de départ : choix de classe + équipement fixe de classe + équipement d'historique
function equipementPersonnage(choix) {
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const liste = [];
  (classe?.equipement || []).forEach((opts, k) => { const i = +choix["equip" + k]; if (opts[i]) liste.push(opts[i]); });
  if (classe?.equipementFixe) liste.push(classe.equipementFixe);
  return { classe: liste, historique: hist?.equipement || "" };
}

// Texte complet envoyé au Maître du Jeu
function resumePersonnage(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const align = trouver(REGLES.alignements, choix.alignement);
  const { caracs, pv, de } = calculerPersonnage(choix);
  const peupleTexte = peuple ? (sr ? (peuple.id === "drakeide" ? `Drakéide (ascendance ${sr.nom.toLowerCase()})` : sr.nom) : peuple.nom) : "";
  return `${choix.nom || "Sans nom"} — ${peupleTexte}, ${classe?.nom || ""} niveau 1, historique ${hist?.nom || "?"}, alignement ${align?.nom || "?"}. ` +
    `Caractéristiques (tableau standard + bonus raciaux) : ${CARACS.map(c => `${c} ${caracs[c]} (${signe(modificateur(caracs[c]))})`).join(", ")}. ` +
    `Points de vie niveau 1 : ${pv} (dé de vie d${de}). Trait de caractère : ${choix.trait || "à définir"}. ${choix.passe ? `Son passé : ${choix.passe}. ` : ""}` +
    `Équipement de départ : ${[...equipementPersonnage(choix).classe, equipementPersonnage(choix).historique].filter(Boolean).join(" ; ")}.`;
}

// ---------- Fiche structurée (affichée à l'écran et tenue à jour par le MJ) ----------
const bonusMaitrise = niveau => 2 + Math.floor((Math.max(1, niveau) - 1) / 4);

// Fiche de départ construite à partir des choix de l'assistant ; le MJ complète CA, compétences, sorts…
function ficheDepuisChoix(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const { caracs, pv } = calculerPersonnage(choix);
  const eq = equipementPersonnage(choix);
  const po = +(((eq.historique || "").match(/(\d+)\s*po/) || [])[1] || 0);
  return {
    nom: choix.nom || "Sans nom",
    peuple: sr ? (peuple.id === "drakeide" ? `Drakéide (${sr.nom.toLowerCase()})` : sr.nom) : (peuple?.nom || ""),
    classe: classe?.nom || "", niveau: 1, historique: hist?.nom || "",
    alignement: trouver(REGLES.alignements, choix.alignement)?.nom || "",
    pv, pvMax: pv, ca: null, caracs,
    sauvegardes: [], competences: [], capacites: [], sorts: [], emplacements: "",
    inventaire: [...eq.classe, (eq.historique || "").replace(/\s*et\s*\d+\s*po\s*$/, "")].filter(Boolean),
    po, trait: choix.trait || "", passe: choix.passe || "",
  };
}

// Dé de vie d'une classe à partir de son nom (« Guerrier », « Rôdeur »…)
function deDeVie(nomClasse) {
  const n = (nomClasse || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const c = REGLES.classes.find(k => n.includes(k.nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")));
  return c?.de || 8;
}
