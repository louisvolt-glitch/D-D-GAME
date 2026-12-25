// Règles de création de personnage — D&D 5e (Manuel des joueurs, termes de la version française).
// Utilisé par l'assistant de création pas à pas de la table.

const CARACS = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];
const NOMS_CARACS = { FOR: "Force", DEX: "Dextérité", CON: "Constitution", INT: "Intelligence", SAG: "Sagesse", CHA: "Charisme" };
const TABLEAU_STANDARD = [15, 14, 13, 12, 10, 8];

const REGLES = {
  peuples: [
    { id: "humain", nom: "Humain", bonus: { FOR: 1, DEX: 1, CON: 1, INT: 1, SAG: 1, CHA: 1 },
      desc: "Polyvalent et ambitieux. +1 à toutes les caractéristiques.", alignement: null,
      noms: ["Aldric", "Mira", "Tomas", "Elena", "Gareth", "Liora", "Bran", "Selma"] },
    { id: "elfe", nom: "Elfe", bonus: { DEX: 2 },
      desc: "Gracieux et ancien. +2 Dextérité, vision dans le noir, transe au lieu de sommeil.", alignement: "chaotique-bon",
      noms: ["Aelar", "Sylvaë", "Thamior", "Naïlo", "Erevan", "Lia", "Galinndan", "Shava"],
      sousRaces: [
        { id: "haut-elfe", nom: "Haut-elfe", bonus: { INT: 1 }, desc: "+1 Intelligence, un tour de magie de magicien, une langue de plus." },
        { id: "elfe-bois", nom: "Elfe des bois", bonus: { SAG: 1 }, desc: "+1 Sagesse, plus rapide, se cache facilement dans la nature." },
        { id: "drow", nom: "Elfe noir (drow)", bonus: { CHA: 1 }, desc: "+1 Charisme, vision dans le noir supérieure, magie innée ; sensible au soleil." },
      ] },
    { id: "nain", nom: "Nain", bonus: { CON: 2 },
      desc: "Robuste et tenace. +2 Constitution, résistance au poison, vision dans le noir.", alignement: "loyal-bon",
      noms: ["Brokk", "Hilda", "Torvin", "Gunnlod", "Durgan", "Ingrid", "Baern", "Vistra"],
      sousRaces: [
        { id: "nain-collines", nom: "Nain des collines", bonus: { SAG: 1 }, pvParNiveau: 1, desc: "+1 Sagesse, +1 point de vie par niveau." },
        { id: "nain-montagnes", nom: "Nain des montagnes", bonus: { FOR: 2 }, desc: "+2 Force, maîtrise des armures légères et intermédiaires." },
      ] },
    { id: "halfelin", nom: "Halfelin", bonus: { DEX: 2 },
      desc: "Petit, chanceux et courageux. +2 Dextérité, relance les 1 naturels.", alignement: "loyal-bon",
      noms: ["Perrin", "Rosie", "Milo", "Tilly", "Corrin", "Marigold", "Wendel", "Pétunia"],
      sousRaces: [
        { id: "pied-leger", nom: "Pied-léger", bonus: { CHA: 1 }, desc: "+1 Charisme, peut se cacher derrière une créature plus grande." },
        { id: "robuste", nom: "Robuste", bonus: { CON: 1 }, desc: "+1 Constitution, résistance au poison." },
      ] },
    { id: "gnome", nom: "Gnome", bonus: { INT: 2 },
      desc: "Curieux et inventif. +2 Intelligence, résiste à la magie mentale.", alignement: "neutre-bon",
      noms: ["Fizwick", "Nissa", "Boddin", "Elli", "Zook", "Bimpnotte", "Orryn", "Caramip"],
      sousRaces: [
        { id: "gnome-forets", nom: "Gnome des forêts", bonus: { DEX: 1 }, desc: "+1 Dextérité, illusion mineure, parle aux petits animaux." },
        { id: "gnome-roches", nom: "Gnome des roches", bonus: { CON: 1 }, desc: "+1 Constitution, bricoleur de petits mécanismes." },
      ] },
    { id: "demi-elfe", nom: "Demi-elfe", bonus: { CHA: 2 }, bonusLibres: 2,
      desc: "Entre deux mondes, charismatique. +2 Charisme, +1 à deux autres caractéristiques, deux compétences en plus.", alignement: "chaotique-neutre",
      noms: ["Lorien", "Sariel", "Kael", "Isolde", "Theron", "Aëlys", "Daeron", "Mirel"] },
    { id: "demi-orc", nom: "Demi-orc", bonus: { FOR: 2, CON: 1 },
      desc: "Puissant et endurant. +2 Force, +1 Constitution, se relève une fois à 1 PV.", alignement: "chaotique-neutre",
      noms: ["Grosh", "Ushna", "Thokk", "Varga", "Dench", "Shautha", "Krusk", "Engong"] },
    { id: "drakeide", nom: "Drakéide", bonus: { FOR: 2, CHA: 1 },
      desc: "Descendant des dragons. +2 Force, +1 Charisme, souffle draconique.", alignement: "loyal-bon",
      noms: ["Kriv", "Sora", "Arjhan", "Vyrra", "Medrash", "Kava", "Torinn", "Farideh"], titreSousRace: "Ascendance draconique",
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
      noms: ["Morthos", "Kallista", "Akmen", "Nyx", "Skamos", "Orianna", "Leucis", "Rieta"] },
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
  const sr = trouver(peuple.sousRaces, choix.sousRace);
  const fixes = sr?.remplaceBonus ? {} : { ...peuple.bonus };
  const total = { ...fixes };
  for (const [c, v] of Object.entries(sr?.bonus || {})) total[c] = (total[c] || 0) + v;
  const nLibres = sr?.bonusLibres || peuple.bonusLibres || 0;
  if (nLibres) {
    // Choisis par le joueur (libre0, libre1) ; sinon les caractéristiques les plus utiles à la classe
    const classe = trouver(REGLES.classes, choix.classe);
    const choisis = [...new Set(Array.from({ length: nLibres }, (_, k) => choix["libre" + k]).filter(c => CARACS.includes(c) && !(c in fixes)))];
    const ordre = (classe?.ordre || CARACS).filter(c => !(c in fixes) && !choisis.includes(c));
    [...choisis, ...ordre].slice(0, nLibres).forEach(c => total[c] = (total[c] || 0) + 1);
  }
  return total;
}

// Valeurs de base selon la méthode choisie : répartition conseillée, répartition libre du tableau standard, ou 4d6
function valeursDeBase(choix) {
  const classe = trouver(REGLES.classes, choix.classe);
  const methode = choix.caracMethode || "conseil";
  if (methode === "conseil" || methode === "alternatif" || !["manuel", "des"].includes(methode)) {
    const ordre = (methode === "alternatif" && classe?.ordreAlternatif?.ordre) || classe?.ordre || CARACS;
    return { base: Object.fromEntries(ordre.map((c, i) => [c, TABLEAU_STANDARD[i]])), valeurs: TABLEAU_STANDARD };
  }
  const valeurs = methode === "des" && choix.tirage?.length === 6 ? [...choix.tirage].sort((a, b) => b - a) : TABLEAU_STANDARD;
  const base = {}, restantes = [];
  valeurs.forEach((v, k) => { const c = choix["carac" + k]; if (k < 5 && CARACS.includes(c) && !(c in base)) base[c] = v; else restantes.push(v); });
  // Caractéristiques pas encore placées : les valeurs restantes, dans l'ordre conseillé pour la classe
  (classe?.ordre || CARACS).filter(c => !(c in base)).forEach((c, i) => base[c] = restantes[i]);
  return { base, valeurs };
}
// 4d6, on garde les trois meilleurs, six fois
function lancerCaracteristiques() {
  return Array.from({ length: 6 }, () => {
    const des = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => b - a);
    return { total: des[0] + des[1] + des[2], des };
  });
}
function calculerPersonnage(choix) {
  const classe = trouver(REGLES.classes, choix.classe);
  const peuple = trouver(REGLES.peuples, choix.peuple);
  const sr = trouver(peuple?.sousRaces, choix.sousRace);
  const { base } = valeursDeBase(choix);
  const bonus = bonusRaciaux(choix);
  const caracs = {};
  CARACS.forEach(c => caracs[c] = (base[c] || 10) + (bonus[c] || 0));
  const pvParNiveau = (sr?.pvParNiveau || 0) + (sousClasse(choix)?.pvParNiveau || 0);
  const pv = classe ? classe.de + modificateur(caracs.CON) + pvParNiveau : null;
  return { caracs, bonus, pv, de: classe?.de, pvParNiveau };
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
// Ce que contiennent les paquetages et à quoi servent les objets de départ (affiché au moment du choix et sur la fiche)
const DESC_OBJETS = [
  [/sac d['’]explorateur/i, "Pour voyager dans la nature", "sac à dos, sac de couchage, gamelle, boîte à amadou, 10 torches, 10 jours de rations, gourde, 15 m de corde"],
  [/sac d['’]exploration souterraine/i, "Pour les donjons et les grottes", "sac à dos, pied-de-biche, marteau, 10 pitons, 10 torches, boîte à amadou, 10 jours de rations, gourde, 15 m de corde"],
  [/sac de cambrioleur/i, "Pour entrer sans se faire voir", "sac à dos, 1 000 billes, ficelle, clochette, 5 bougies, pied-de-biche, marteau, 10 pitons, lanterne à capote, huile, 5 jours de rations, amadou, gourde, 15 m de corde"],
  [/sac de diplomate/i, "Pour négocier avec les gens importants", "coffre, étuis à parchemins, beaux vêtements, encre, plume, papier, lampe, huile, parfum, cire à cacheter, savon"],
  [/sac d['’]artiste/i, "Pour donner des spectacles", "sac à dos, sac de couchage, 2 costumes, 5 bougies, 5 jours de rations, gourde, kit de déguisement"],
  [/sac d['’]eccl[ée]siastique/i, "Pour prier et célébrer des rites", "sac à dos, couverture, 10 bougies, amadou, boîte à aumônes, encens, encensoir, habits de cérémonie, 2 jours de rations, gourde"],
  [/sac d['’][ée]rudit/i, "Pour étudier et prendre des notes", "sac à dos, livre savant, encre, plume, 10 parchemins, petit sac de sable, petit couteau"],
  [/sacoche à composantes/i, "Pour lancer ses sorts", "petite bourse avec les ingrédients des sorts (plumes, poudres, herbes…) ; remplace ceux qui ne coûtent rien"],
  [/focaliseur arcanique/i, "Pour lancer ses sorts", "cristal, orbe, baguette ou bâton qui canalise la magie ; remplace la sacoche à composantes, même effet en jeu"],
  [/focaliseur druidique/i, "Pour lancer ses sorts", "branche de gui, totem ou bâton de bois sacré qui canalise la magie de la nature"],
  [/symbole sacr[ée]/i, "Pour lancer ses sorts", "emblème de son dieu ; il sert à prier et à canaliser la magie divine"],
  [/outils de voleur/i, "Pour crocheter", "crochets, lime, petit miroir et pinces : ouvrent les serrures et désamorcent les pièges"],
  [/grimoire/i, "Le livre du magicien", "il contient tous ses sorts ; il peut en recopier de nouveaux trouvés en chemin"],
  [/\bluth\b|\bfl[ûu]te\b|instrument de musique/i, "Instrument de musique", "le barde s'en sert aussi pour canaliser ses sorts"],
];
// Prix officiels (SRD 5.1), en pièces de cuivre : 1 po = 10 pa = 100 pc. [nom, prix, lot] : lot = nombre d'unités vendues à ce prix
// Mots des noms : au singulier, sans accents (voir lireObjet) ; plusieurs noms possibles séparés par « | »
const PRIX = (() => {
  const L = (u, t) => t.split(";").map(x => { const [n, p, lot] = x.split("="); return [n.trim(), Math.round(+p * u), +lot || 1]; });
  return [
    // armes
    ...L(100, "dague=2;hachette=5;javeline=0.5;marteau leger=2;masse d'arme=5;serpe=1;arbalete legere=25;arc court=25;hache d'arme|hache=10;fleau=10;coutille=20;hache a deux main|grande hache=30;epee a deux main|espadon=50;hallebarde=20;lance d'arcon=10;epee longue=15;maillet d'arme|maillet=10;morgenstern=15;pique=5;rapiere=25;cimeterre=25;epee courte=10;trident=5;pic de guerre=5;marteau de guerre=15;fouet=2;sarbacane=10;arbalete de poing=75;arbalete lourde=50;arc long=50;filet=1;gourdin=0.1;massue=0.2;fronde=0.1;baton=0.2;flechette=0.05;lance=1;fleche=1=20;carreau|carreau d'arbalete=1=20;bille de fronde=0.04=20;carquois=1"),
    // armures
    ...L(100, "armure matelassee=5;armure de cuir cloute|cuir cloute=45;armure de cuir=10;armure de peau|peau=10;chemise de maille=50;armure d'ecaille=50;cuirasse=400;demi-plate|armure demi-plate=750;broigne=30;cotte de maille=75;clibanion=200;armure de plate|harnoi|armure de plaque=1500;bouclier=10"),
    // matériel
    ...L(100, "potion de soin|potion de guerison=50;fiole d'acide|acide=25;feu gregeoi=50;feu d'alchimiste=50;antitoxine=50;eau benite=25;poison de base=100;corde en chanvre|corde de chanvre|corde=1;corde en soie|corde de soie=10;torche=0.01;ration|ration de voyage|jour de ration=0.5;lanterne a capuchon|lanterne a capote|lanterne=5;lanterne sourde=10;huile|flasque d'huile|fiole d'huile=0.1;lampe=0.5;bougie=0.01;sac de couchage=1;sac a dos=2;sac=0.01;gourde|outre=0.2;couverture=0.5;grappin=2;pied-de-biche=2;kit d'escalade=25;trousse de soin|kit de soin=5;outil de voleur=25;tente=2;piton=0.05;chaine=5;menotte=2;miroir=5;loupe=100;longue-vue=1000;livre=25;grimoire=50;parchemin vierge|feuille de parchemin=0.1;encre=10;plume=0.02;symbole sacre=5;focaliseur arcanique=10;focaliseur druidique=1;sacoche a composante=25;boite a amadou=0.5;echelle=0.1;belier portatif=4;parfum=5;piege de chasse=5;sac de bille=1;chausse-trappe=1=20;cadena=10;kit de deguisement=25;kit d'herboriste=5;kit d'empoisonneur=50;outil d'artisan=10;instrument de musique=20;luth=35;flute=2;savon=0.02;marteau=1;pelle=2;pioche=2;tonneau=2;seau=0.05;coffre=5;clochette=1;sifflet=0.05;chevaliere=5;robe=1;vetement commun=0.5;vetement de voyage=2;vetement fin=15;costume=5"),
    // paquetages
    ...L(100, "sac de cambrioleur=16;sac de diplomate=39;sac d'exploration souterraine=12;sac d'artiste=40;sac d'explorateur=10;sac d'ecclesiastique=19;sac d'erudit=40"),
    // montures et véhicules
    ...L(100, "cheval de selle|cheval=75;cheval de trait=50;cheval de guerre=400;poney=30;ane|mule=8;chameau=50;molosse|mastiff=25;charrette=15;chariot=35;barque=50;selle=10;fourrage=0.05"),
    // auberge et services (s = service : rien à mettre dans le sac)
    ...L(100, "chope de biere|biere|chope=0.04;pichet de biere=0.2;pichet de vin|vin=0.2;verre de vin=0.05;bouteille de vin|vin fin=10;pain=0.02;fromage=0.1;repa|repa modeste=0.3;repa confortable=0.5;banquet=10;chambre|chambre modeste|nuit a l'auberge|nuit=0.5;chambre pauvre|dortoir=0.1;chambre confortable=0.8;chambre riche=2;ecurie=0.5;mercenaire=2;messager=0.02;bain=0.05").map(x => [...x, "s"]),
  ].flatMap(([noms, p, lot, s]) => noms.split("|").map(n => ({ n, p, lot, s: !!s }))).sort((a, b) => b.n.length - a.n.length);
})();
// Prix officiel d'un objet nommé par le joueur ou par une fiche (objet magique « +1 » : pas de prix fixe)
const motsSing = x => String(x).split(/\s+/).map(w => w.length > 3 ? w.replace(/[sx]$/, "") : w).join(" ");
function prixObjet(nom) {
  if (/\+\s*\d/.test(nom)) return null;
  const t = lireObjet(nom).nom.replace(/\s+de \d+ m$/, "");
  return PRIX.find(x => x.n === t) || PRIX.find(x => x.n.length > 5 && t.startsWith(x.n + " ") && !/\b(magique|argent|or|adamantium|mithral|enchante|sacre|elfique|naine?)\b/.test(t.slice(x.n.length))) || null;
}
// Objets du tableau des prix cités dans une phrase (le plus long nom gagne : « corde en soie » avant « corde »)
function prixCites(texte) {
  let t = ` ${motsSing(sansAccentsMJ(texte).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9'+-]+/g, " "))} `; const res = [];
  for (const x of PRIX) for (const sep of [" ", "'"]) { const k = t.indexOf(sep + x.n + " "); if (k < 0) continue; res.push({ ...x, k }); t = t.slice(0, k + 1) + "#".repeat(x.n.length) + t.slice(k + 1 + x.n.length); break; }
  return res.sort((a, b) => a.k - b.k);
}
const sacDe = t => DESC_OBJETS.find(([re, , contenu]) => re.test(t) && /sac d/i.test(re.source) && contenu) || null;
// Explication courte d'un choix d'équipement : paquetage, arme (dés et particularités), armure (CA)
function descObjet(texte) {
  const morceaux = [], propres = { finesse: "se manie avec la Dextérité ou la Force", lancer: "peut se lancer", legere: "légère (une dans chaque main)", polyvalente: "", lourde: "", allonge: "touche à 3 m", "deux mains": "à deux mains", munitions: "à distance", chargement: "un seul tir par action" };
  const o = DESC_OBJETS.find(([re]) => re.test(texte));
  if (o) morceaux.push(`${o[1]} : ${o[2]}.`);
  else {
    const t = sansAccentsRegles(texte).replace(/[’']/g, "'"), a = ARMURES.find(x => x.re.test(t));
    if (a) morceaux.push(`${a.nom} : CA ${a.base}${a.dexMax >= 9 ? " + Dextérité" : a.dexMax > 0 ? ` + Dextérité (${a.dexMax} au maximum)` : ""}, armure ${({ legere: "légère", intermediaire: "intermédiaire", lourde: "lourde" })[a.categorie] || a.categorie}${ARMURES_BRUYANTES.test(sansAccentsRegles(a.nom)) ? ", bruyante (gêne pour se cacher)" : ""}.`);
    const vues = new Set();
    for (const p of texte.split(/,|\bet\b|[()]|\bou\b/)) {
      const nu = p.replace(/([a-zà-ÿ]{3,})s\b/gi, "$1"), ar = armeDans(p) || armeDans(nu);
      if (!ar || vues.has(ar.nom)) continue;
      vues.add(ar.nom);
      const infos = Object.entries(propres).filter(([k, v]) => v && sansAccentsRegles(ar.props).includes(k)).map(x => x[1]);
      morceaux.push(`${ar.nom} : ${ar.de} dégâts ${ar.type}${ar.polyvalent ? ` (${ar.polyvalent} à deux mains)` : ""}${infos.length ? `, ${[...new Set(infos)].join(", ")}` : ""}.`);
    }
    if (/\bbouclier\b/.test(t)) morceaux.push("Bouclier : +2 à la CA, occupe une main.");
  }
  return morceaux.join(" ");
}
function equipementPersonnage(choix) {
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const liste = [];
  (classe?.equipement || []).forEach((opts, k) => { const i = +choix["equip" + k]; if (opts[i]) liste.push(opts[i]); });
  if (classe?.equipementFixe) liste.push(classe.equipementFixe);
  return { classe: liste, historique: hist?.equipement || "" };
}

// Choix d'une série de questions (« comp0 », « comp1 »…)
const choixSerie = (choix, prefixe, n) => Array.from({ length: n }, (_, k) => choix[prefixe + k]).filter(Boolean);
function competencesPersonnage(choix) { return [...new Set([...competencesFixes(choix), ...choixSerie(choix, "comp", planCompetences(choix).length)])]; }
function languesPersonnage(choix) { return [...new Set([...languesFixes(choix), ...choixSerie(choix, "langue", planLangues(choix).length)])]; }
function sortsPersonnage(choix) {
  const fixes = sortsFixes(choix), tours = choixSerie(choix, "tour", planTours(choix).length), sorts = choixSerie(choix, "sort", planSorts(choix).length);
  return { tours: [...new Set([...tours, ...fixes.filter(x => TOURS_TOUS.has(x))])], sorts: [...new Set([...sorts, ...fixes.filter(x => !TOURS_TOUS.has(x))])] };
}
let TOURS_TOUS = new Set();   // rempli plus bas, avec les listes de tours de magie

// Texte complet envoyé au Maître du Jeu
function resumePersonnage(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const align = trouver(REGLES.alignements, choix.alignement), sc = sousClasse(choix);
  const { caracs, pv, de } = calculerPersonnage(choix);
  const f = ficheDepuisChoix(choix);
  const peupleTexte = peuple ? (sr ? (peuple.id === "drakeide" ? `Drakéide (ascendance ${sr.nom.toLowerCase()})` : sr.nom) : peuple.nom) : "";
  const methode = { manuel: "tableau standard réparti par le joueur", des: "4d6 lancés par le joueur" }[choix.caracMethode] || "tableau standard";
  return `${choix.nom || "Sans nom"} — ${peupleTexte}, ${classe?.nom || ""}${sc ? ` (${sc.nom}${choix.ancetre ? `, ancêtre ${choix.ancetre}` : ""})` : ""} niveau 1, historique ${hist?.nom || "?"}, alignement ${align?.nom || "?"}. ` +
    `Caractéristiques (${methode}, bonus raciaux compris) : ${CARACS.map(c => `${c} ${caracs[c]} (${signe(modificateur(caracs[c]))})`).join(", ")}. ` +
    `Points de vie niveau 1 : ${pv} (dé de vie d${de}). Classe d'armure : ${f.ca}. Sauvegardes : ${f.sauvegardes.join(", ")}. Compétences : ${f.competences.join(", ")}. ` +
    `Langues : ${f.langues.join(", ")}. ${f.sorts.length ? `Sorts choisis par le joueur : ${f.sorts.map(x => x.split(" — ")[0]).join(", ")} (emplacements : ${f.emplacements}). ` : ""}` +
    `${choix.don ? `Don : ${choix.don} (le joueur l'a choisi ; applique ses effets). ` : ""}${apparenceChoix(choix) ? `Apparence : ${apparenceChoix(choix)}. ` : ""}Trait de caractère : ${choix.trait || "à définir"}. ${choix.passe ? `Son passé : ${choix.passe}. ` : ""}` +
    `Équipement de départ : ${[...equipementPersonnage(choix).classe, equipementPersonnage(choix).historique].filter(Boolean).join(" ; ")}.`;
}

// ---------- Fiche structurée (affichée à l'écran et tenue à jour par le MJ) ----------
const bonusMaitrise = niveau => 2 + Math.floor((Math.max(1, niveau) - 1) / 4);

// Fiche de départ construite à partir des choix de l'assistant ; le MJ complète CA, compétences, sorts…
function ficheDepuisChoix(choix) {
  const f = ficheDepuisChoixBrute(choix);
  normaliserEmplacements(f, true);
  f.sens = sensDePeuple(f.peuple); f.resistances = resistancesDePeuple(f.peuple); f.pvTemp = 0; f.epuisement = 0;
  // Le personnage porte l'armure et le bouclier de son équipement de départ
  delete f.armurePortee;
  f.armurePortee = armurePortee(f)?.nom || ""; f.bouclier = !!bouclierPorte(f);
  f.classes = f.classes?.length ? f.classes : classesDeFiche(f);
  f.ca = caDepuisFiche(f) ?? f.ca;            // avec le style Défense, la lignée draconique…
  return f;
}
function ficheDepuisChoixBrute(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const classe = trouver(REGLES.classes, choix.classe), hist = trouver(REGLES.historiques, choix.historique);
  const { caracs, pv } = calculerPersonnage(choix);
  const eq = equipementPersonnage(choix), sc = sousClasse(choix);
  const maitrise = 2, comps = competencesPersonnage(choix);
  const expertise = [...(sc?.competences?.expertise ? choixSerie(choix, "comp", planCompetences(choix).length).slice(-sc.competences.nombre) : []),
    ...[choix.expertise0, choix.expertise1].filter(x => x && x in COMP_CARAC)];
  const bonusComp = c => modificateur(caracs[COMP_CARAC[c]]) + maitrise * (expertise.includes(c) ? 2 : 1);
  const { tours, sorts } = sortsPersonnage(choix);
  const decrire = (x, type) => `${x}${type ? ` (${type})` : ""}${DESC_SORTS[x] ? ` — ${DESC_SORTS[x]}` : ""}`;
  const toujours = sc?.sorts || [];
  const choisisSorts = choixSerie(choix, "sort", planSorts(choix).length);
  const don = choix.don ? DONS.find(x => x.nom === choix.don) : null;
  const style = choix.style ? STYLES_COMBAT.find(x => x.nom === choix.style) : null;
  // Capacités du niveau 1 tirées du SRD (classe et, si elle y figure, sous-classe)
  const capacitesN1 = classe ? capacitesAuNiveau(classe.id, 1, sc?.nom)
    .filter(c => !/^(style de combat|expertise|domaine divin|origine magique|protecteur d.outre-monde)$/i.test(sansAccentsRegles(c.nom).replace(/[’']/g, "'")))
    .map(resumeCapacite) : [];
  const po = +(((eq.historique || "").match(/(\d+)\s*po/) || [])[1] || 0);
  return {
    nom: choix.nom || "Sans nom",
    peuple: sr ? (peuple.id === "drakeide" ? `Drakéide (${sr.nom.toLowerCase()})` : sr.nom) : (peuple?.nom || ""),
    classe: classe?.nom || "", sousClasse: sc ? `${sc.nom}${choix.ancetre ? ` (ancêtre ${choix.ancetre})` : ""}` : "", niveau: 1, historique: hist?.nom || "",
    alignement: trouver(REGLES.alignements, choix.alignement)?.nom || "",
    pv, pvMax: pv, desVie: classe ? `1/1 d${classe.de}` : "", ca: classe ? calculerCA(choix, caracs) : null, caracs,
    sauvegardes: (classe?.sauvegardes || []).map(c => `${NOMS_CARACS[c]} ${signe(modificateur(caracs[c]) + maitrise)}`),
    competences: comps.sort((a, b) => a.localeCompare(b, "fr")).map(c => `${c} ${signe(bonusComp(c))}${expertise.includes(c) ? " (expertise)" : ""}`),
    perceptionPassive: 10 + (comps.includes("Perception") ? bonusComp("Perception") : modificateur(caracs.SAG)),
    langues: languesPersonnage(choix),
    capacites: [...capacitesN1, style ? `Style de combat — ${style.nom} : ${style.desc}` : "", hist?.capacite ? `Historique — ${hist.capacite}` : "", sc ? `${sc.nom} — ${sc.desc}` : "", don ? `Don — ${don.nom} : ${don.desc}` : "",
      choix.expertise0 ? `Expertise — bonus de maîtrise doublé pour : ${[choix.expertise0, choix.expertise1].filter(Boolean).join(", ")}` : ""].filter(Boolean),
    attaquesParAction: 1,
    sorts: [...tours.map(x => decrire(x, "tour de magie")), ...sorts.map(x => decrire(x, toujours.includes(x) ? "toujours préparé" : ""))],
    ...(classe?.magie?.prepares || classe?.magie?.grimoire ? { sortsPrepares: classe.magie.grimoire
      ? choisisSorts.slice(0, Math.max(1, modificateur(caracs.INT) + 1)) : choisisSorts } : {}),
    classes: classe ? [{ id: classe.id, nom: classe.nom, niveau: 1 }] : [],
    emplacements: classe?.magie?.emplacements || "",
    inspiration: false,
    inventaire: [...eq.classe, (eq.historique || "").replace(/\s*et\s*\d+\s*po\s*$/, "")].filter(Boolean),
    po, trait: choix.trait || "", passe: choix.passe || "",
    ...(choix.portrait ? { portrait: choix.portrait } : {}), ...(choix.apparence ? { apparence: choix.apparence } : {}),
  };
}

// Dé de vie d'une classe à partir de son nom (« Guerrier », « Rôdeur »…)
function deDeVie(nomClasse) {
  const n = (nomClasse || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const c = REGLES.classes.find(k => n.includes(k.nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")));
  return c?.de || 8;
}

// ================= Compétences, sauvegardes, langues (Manuel des joueurs) =================
const COMP_CARAC = {
  "Acrobaties": "DEX", "Arcanes": "INT", "Athlétisme": "FOR", "Discrétion": "DEX", "Dressage": "SAG", "Escamotage": "DEX",
  "Histoire": "INT", "Intimidation": "CHA", "Intuition": "SAG", "Investigation": "INT", "Médecine": "SAG", "Nature": "INT",
  "Perception": "SAG", "Persuasion": "CHA", "Religion": "INT", "Représentation": "CHA", "Survie": "SAG", "Tromperie": "CHA",
};
const TOUTES_COMPETENCES = Object.keys(COMP_CARAC);
const DESC_COMPETENCES = {
  "Acrobaties": "garder l'équilibre, faire des cabrioles", "Arcanes": "connaître la magie et ses symboles", "Athlétisme": "grimper, sauter, nager, lutter",
  "Discrétion": "se cacher, passer sans bruit", "Dressage": "calmer et guider les animaux", "Escamotage": "pickpocket, tours de passe-passe",
  "Histoire": "connaître les royaumes, les guerres, les légendes", "Intimidation": "faire peur pour obtenir ce qu'on veut", "Intuition": "deviner les intentions, repérer un mensonge",
  "Investigation": "chercher des indices, déduire", "Médecine": "soigner, stabiliser un mourant", "Nature": "connaître les plantes, les bêtes, le climat",
  "Perception": "repérer un danger, entendre un bruit", "Persuasion": "convaincre avec diplomatie", "Religion": "connaître les dieux, les rites, les morts-vivants",
  "Représentation": "chanter, jouer, divertir", "Survie": "pister, chasser, s'orienter", "Tromperie": "mentir, bluffer, se déguiser",
};
const LANGUES = ["Commun", "Elfique", "Géant", "Gnome", "Gobelin", "Halfelin", "Nain", "Orc", "Abyssal", "Céleste", "Commun des profondeurs", "Draconique", "Infernal", "Primordial", "Profond", "Sylvestre"];
const DESC_LANGUES = { "Elfique": "elfes", "Géant": "géants, ogres", "Gnome": "gnomes", "Gobelin": "gobelins, hobgobelins", "Halfelin": "halfelins", "Nain": "nains",
  "Orc": "orcs", "Abyssal": "démons", "Céleste": "anges, célestes", "Commun des profondeurs": "marchands de l'Outreterre", "Draconique": "dragons, kobolds, magie",
  "Infernal": "diables", "Primordial": "élémentaires", "Profond": "aberrations", "Sylvestre": "fées, dryades" };

// Peuples : langues, compétences de peuple, sorts innés
Object.entries({
  humain: { langues: ["Commun"], languesLibres: 1 },
  elfe: { langues: ["Commun", "Elfique"], competences: ["Perception"] },
  nain: { langues: ["Commun", "Nain"] },
  halfelin: { langues: ["Commun", "Halfelin"] },
  gnome: { langues: ["Commun", "Gnome"] },
  "demi-elfe": { langues: ["Commun", "Elfique"], languesLibres: 1, competencesLibres: 2 },
  "demi-orc": { langues: ["Commun", "Orc"], competences: ["Intimidation"] },
  drakeide: { langues: ["Commun", "Draconique"] },
  tieffelin: { langues: ["Commun", "Infernal"], sorts: ["Thaumaturgie"] },
}).forEach(([id, v]) => Object.assign(trouver(REGLES.peuples, id), v));
Object.assign(trouver(trouver(REGLES.peuples, "elfe").sousRaces, "haut-elfe"), { languesLibres: 1, tourMagicien: 1 });
Object.assign(trouver(trouver(REGLES.peuples, "elfe").sousRaces, "drow"), { sorts: ["Lumières dansantes"] });
Object.assign(trouver(trouver(REGLES.peuples, "gnome").sousRaces, "gnome-forets"), { sorts: ["Illusion mineure"] });

// Historiques : compétences, langues, capacité
Object.entries({
  acolyte: { competences: ["Intuition", "Religion"], langues: 2, capacite: "Abri du fidèle : le temple et les fidèles de sa foi l'hébergent et le soignent gratuitement." },
  artisan: { competences: ["Intuition", "Persuasion"], langues: 1, capacite: "Membre de guilde : la guilde l'héberge, le défend et lui ouvre ses contacts." },
  artiste: { competences: ["Acrobaties", "Représentation"], capacite: "À la demande du public : trouve toujours un lieu où se produire, contre le gîte et le couvert." },
  charlatan: { competences: ["Escamotage", "Tromperie"], capacite: "Fausse identité : possède une seconde identité, avec papiers et contacts." },
  criminel: { competences: ["Discrétion", "Tromperie"], capacite: "Contact criminel : connaît quelqu'un qui relaie ses messages dans le milieu." },
  "enfant-rues": { competences: ["Discrétion", "Escamotage"], capacite: "Secrets de la ville : connaît les passages secrets et se déplace deux fois plus vite en ville." },
  ermite: { competences: ["Médecine", "Religion"], langues: 1, capacite: "Découverte : sa retraite lui a révélé un secret important, à découvrir avec le MJ." },
  heros: { competences: ["Dressage", "Survie"], capacite: "Hospitalité rustique : les gens du peuple le cachent et l'hébergent." },
  marin: { competences: ["Athlétisme", "Perception"], capacite: "Passage de navire : obtient un passage gratuit sur un navire pour lui et ses compagnons." },
  noble: { competences: ["Histoire", "Persuasion"], langues: 1, capacite: "Position privilégiée : bien accueilli dans la haute société, reçu par les nobles." },
  sage: { competences: ["Arcanes", "Histoire"], langues: 2, capacite: "Chercheur : sait où et auprès de qui trouver une information." },
  sauvageon: { competences: ["Athlétisme", "Survie"], langues: 1, capacite: "Voyageur : se souvient des lieux et trouve toujours de quoi nourrir le groupe dans la nature." },
  soldat: { competences: ["Athlétisme", "Intimidation"], capacite: "Grade militaire : les soldats de son ancienne armée le respectent et l'aident." },
}).forEach(([id, v]) => Object.assign(trouver(REGLES.historiques, id), v));

// ================= Sorts de niveau 0 (tours de magie) et 1 =================
const DESC_SORTS = {
  "Amis": "avantage pour charmer une personne une minute", "Aspersion acide": "bulle d'acide sur une ou deux cibles", "Assistance": "+1d4 à un test d'un allié",
  "Bouffée de poison": "nuage toxique à bout portant", "Contact glacial": "main spectrale, empêche de se soigner", "Coup au but": "avantage sur sa prochaine attaque",
  "Décharge occulte": "rayon d'énergie, le meilleur tour d'attaque", "Druidisme": "petits effets naturels (prédire la météo, faire éclore une fleur)",
  "Épargner les mourants": "stabilise une créature à 0 PV", "Flamme sacrée": "flamme divine, la cible doit esquiver", "Flammes": "flamme dans la main, éclaire ou se lance",
  "Fouet épineux": "liane qui frappe et attire la cible", "Gourdin magique": "bâton ou gourdin magique qui frappe avec la Sagesse", "Illusion mineure": "un son ou une image immobile",
  "Lumière": "un objet brille comme une torche", "Lumières dansantes": "jusqu'à quatre lumières mobiles", "Main du mage": "main spectrale qui manipule des objets à distance",
  "Message": "chuchoter un message à distance", "Moquerie cruelle": "insulte magique qui blesse et gêne la cible", "Poigne électrique": "décharge au contact, empêche les réactions",
  "Prestidigitation": "petits tours de magie (nettoyer, chauffer, étincelles)", "Rayon de givre": "rayon glacé qui ralentit", "Réparation": "répare un objet cassé",
  "Résistance": "+1d4 à un jet de sauvegarde d'un allié", "Thaumaturgie": "voix tonitruante, tremblements, flammes qui vacillent", "Trait de feu": "trait de feu à distance, gros dégâts",
  "Protection contre les armes": "résistance aux coups d'armes jusqu'à ton prochain tour",
  "Alarme": "alerte si quelqu'un entre dans une zone", "Amitié avec les animaux": "charme une bête", "Appel de familier": "un esprit animal qui t'aide et explore",
  "Armure d'Agathys": "PV temporaires et froid contre qui te frappe", "Armure du mage": "CA 13 + Dextérité sans armure pendant 8 heures", "Baies nourricières": "dix baies qui soignent et nourrissent",
  "Bénédiction": "+1d4 aux attaques et sauvegardes de trois alliés", "Blessure": "toucher nécrotique très puissant", "Bouclier": "réaction : +5 à la CA contre une attaque",
  "Bouclier de la foi": "+2 à la CA d'une créature", "Bras d'Hadar": "tentacules sombres autour de toi", "Charme-personne": "une personne te considère comme un ami",
  "Communication avec les animaux": "parler avec les bêtes", "Compréhension des langues": "comprendre toute langue parlée ou écrite", "Couleurs dansantes": "aveugle plusieurs créatures",
  "Création ou destruction d'eau": "fait apparaître ou disparaître de l'eau", "Déguisement": "changer d'apparence par illusion", "Détection de la magie": "sentir la magie autour de soi",
  "Détection du mal et du bien": "sentir morts-vivants, fiélons, célestes", "Détection du poison et des maladies": "repérer poisons et maladies", "Disque flottant de Tenser": "disque qui porte une charge",
  "Éclair traçant": "trait de lumière ; la prochaine attaque contre la cible a l'avantage", "Enchevêtrement": "plantes qui immobilisent dans une zone", "Faveur divine": "+1d4 dégâts radiants à tes coups",
  "Feuille morte": "réaction : ralentit une chute", "Fléau": "−1d4 aux attaques et sauvegardes de trois ennemis", "Fou rire de Tasha": "la cible tombe à terre de rire",
  "Graisse": "sol glissant qui fait tomber", "Grande foulée": "+3 m de vitesse pendant une heure", "Héroïsme": "immunité à la peur et PV temporaires",
  "Identification": "connaître les pouvoirs d'un objet magique", "Image silencieuse": "illusion visuelle mobile", "Injonction": "un ordre d'un mot que la cible doit suivre",
  "Lueurs féeriques": "révèle les invisibles ; avantage pour les toucher", "Maléfice": "dégâts en plus et désavantage sur une caractéristique", "Mains brûlantes": "cône de flammes à courte portée",
  "Mot de guérison": "soin à distance, en action bonus", "Murmures dissonants": "dégâts psychiques ; la cible s'enfuit", "Nappe de brouillard": "épais brouillard qui bloque la vue",
  "Orbe chromatique": "orbe de l'élément de ton choix, gros dégâts", "Projectile magique": "trois fléchettes qui touchent toujours", "Protection contre le mal et le bien": "protège des fiélons, morts-vivants, fées…",
  "Purification de nourriture et d'eau": "rend comestible", "Rayon empoisonné": "rayon qui empoisonne", "Repli expéditif": "foncer en action bonus à chaque tour",
  "Représailles infernales": "réaction : flammes contre qui t'a blessé", "Sanctuaire": "les ennemis hésitent à attaquer la cible", "Saut": "triple la distance de saut",
  "Serviteur invisible": "une force invisible fait des tâches simples", "Simulacre de vie": "PV temporaires", "Soins": "soigne une créature au toucher",
  "Sommeil": "endort plusieurs créatures faibles", "Texte illusoire": "message secret lisible par certains seulement", "Trait ensorcelé": "arc de foudre maintenu sur la cible",
  "Vague tonnante": "onde de tonnerre qui repousse autour de toi",
};
const TOURS = {
  barde: ["Amis", "Coup au but", "Illusion mineure", "Lumière", "Lumières dansantes", "Main du mage", "Message", "Moquerie cruelle", "Prestidigitation", "Réparation", "Protection contre les armes"],
  clerc: ["Assistance", "Épargner les mourants", "Flamme sacrée", "Lumière", "Réparation", "Résistance", "Thaumaturgie"],
  druide: ["Assistance", "Bouffée de poison", "Druidisme", "Flammes", "Fouet épineux", "Gourdin magique", "Réparation", "Résistance"],
  ensorceleur: ["Amis", "Aspersion acide", "Bouffée de poison", "Contact glacial", "Coup au but", "Illusion mineure", "Lumière", "Lumières dansantes", "Main du mage", "Message", "Poigne électrique", "Prestidigitation", "Rayon de givre", "Réparation", "Trait de feu", "Protection contre les armes"],
  occultiste: ["Amis", "Bouffée de poison", "Contact glacial", "Coup au but", "Décharge occulte", "Illusion mineure", "Main du mage", "Prestidigitation", "Protection contre les armes"],
};
TOURS.magicien = TOURS.ensorceleur;
const SORTS_1 = {
  barde: ["Charme-personne", "Communication avec les animaux", "Compréhension des langues", "Déguisement", "Détection de la magie", "Feuille morte", "Fou rire de Tasha", "Grande foulée", "Héroïsme", "Identification", "Image silencieuse", "Lueurs féeriques", "Mot de guérison", "Murmures dissonants", "Serviteur invisible", "Soins", "Sommeil", "Texte illusoire", "Vague tonnante"],
  clerc: ["Bénédiction", "Blessure", "Bouclier de la foi", "Création ou destruction d'eau", "Détection de la magie", "Détection du mal et du bien", "Détection du poison et des maladies", "Éclair traçant", "Fléau", "Injonction", "Mot de guérison", "Protection contre le mal et le bien", "Purification de nourriture et d'eau", "Sanctuaire", "Soins"],
  druide: ["Amitié avec les animaux", "Baies nourricières", "Charme-personne", "Communication avec les animaux", "Création ou destruction d'eau", "Détection de la magie", "Détection du poison et des maladies", "Enchevêtrement", "Grande foulée", "Lueurs féeriques", "Mot de guérison", "Nappe de brouillard", "Purification de nourriture et d'eau", "Saut", "Soins", "Vague tonnante"],
  ensorceleur: ["Armure du mage", "Bouclier", "Charme-personne", "Compréhension des langues", "Couleurs dansantes", "Déguisement", "Détection de la magie", "Feuille morte", "Image silencieuse", "Mains brûlantes", "Nappe de brouillard", "Orbe chromatique", "Projectile magique", "Rayon empoisonné", "Repli expéditif", "Saut", "Simulacre de vie", "Sommeil", "Trait ensorcelé", "Vague tonnante"],
  magicien: ["Alarme", "Appel de familier", "Armure du mage", "Bouclier", "Charme-personne", "Compréhension des langues", "Couleurs dansantes", "Déguisement", "Détection de la magie", "Disque flottant de Tenser", "Feuille morte", "Fou rire de Tasha", "Graisse", "Grande foulée", "Identification", "Image silencieuse", "Mains brûlantes", "Nappe de brouillard", "Orbe chromatique", "Projectile magique", "Protection contre le mal et le bien", "Rayon empoisonné", "Repli expéditif", "Saut", "Serviteur invisible", "Simulacre de vie", "Sommeil", "Texte illusoire", "Trait ensorcelé", "Vague tonnante"],
  occultiste: ["Armure d'Agathys", "Bras d'Hadar", "Charme-personne", "Compréhension des langues", "Maléfice", "Protection contre le mal et le bien", "Repli expéditif", "Représailles infernales", "Serviteur invisible", "Texte illusoire", "Trait ensorcelé"],
};
// Sorts de cercle du druide du Cercle de la Terre, par terrain et niveau de druide (SRD 5.1) : toujours préparés
const SORTS_CERCLE_TERRE = {"arctique": {"3": ["Immobilisation de personne", "Croissance d’épines"], "5": ["Tempête de neige", "Lenteur"], "7": ["Liberté de mouvement", "Tempête de grêle"], "9": ["Communion avec la nature", "Cône de froid"]}, "littoral": {"3": ["Image miroir", "Foulée brumeuse"], "5": ["Respiration aquatique", "Marche sur l’onde"], "7": ["Contrôle de l’eau", "Liberté de mouvement"], "9": ["Invocation d’élémentaire", "Scrutation"]}, "desert": {"3": ["Flou", "Silence"], "5": ["Création de nourriture et d’eau", "Protection contre l’énergie"], "7": ["Flétrissement", "Terrain hallucinatoire"], "9": ["Fléau d’insectes", "Mur de pierre"]}, "foret": {"3": ["Peau d’écorce", "Pattes d’araignée"], "5": ["Appel de la foudre", "Croissance végétale"], "7": ["Divination", "Liberté de mouvement"], "9": ["Communion avec la nature", "Passage par les arbres"]}, "plaine": {"3": ["Invisibilité", "Passage sans trace"], "5": ["Lumière du jour", "Hâte"], "7": ["Divination", "Liberté de mouvement"], "9": ["Songe", "Fléau d’insectes"]}, "montagne": {"3": ["Pattes d’araignée", "Croissance d’épines"], "5": ["Éclair", "Fusion dans la pierre"], "7": ["Façonnage de la pierre", "Peau de pierre"], "9": ["Passe-muraille", "Mur de pierre"]}, "marais": {"3": ["Ténèbres", "Flèche acide"], "5": ["Marche sur l’onde", "Nuage nauséabond"], "7": ["Liberté de mouvement", "Localisation de créature"], "9": ["Fléau d’insectes", "Scrutation"]}};
// Sorts de serment et de domaine du SRD 5.1 : toujours préparés (ne comptent pas dans les sorts préparés)
const SORTS_TOUJOURS = {
  "serment de devotion": { classe: "paladin", sorts: { 3: ["Protection contre le mal et le bien", "Sanctuaire"], 5: ["Restauration partielle", "Zone de vérité"],
    9: ["Lueur d’espoir", "Dissipation de la magie"], 13: ["Liberté de mouvement", "Gardien de la foi"], 17: ["Communion", "Colonne de flamme"] } },
  "domaine de la vie": { classe: "clerc", sorts: { 1: ["Bénédiction", "Soins"], 3: ["Restauration partielle", "Arme spirituelle"],
    5: ["Lueur d’espoir", "Retour à la vie"], 7: ["Gardien de la foi", "Protection contre la mort"], 9: ["Rappel à la vie", "Soins de groupe"] } },
};
// Sorts connus (hors tours de magie) par niveau de classe, pour les classes qui apprennent leurs sorts (SRD 5.1)
const SORTS_CONNUS = {
  barde: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  ensorceleur: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  occultiste: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  rodeur: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
};
// (dans l'ordre de priorité : « ⭐ Choix conseillés » prend les premiers, et le magicien prépare d'abord les premiers de son grimoire)
const CONSEIL_SORTS = {   // niveau 1 d'abord, puis niveaux 2 et 3
  barde: ["Moquerie cruelle", "Illusion mineure", "Mot de guérison", "Sommeil", "Murmures dissonants", "Fou rire de Tasha", "Immobilisation de personne", "Invisibilité", "Fracassement", "Restauration partielle", "Motif hypnotique", "Dissipation de la magie", "Terreur"],
  clerc: ["Flamme sacrée", "Assistance", "Épargner les mourants", "Soins", "Bénédiction", "Mot de guérison", "Bouclier de la foi", "Éclair traçant", "Injonction", "Arme spirituelle", "Aide", "Restauration partielle", "Immobilisation de personne", "Esprits gardiens", "Retour à la vie", "Dissipation de la magie"],
  druide: ["Gourdin magique", "Assistance", "Soins", "Mot de guérison", "Enchevêtrement", "Lueurs féeriques", "Baies nourricières", "Rayon de lune", "Passage sans trace", "Peau d’écorce", "Croissance d’épines", "Restauration partielle", "Appel de la foudre", "Dissipation de la magie", "Croissance végétale"],
  ensorceleur: ["Trait de feu", "Rayon de givre", "Main du mage", "Lumière", "Projectile magique", "Bouclier", "Rayon ardent", "Foulée brumeuse", "Image miroir", "Invisibilité", "Toile d’araignée", "Boule de feu", "Contresort", "Hâte", "Éclair"],
  magicien: ["Trait de feu", "Main du mage", "Lumière", "Projectile magique", "Bouclier", "Sommeil", "Armure du mage", "Mains brûlantes", "Détection de la magie", "Rayon ardent", "Foulée brumeuse", "Image miroir", "Invisibilité", "Toile d’araignée", "Boule de feu", "Contresort", "Hâte", "Dissipation de la magie"],
  occultiste: ["Décharge occulte", "Main du mage", "Maléfice", "Armure d'Agathys", "Foulée brumeuse", "Immobilisation de personne", "Invisibilité", "Fracassement", "Contresort", "Terreur"],
  paladin: ["Bénédiction", "Soins", "Bouclier de la foi", "Faveur divine", "Injonction", "Héroïsme", "Aide", "Arme magique", "Restauration partielle", "Dissipation de la magie", "Retour à la vie"],
  rodeur: ["Marque du chasseur", "Soins", "Grande foulée", "Baies nourricières", "Alarme", "Passage sans trace", "Croissance d’épines", "Silence", "Restauration partielle", "Protection contre l’énergie", "Lumière du jour"],
};

// ================= Données de classe : sauvegardes, compétences, sorts du niveau 1 =================
Object.entries({
  barbare: { sauvegardes: ["FOR", "CON"], competences: { nombre: 2, liste: ["Athlétisme", "Dressage", "Intimidation", "Nature", "Perception", "Survie"] } },
  barde: { sauvegardes: ["DEX", "CHA"], competences: { nombre: 3, liste: TOUTES_COMPETENCES }, magie: { carac: "CHA", tours: 2, sorts: 4, emplacements: "2 de niveau 1" } },
  clerc: { sauvegardes: ["SAG", "CHA"], competences: { nombre: 2, liste: ["Histoire", "Intuition", "Médecine", "Persuasion", "Religion"] },
    magie: { carac: "SAG", tours: 3, prepares: true, emplacements: "2 de niveau 1" } },
  druide: { sauvegardes: ["INT", "SAG"], competences: { nombre: 2, liste: ["Arcanes", "Dressage", "Intuition", "Médecine", "Nature", "Perception", "Religion", "Survie"] },
    magie: { carac: "SAG", tours: 2, prepares: true, emplacements: "2 de niveau 1" } },
  ensorceleur: { sauvegardes: ["CON", "CHA"], competences: { nombre: 2, liste: ["Arcanes", "Intimidation", "Intuition", "Persuasion", "Religion", "Tromperie"] },
    magie: { carac: "CHA", tours: 4, sorts: 2, emplacements: "2 de niveau 1" } },
  guerrier: { sauvegardes: ["FOR", "CON"], competences: { nombre: 2, liste: ["Acrobaties", "Athlétisme", "Dressage", "Histoire", "Intimidation", "Intuition", "Perception", "Survie"] },
    ordreAlternatif: { ordre: ["DEX", "CON", "SAG", "FOR", "CHA", "INT"], nom: "guerrier archer ou à la rapière" } },
  magicien: { sauvegardes: ["INT", "SAG"], competences: { nombre: 2, liste: ["Arcanes", "Histoire", "Intuition", "Investigation", "Médecine", "Religion"] },
    magie: { carac: "INT", tours: 3, sorts: 6, grimoire: true, emplacements: "2 de niveau 1" } },
  moine: { sauvegardes: ["FOR", "DEX"], competences: { nombre: 2, liste: ["Acrobaties", "Athlétisme", "Discrétion", "Histoire", "Intuition", "Religion"] } },
  occultiste: { sauvegardes: ["SAG", "CHA"], competences: { nombre: 2, liste: ["Arcanes", "Histoire", "Intimidation", "Investigation", "Nature", "Religion", "Tromperie"] },
    magie: { carac: "CHA", tours: 2, sorts: 2, emplacements: "1 de niveau 1 (magie de pacte : revient après un repos court)" } },
  paladin: { sauvegardes: ["SAG", "CHA"], competences: { nombre: 2, liste: ["Athlétisme", "Intimidation", "Intuition", "Médecine", "Persuasion", "Religion"] } },
  rodeur: { sauvegardes: ["FOR", "DEX"], competences: { nombre: 3, liste: ["Athlétisme", "Discrétion", "Dressage", "Intuition", "Investigation", "Nature", "Perception", "Survie"] } },
  roublard: { sauvegardes: ["DEX", "INT"], competences: { nombre: 4, liste: ["Acrobaties", "Athlétisme", "Discrétion", "Escamotage", "Intimidation", "Intuition", "Investigation", "Perception", "Persuasion", "Représentation", "Tromperie"] } },
}).forEach(([id, v]) => Object.assign(trouver(REGLES.classes, id), v));

// Sous-classes choisies dès le niveau 1
const SOUS_CLASSES_N1 = {
  clerc: { titre: "Quel domaine divin sert-il ?", aide: "Le domaine est le cœur de la foi du clerc : il donne des pouvoirs dès le niveau 1 et deux sorts toujours préparés.", options: [
    { id: "vie", nom: "Domaine de la Vie", desc: "Le meilleur soigneur : ses soins sont renforcés. Armure lourde.", sorts: ["Bénédiction", "Soins"], conseil: true },
    { id: "guerre", nom: "Domaine de la Guerre", desc: "Prêtre combattant : armes de guerre, armure lourde, attaques bénies.", sorts: ["Bouclier de la foi", "Faveur divine"] },
    { id: "lumiere", nom: "Domaine de la Lumière", desc: "Feu et lumière : éblouit ceux qui l'attaquent. Tour de magie Lumière.", sorts: ["Mains brûlantes", "Lueurs féeriques"], tours: ["Lumière"] },
    { id: "tempete", nom: "Domaine de la Tempête", desc: "Foudre et tonnerre contre ceux qui le frappent. Armes de guerre, armure lourde.", sorts: ["Nappe de brouillard", "Vague tonnante"] },
    { id: "connaissance", nom: "Domaine de la Connaissance", desc: "Savoir et secrets : deux langues et deux compétences de savoir avec un bonus doublé.", sorts: ["Injonction", "Identification"],
      competences: { nombre: 2, liste: ["Arcanes", "Histoire", "Nature", "Religion"], expertise: true }, langues: 2 },
    { id: "nature", nom: "Domaine de la Nature", desc: "Prêtre des forêts : un tour de magie de druide, une compétence de nature, armure lourde.", sorts: ["Amitié avec les animaux", "Communication avec les animaux"],
      competences: { nombre: 1, liste: ["Dressage", "Nature", "Survie"] }, tourDe: "druide" },
    { id: "duperie", nom: "Domaine de la Duperie", desc: "Ruse et illusions : peut aider un allié à se cacher.", sorts: ["Charme-personne", "Déguisement"] },
  ] },
  ensorceleur: { titre: "D'où vient sa magie ?", aide: "L'origine magique de l'ensorceleur lui donne des pouvoirs dès le niveau 1.", options: [
    { id: "draconique", nom: "Lignée draconique", desc: "Sang de dragon : +1 PV par niveau, CA 13 + Dextérité sans armure, parle draconique.", conseil: true, pvParNiveau: 1, languesFixes: ["Draconique"] },
    { id: "sauvage", nom: "Magie sauvage", desc: "Magie imprévisible : des effets surprenants peuvent jaillir de ses sorts." },
  ] },
  occultiste: { titre: "Avec qui a-t-il passé un pacte ?", aide: "Le protecteur de l'occultiste lui donne ses pouvoirs et des sorts de plus à choisir.", options: [
    { id: "fielon", nom: "Le Fiélon", desc: "Un diable : gagne des PV temporaires quand il abat un ennemi.", sorts1: ["Mains brûlantes", "Injonction"], conseil: true },
    { id: "archifee", nom: "L'Archifée", desc: "Un prince des fées : peut charmer ou effrayer autour de lui.", sorts1: ["Lueurs féeriques", "Sommeil"] },
    { id: "grand-ancien", nom: "Le Grand Ancien", desc: "Une entité indicible : parle par télépathie.", sorts1: ["Murmures dissonants", "Fou rire de Tasha"] },
  ] },
};

// Améliorations de caractéristiques (niveaux de la classe)
function niveauxAmelioration(classeNom) {
  const n = sansAccentsRegles(classeNom);
  return [4, 8, 12, 16, 19, ...(n.includes("guerrier") ? [6, 14] : []), ...(n.includes("roublard") ? [10] : [])];
}
const sansAccentsRegles = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const trouverParNom = (liste, nom) => liste.find(x => sansAccentsRegles(nom).includes(sansAccentsRegles(x.nom)));

// ================= Plans de choix de l'assistant =================
// Chaque plan est une liste de questions successives (une par choix) : [{ liste, titre, aide }]
function sousClasse(choix) { return trouver(SOUS_CLASSES_N1[choix.classe]?.options, choix.sousClasse); }
function competencesFixes(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), hist = trouver(REGLES.historiques, choix.historique);
  return [...new Set([...(peuple?.competences || []), ...(hist?.competences || [])])];
}
function planCompetences(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), classe = trouver(REGLES.classes, choix.classe), sc = sousClasse(choix);
  const plan = [];
  const ajouter = (n, liste, titre, aide) => { for (let i = 0; i < n; i++) plan.push({ liste, titre: `${titre}${n > 1 ? ` (${i + 1} sur ${n})` : ""}`, aide }); };
  if (classe?.competences) ajouter(classe.competences.nombre, classe.competences.liste, `Compétence de ${classe.nom.toLowerCase()}`,
    `Un ${classe.nom.toLowerCase()} choisit ${classe.competences.nombre} compétences dans cette liste. Il y ajoute son bonus de maîtrise (+2).`);
  if (peuple?.competencesLibres) ajouter(peuple.competencesLibres, TOUTES_COMPETENCES, "Compétence de demi-elfe", "Le demi-elfe maîtrise deux compétences de plus, au choix.");
  const srC = trouver(peuple?.sousRaces, choix.sousRace);
  if (srC?.competencesLibres) ajouter(srC.competencesLibres, TOUTES_COMPETENCES, `Compétence d'${srC.nom.toLowerCase()}`, "Une compétence de plus, au choix.");
  if (sc?.competences) ajouter(sc.competences.nombre, sc.competences.liste, `Compétence du ${sc.nom}`, sc.competences.expertise ? "Son bonus de maîtrise compte double pour ces compétences." : "");
  return plan;
}
function planLangues(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const hist = trouver(REGLES.historiques, choix.historique), sc = sousClasse(choix);
  const n = (peuple?.languesLibres || 0) + (sr?.languesLibres || 0) + (hist?.langues || 0) + (sc?.langues || 0);
  return Array.from({ length: n }, (_, i) => ({ liste: LANGUES, titre: `Langue supplémentaire${n > 1 ? ` (${i + 1} sur ${n})` : ""}`,
    aide: `Il parle déjà : ${languesFixes(choix).join(", ")}. Son peuple, son historique ou sa classe lui en apprennent ${n === 1 ? "une autre" : `${n} autres`}.` }));
}
function languesFixes(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sc = sousClasse(choix);
  return [...new Set([...(peuple?.langues || ["Commun"]), ...(sc?.languesFixes || [])])];
}
function sortsFixes(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace), sc = sousClasse(choix);
  return [...(peuple?.sorts || []), ...(sr?.sorts || []), ...(sc?.tours || []), ...(sc?.sorts || [])];
}
function nombreSortsNiveau1(choix) {
  const classe = trouver(REGLES.classes, choix.classe), m = classe?.magie;
  if (!m) return 0;
  if (m.prepares) return Math.max(1, modificateur(calculerPersonnage(choix).caracs[m.carac]) + 1);
  return m.sorts;
}
function planTours(choix) {
  const peuple = trouver(REGLES.peuples, choix.peuple), sr = trouver(peuple?.sousRaces, choix.sousRace);
  const classe = trouver(REGLES.classes, choix.classe), sc = sousClasse(choix), plan = [];
  if (sr?.tourMagicien) plan.push({ liste: TOURS.magicien, titre: "Tour de magie de haut-elfe", aide: "Le haut-elfe connaît un tour de magie de magicien (il utilise l'Intelligence)." });
  const n = classe?.magie?.tours || 0;
  for (let i = 0; i < n; i++) plan.push({ liste: TOURS[classe.id], titre: `Tour de magie${n > 1 ? ` (${i + 1} sur ${n})` : ""}`,
    aide: "Les tours de magie se lancent à volonté, sans limite." });
  if (sc?.tourDe) plan.push({ liste: TOURS[sc.tourDe], titre: "Tour de magie de druide", aide: `Le ${sc.nom} donne un tour de magie de druide.` });
  return plan;
}
function planSorts(choix) {
  const classe = trouver(REGLES.classes, choix.classe), m = classe?.magie, sc = sousClasse(choix);
  if (!m) return [];
  const n = nombreSortsNiveau1(choix), liste = [...SORTS_1[classe.id], ...(sc?.sorts1 || [])];
  const aide = m.grimoire ? `Son grimoire contient ${n} sorts de niveau 1. Chaque jour, il en prépare ${Math.max(1, modificateur(calculerPersonnage(choix).caracs.INT) + 1)} parmi eux.`
    : m.prepares ? `Un ${classe.nom.toLowerCase()} prépare ${n} sorts chaque matin dans toute sa liste (Sagesse + niveau). Choisis ceux de départ ; il pourra en changer après un repos long.`
    : `Un ${classe.nom.toLowerCase()} connaît ${n} sorts de niveau 1. Il dispose de ${String(m.emplacements).replace(/^(\d+) de (niveau \d+)$/, "$1 emplacements de $2")} pour les lancer.`;
  return Array.from({ length: n }, (_, i) => ({ liste, titre: `${m.grimoire ? "Sort du grimoire" : m.prepares ? "Sort préparé" : "Sort de niveau 1"}${n > 1 ? ` (${i + 1} sur ${n})` : ""}`, aide }));
}

// ================= Classe d'armure de départ (d'après l'équipement) =================
function calculerCA(choix, caracs) {
  const eq = equipementPersonnage(choix), classe = trouver(REGLES.classes, choix.classe), sc = sousClasse(choix);
  return caDepuisFiche({ caracs, inventaire: eq.classe, classes: classe ? [{ id: classe.id, nom: classe.nom, niveau: 1 }] : [], sousClasse: sc?.nom || "" });
}
function calculerCAAncien(choix, caracs) {
  const classe = trouver(REGLES.classes, choix.classe), sc = sousClasse(choix);
  const eq = equipementPersonnage(choix), texte = sansAccentsRegles([...eq.classe].join(" ; "));
  const dex = modificateur(caracs.DEX);
  let ca;
  if (/cotte de mailles/.test(texte)) ca = 16;
  else if (/armure d'ecailles/.test(texte)) ca = 14 + Math.min(2, dex);
  else if (/armure de cuir cloute/.test(texte)) ca = 12 + dex;
  else if (/armure de cuir/.test(texte)) ca = 11 + dex;
  else if (classe?.id === "barbare") ca = 10 + dex + modificateur(caracs.CON);
  else if (classe?.id === "moine") ca = 10 + dex + modificateur(caracs.SAG);
  else if (sc?.id === "draconique") ca = 13 + dex;
  else ca = 10 + dex;
  if (/bouclier/.test(texte) && classe?.id !== "moine") ca += 2;
  return ca;
}

TOURS_TOUS = new Set(Object.values(TOURS).flat());

// ================= Humain variante (règle optionnelle) =================
trouver(REGLES.peuples, "humain").sousRaces = [
  { id: "standard", nom: "Humain", bonus: {}, desc: "+1 à toutes les caractéristiques." },
  { id: "variante", nom: "Humain variante", bonus: {}, remplaceBonus: true, bonusLibres: 2, competencesLibres: 1, don: true,
    desc: "+1 à deux caractéristiques au choix, une compétence et un don (règle optionnelle)." },
];
trouver(REGLES.peuples, "humain").titreSousRace = "Quelle sorte d'humain";

// ================= Dons (règle optionnelle du Manuel des joueurs) =================
const DONS = [
  ["Acteur", "+1 Charisme ; avantage pour se faire passer pour quelqu'un, imite les voix."],
  ["Adepte élémentaire", "Ses sorts d'un élément ignorent la résistance ; les 1 aux dégâts comptent comme des 2."],
  ["Adepte martial", "Deux manœuvres de combat et un dé de supériorité."],
  ["Athlète", "+1 Force ou Dextérité ; se relève et escalade plus facilement."],
  ["Bagarreur de taverne", "+1 Force ou Constitution ; frappe à mains nues 1d4, empoigne en action bonus."],
  ["Chanceux", "3 points de chance par jour pour relancer un d20."],
  ["Chargeur", "Après avoir foncé, attaque ou bouscule en action bonus."],
  ["Chef inspirant", "Un discours donne des PV temporaires à six alliés."],
  ["Combattant à deux armes", "+1 CA avec deux armes ; peut manier deux armes non légères."],
  ["Combattant monté", "Avantage contre les créatures plus petites que sa monture, protège sa monture."],
  ["Doué", "Maîtrise trois compétences ou outils de plus."],
  ["Duelliste défensif", "Réaction : ajoute son bonus de maîtrise à sa CA avec une arme de finesse."],
  ["Embusqué", "Se cache dans la pénombre ; rater une attaque ne révèle pas sa position."],
  ["Esprit vif", "+1 Intelligence ; sait toujours où est le nord et se souvient de tout ce qu'il a vu le dernier mois."],
  ["Expert en arbalète", "Ignore le rechargement ; tire au corps à corps sans désavantage."],
  ["Explorateur de donjons", "Avantage pour repérer les portes secrètes et contre les pièges."],
  ["Guérisseur", "Une trousse de soins rend des PV et relève un mourant à 1 PV."],
  ["Initié à la magie", "Deux tours de magie et un sort de niveau 1 d'une autre classe."],
  ["Linguiste", "+1 Intelligence ; trois langues de plus, crée des codes secrets."],
  ["Lutteur", "Avantage contre une créature qu'il empoigne ; peut l'immobiliser."],
  ["Mage de guerre", "Avantage pour garder sa concentration ; lance un sort en attaque d'opportunité."],
  ["Maître d'armes", "+1 Force ou Dextérité ; maîtrise quatre armes."],
  ["Maître d'armes d'hast", "Attaque bonus avec le manche ; attaque d'opportunité quand on entre à sa portée."],
  ["Maître des armes lourdes", "Attaque bonus après un critique ou une mise à terre ; −5 au toucher pour +10 aux dégâts."],
  ["Maître des armures intermédiaires", "Dextérité jusqu'à +3 en armure intermédiaire, pas de désavantage en Discrétion."],
  ["Maître des armures lourdes", "+1 Force ; réduit de 3 les dégâts des armes en armure lourde."],
  ["Maître des boucliers", "Bouscule avec son bouclier ; meilleur contre les effets de zone."],
  ["Mobile", "+3 m de vitesse ; pas d'attaque d'opportunité de la cible qu'il a attaquée."],
  ["Observateur", "+1 Intelligence ou Sagesse ; lit sur les lèvres, +5 en Perception et Investigation passives."],
  ["Protection intermédiaire", "+1 Force ou Dextérité ; maîtrise des armures intermédiaires et des boucliers."],
  ["Protection légère", "+1 Force ou Dextérité ; maîtrise des armures légères."],
  ["Protection lourde", "+1 Force ; maîtrise des armures lourdes."],
  ["Résilient", "+1 dans une caractéristique et maîtrise de son jet de sauvegarde."],
  ["Ritualiste", "Lance des sorts rituels depuis un livre."],
  ["Robuste", "+2 PV maximum par niveau."],
  ["Sentinelle", "Ses attaques d'opportunité arrêtent l'ennemi ; protège ses alliés."],
  ["Sniper de sorts", "Portée des sorts d'attaque doublée ; ignore les abris partiels."],
  ["Tireur d'élite", "Pas de désavantage à longue portée ; −5 au toucher pour +10 aux dégâts."],
  ["Tueur de mages", "Attaque en réaction un lanceur de sorts proche ; avantage contre ses sorts."],
  ["Vigilant", "+5 à l'initiative ; ne peut pas être surpris."],
  ["Résistant", "+1 Constitution ; récupère au moins deux fois son modificateur de Constitution avec un dé de vie."],
  ["Attaquant sauvage", "Relance une fois par tour les dés de dégâts d'une arme."],
].map(([nom, desc]) => ({ nom, desc }));

// ================= Multiclassage (règle optionnelle) : conditions =================
const PREREQUIS_MULTICLASSE = {
  barbare: [["FOR"]], barde: [["CHA"]], clerc: [["SAG"]], druide: [["SAG"]], ensorceleur: [["CHA"]], guerrier: [["FOR"], ["DEX"]],
  magicien: [["INT"]], moine: [["DEX", "SAG"]], occultiste: [["CHA"]], paladin: [["FOR", "CHA"]], rodeur: [["DEX", "SAG"]], roublard: [["DEX"]],
};
// Une des combinaisons doit avoir 13 partout
const remplitPrerequis = (id, caracs) => (PREREQUIS_MULTICLASSE[id] || [[]]).some(combi => combi.every(c => (caracs?.[c] ?? 10) >= 13));
// Classes d'une fiche : [{ id, nom, niveau }] (« Guerrier 3 / Magicien 1 » ou une seule classe)
function classesDeFiche(f) {
  if (Array.isArray(f.classes) && f.classes.length) return f.classes;
  const c = trouverParNom(REGLES.classes, f.classe || "");
  return c ? [{ id: c.id, nom: c.nom, niveau: f.niveau || 1 }] : [];
}
const nomClasses = classes => classes.length > 1 ? classes.map(c => `${c.nom} ${c.niveau}`).join(" / ") : (classes[0]?.nom || "");

// ================= Points d'expérience (règle optionnelle) =================
const SEUILS_XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
const niveauPourXP = xp => SEUILS_XP.filter(s => xp >= s).length;

// ================= Emplacements de sorts (tables du Manuel des joueurs) =================
const TABLE_EMPLACEMENTS = [null,
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
const PACTE = n => n < 1 ? null : { nombre: n === 1 ? 1 : n < 11 ? 2 : n < 17 ? 3 : 4, niveau: Math.min(5, Math.ceil(n / 2)) };
const LANCEURS = { barde: 1, clerc: 1, druide: 1, ensorceleur: 1, magicien: 1, paladin: 2, rodeur: 2 };
// → { niveaux: [n1, n2…] ou null, pacte: { nombre, niveau } ou null }
function emplacementsMax(f) {
  const classes = classesDeFiche(f), sc = sansAccentsRegles(f.sousClasse || "") + " " + sansAccentsRegles((f.capacites || []).join(" "));
  const tiers = c => (c.id === "guerrier" && /chevalier occulte/.test(sc)) || (c.id === "roublard" && /escroc arcanique/.test(sc));
  const lanceurs = classes.filter(c => LANCEURS[c.id] || tiers(c));
  let niveauLanceur = 0;
  if (lanceurs.length === 1) {
    const c = lanceurs[0];
    niveauLanceur = LANCEURS[c.id] === 1 ? c.niveau : LANCEURS[c.id] === 2 ? (c.niveau >= 2 ? Math.ceil(c.niveau / 2) : 0) : (c.niveau >= 3 ? Math.ceil(c.niveau / 3) : 0);
  } else lanceurs.forEach(c => niveauLanceur += LANCEURS[c.id] === 1 ? c.niveau : LANCEURS[c.id] === 2 ? Math.floor(c.niveau / 2) : Math.floor(c.niveau / 3));
  const occ = classes.find(c => c.id === "occultiste");
  return { niveaux: niveauLanceur ? TABLE_EMPLACEMENTS[Math.min(20, niveauLanceur)] : null, pacte: occ ? PACTE(occ.niveau) : null };
}
// Garde les emplacements restants indiqués par le MJ (« niv. 1 : 2/4 »), mais avec les maximums de la table
function normaliserEmplacements(f, toutRecuperer = false) {
  const max = emplacementsMax(f);
  if (!max.niveaux && !max.pacte) return;
  const texte = String(f.emplacements || "");
  const restants = {};
  for (const m of texte.matchAll(/niv(?:eau|\.)?\s*(\d)\s*:\s*(\d+)/gi)) restants[+m[1]] = +m[2];
  const pacte = texte.match(/pacte[^:]*:\s*(\d+)/i);
  const parties = [];
  (max.niveaux || []).forEach((n, i) => parties.push(`niv. ${i + 1} : ${toutRecuperer || !(i + 1 in restants) ? n : Math.min(n, restants[i + 1])}/${n}`));
  if (max.pacte) parties.push(`pacte (niv. ${max.pacte.niveau}) : ${toutRecuperer || !pacte ? max.pacte.nombre : Math.min(max.pacte.nombre, +pacte[1])}/${max.pacte.nombre}`);
  f.emplacements = parties.join(" · ");
}

// ================= Classe d'armure calculée d'après la fiche =================
// [nom, expression, CA de base, Dextérité maximale, catégorie]
const ARMURES = [
  ["Harnois", /harnois|armure de plates/, 18, 0, "lourde"], ["Clibanion", /clibanion/, 17, 0, "lourde"], ["Cotte de mailles", /cotte de mailles/, 16, 0, "lourde"],
  ["Broigne", /broigne/, 14, 0, "lourde"], ["Demi-plate", /demi-plate|demi plate/, 15, 2, "intermediaire"], ["Cuirasse", /cuirasse/, 14, 2, "intermediaire"],
  ["Armure d'écailles", /armure d.ecailles/, 14, 2, "intermediaire"], ["Chemise de mailles", /chemise de mailles/, 13, 2, "intermediaire"],
  ["Armure de peaux", /armure de peaux/, 12, 2, "intermediaire"], ["Armure de cuir clouté", /cuir cloute/, 12, 99, "legere"],
  ["Armure de cuir", /armure de cuir(?! cloute)/, 11, 99, "legere"], ["Armure matelassée", /armure matelassee/, 11, 99, "legere"],
].map(([nom, re, base, dexMax, categorie]) => ({ nom, re, base, dexMax, categorie }));
// Désavantage aux tests de Dextérité (Discrétion) ; Force minimale (sinon vitesse −3 m)
const ARMURES_BRUYANTES = /matelassee|armure d.ecailles|demi.plate|broigne|cotte de mailles|clibanion|harnois|armure de plates/;
const FORCE_ARMURE = { "Cotte de mailles": 13, "Clibanion": 15, "Harnois": 15 };
const MAITRISES_ARMURES = { barbare: "legere intermediaire bouclier", barde: "legere", clerc: "legere intermediaire bouclier", druide: "legere intermediaire bouclier",
  guerrier: "legere intermediaire lourde bouclier", paladin: "legere intermediaire lourde bouclier", rodeur: "legere intermediaire bouclier", roublard: "legere",
  occultiste: "legere", ensorceleur: "", magicien: "", moine: "" };
const armureNommee = texte => { const t = sansAccentsRegles(texte || "").replace(/[’']/g, "'"); return ARMURES.find(a => a.re.test(t) || sansAccentsRegles(a.nom).replace(/[’']/g, "'") === t) || null; };
const bonusMagiqueObjet = t => +((sansAccentsRegles(t || "").match(/\+\s*(\d)/) || [])[1] || 0);
// Armure portée : le champ "armurePortee" de la fiche (vide = sans armure) ; ancienne fiche : la meilleure armure transportée
function armurePortee(f) {
  const objets = f.inventaire || [];
  const possede = a => objets.find(o => a.re.test(sansAccentsRegles(o).replace(/[’']/g, "'")));
  if ("armurePortee" in f) {
    const a = f.armurePortee ? armureNommee(f.armurePortee) : null;
    const objet = a && possede(a);
    return objet ? { ...a, objet, magie: bonusMagiqueObjet(objet) } : null;
  }
  const dex = modificateur(f.caracs?.DEX ?? 10);
  let meilleure = null;
  for (const a of ARMURES) { const o = possede(a); if (o) { const ca = a.base + Math.min(dex, a.dexMax) + bonusMagiqueObjet(o); if (!meilleure || ca > meilleure.ca) meilleure = { ...a, objet: o, magie: bonusMagiqueObjet(o), ca }; } }
  return meilleure;
}
function bouclierPorte(f) {
  const objet = (f.inventaire || []).find(o => /\bbouclier\b/.test(sansAccentsRegles(o)));
  if (!objet || f.bouclier === false) return null;
  return { objet, magie: bonusMagiqueObjet(objet) };
}
function maitriseArmure(f, categorie) {
  const classes = classesDeFiche(f), sc = sansAccentsRegles(f.sousClasse || ""), p = sansAccentsRegles(f.peuple || ""), capa = sansAccentsRegles((f.capacites || []).join(" "));
  if (classes.some(c => (MAITRISES_ARMURES[c.id] || "").includes(categorie))) return true;
  if (categorie === "lourde" && classes.some(c => c.id === "clerc") && /vie|guerre|tempete|nature/.test(sc)) return true;
  if (/nain des montagnes/.test(p) && ["legere", "intermediaire"].includes(categorie)) return true;
  return new RegExp(`protection ${({ legere: "legere", intermediaire: "intermediaire", lourde: "lourde" })[categorie]}`).test(capa);
}
// Conséquences de l'armure portée : maîtrise, Discrétion, Force minimale
function penalitesArmure(f) {
  const a = armurePortee(f), b = bouclierPorte(f);
  const nonMaitrisee = (a && !maitriseArmure(f, a.categorie)) || (b && !maitriseArmure(f, "bouclier"));
  return { armure: a, bouclier: b, nonMaitrisee: !!nonMaitrisee, discretion: !!(a && ARMURES_BRUYANTES.test(sansAccentsRegles(a.nom))),
    forceManquante: !!(a && FORCE_ARMURE[a.nom] && (f.caracs?.FOR ?? 10) < FORCE_ARMURE[a.nom]) };
}
// Druide en forme sauvage : f.forme = { nom, pv, pvMax } → profil de la bête (classe d'armure, attaques, caractéristiques physiques)
const beteDe = f => f?.forme && typeof Combat !== "undefined" ? Combat.modele(f.forme.nom) : null;
function attaquesBete(m) {
  return (m?.actions || []).filter(a => a.attaque?.degats?.length).map(a => ({ nom: a.nom, attaque: a.attaque.bonus, distance: !/corps a corps/.test(sansAccentsRegles(a.attaque.type || "")),
    degats: a.attaque.degats.map(d => String(d.des || d.moyenne).replace(/\s/g, "").replace("−", "-")).join("+"), type: a.attaque.degats[0].type || "", texte: a.texte || "" }));
}
function caDepuisFiche(f) {
  if (!f.caracs) return null;
  const bete = beteDe(f); if (bete) return bete.ca;
  const dex = modificateur(f.caracs.DEX ?? 10);
  const etats = (f.etats || []).map(sansAccentsRegles), classes = classesDeFiche(f).map(c => c.id);
  const armure = armurePortee(f), bouclier = bouclierPorte(f);
  const plusBouclier = bouclier ? 2 + bouclier.magie : 0;
  const candidats = [];
  const styleDefense = (f.capacites || []).map(sansAccentsRegles).some(t => /\bdefense\b/.test(t) && !/sans armure/.test(t));
  if (armure) candidats.push(armure.base + Math.min(dex, armure.dexMax) + armure.magie + (styleDefense ? 1 : 0) + plusBouclier);
  else {
    candidats.push(10 + dex + plusBouclier);
    if (classes.includes("barbare")) candidats.push(10 + dex + modificateur(f.caracs.CON ?? 10) + plusBouclier);
    if (classes.includes("moine") && !bouclier) candidats.push(10 + dex + modificateur(f.caracs.SAG ?? 10));
    if (/draconique/.test(sansAccentsRegles(f.sousClasse || "")) || etats.some(e => /armure du mage/.test(e))) candidats.push(13 + dex + plusBouclier);
  }
  let ca = Math.max(...candidats);
  if (etats.some(e => /^peau d.ecorce/.test(e))) ca = Math.max(ca, 16);
  if (etats.some(e => /^hate\b/.test(e))) ca += 2;
  if (etats.some(e => /^lenteur/.test(e))) ca -= 2;
  if ((f.inventaire || []).map(sansAccentsRegles).some(t => /anneau de protection|cape de protection/.test(t))) ca += 1;
  if (etats.some(e => /bouclier de la foi/.test(e))) ca += 2;
  etats.forEach(e => { const m = e.match(/\bca\s*([+-])\s*(\d+)/); if (m) ca += (m[1] === "-" ? -1 : 1) * +m[2]; });   // autre effet noté par le MJ : « CA +1 : … »
  return ca;
}

// ================= Sorts préparés =================
// Clerc, druide, paladin : préparés dans toute la liste ; magicien : dans son grimoire
function infoPreparation(f) {
  const classes = classesDeFiche(f);
  const c = classes.find(x => ["clerc", "druide", "magicien", "paladin"].includes(x.id) && (x.id !== "paladin" || x.niveau >= 2));
  if (!c) return null;
  const carac = { clerc: "SAG", druide: "SAG", magicien: "INT", paladin: "CHA" }[c.id];
  const nombre = Math.max(1, modificateur(f.caracs?.[carac] ?? 10) + (c.id === "paladin" ? Math.floor(c.niveau / 2) : c.niveau));
  return { classe: c, carac, nombre };
}
const nomSort = t => String(t).split(" — ")[0].replace(/\s*\(.*?\)\s*$/, "").trim();
SORTS_1.paladin = ["Bénédiction", "Bouclier de la foi", "Châtiment ardent", "Châtiment courroucé", "Châtiment tonitruant", "Détection de la magie", "Détection du mal et du bien",
  "Détection du poison et des maladies", "Duel forcé", "Faveur divine", "Héroïsme", "Protection contre le mal et le bien", "Purification de nourriture et d'eau", "Soins"];
Object.assign(DESC_SORTS, { "Châtiment ardent": "l'arme s'enflamme au prochain coup", "Châtiment courroucé": "le prochain coup effraie la cible",
  "Châtiment tonitruant": "le prochain coup repousse et fait tomber", "Duel forcé": "force une créature à se battre contre toi" });

// ================= Armes du Manuel des joueurs =================
// [nom, dé, type de dégâts, catégorie (c = courante, g = de guerre), portée (m = corps à corps, d = distance), propriétés, dé polyvalent]
const ARMES = [
  ["Bâton", "1d6", "contondants", "c", "m", "polyvalente", "1d8"], ["Dague", "1d4", "perforants", "c", "m", "finesse légère lancer"],
  ["Gourdin", "1d4", "contondants", "c", "m", "légère"], ["Hachette", "1d6", "tranchants", "c", "m", "légère lancer"],
  ["Javeline", "1d6", "perforants", "c", "m", "lancer"], ["Lance", "1d6", "perforants", "c", "m", "lancer polyvalente", "1d8"],
  ["Marteau léger", "1d4", "contondants", "c", "m", "légère lancer"], ["Masse d'armes", "1d6", "contondants", "c", "m", ""],
  ["Massue", "1d8", "contondants", "c", "m", "deux mains"], ["Serpe", "1d4", "tranchants", "c", "m", "légère"],
  ["Arbalète légère", "1d8", "perforants", "c", "d", "munitions chargement deux mains"], ["Arc court", "1d6", "perforants", "c", "d", "munitions deux mains"],
  ["Fléchette", "1d4", "perforants", "c", "d", "finesse lancer"], ["Fronde", "1d4", "contondants", "c", "d", "munitions"],
  ["Cimeterre", "1d6", "tranchants", "g", "m", "finesse légère"], ["Coutille", "1d10", "tranchants", "g", "m", "lourde allonge deux mains"],
  ["Épée à deux mains", "2d6", "tranchants", "g", "m", "lourde deux mains"], ["Épée courte", "1d6", "perforants", "g", "m", "finesse légère"],
  ["Épée longue", "1d8", "tranchants", "g", "m", "polyvalente", "1d10"], ["Fléau d'armes", "1d8", "contondants", "g", "m", ""],
  ["Fouet", "1d4", "tranchants", "g", "m", "finesse allonge"], ["Hache à deux mains", "1d12", "tranchants", "g", "m", "lourde deux mains"],
  ["Hache d'armes", "1d8", "tranchants", "g", "m", "polyvalente", "1d10"], ["Hallebarde", "1d10", "tranchants", "g", "m", "lourde allonge deux mains"],
  ["Lance d'arçon", "1d12", "perforants", "g", "m", "allonge"], ["Maillet d'armes", "2d6", "contondants", "g", "m", "lourde deux mains"],
  ["Marteau de guerre", "1d8", "contondants", "g", "m", "polyvalente", "1d10"], ["Morgenstern", "1d8", "perforants", "g", "m", ""],
  ["Pic de guerre", "1d8", "perforants", "g", "m", ""], ["Pique", "1d10", "perforants", "g", "m", "lourde allonge deux mains"],
  ["Rapière", "1d8", "perforants", "g", "m", "finesse"], ["Trident", "1d6", "perforants", "g", "m", "lancer polyvalente", "1d8"],
  ["Arbalète de poing", "1d6", "perforants", "g", "d", "munitions légère chargement"], ["Arbalète lourde", "1d10", "perforants", "g", "d", "munitions lourde chargement deux mains"],
  ["Arc long", "1d8", "perforants", "g", "d", "munitions lourde deux mains"], ["Sarbacane", "1", "perforants", "g", "d", "munitions chargement"],
].map(([nom, de, type, cat, portee, props, polyvalent]) => ({ nom, de, type, cat, portee, props, polyvalent }));
// Armes maîtrisées par classe et par peuple
const MAITRISES_ARMES = {
  barbare: "courantes guerre", guerrier: "courantes guerre", paladin: "courantes guerre", rodeur: "courantes guerre",
  barde: "courantes|Arbalète de poing|Épée longue|Rapière|Épée courte", roublard: "courantes|Arbalète de poing|Épée longue|Rapière|Épée courte",
  clerc: "courantes", occultiste: "courantes", moine: "courantes|Épée courte",
  druide: "|Gourdin|Dague|Fléchette|Javeline|Masse d'armes|Bâton|Cimeterre|Serpe|Fronde|Lance",
  ensorceleur: "|Dague|Fléchette|Fronde|Bâton|Arbalète légère", magicien: "|Dague|Fléchette|Fronde|Bâton|Arbalète légère",
};
const ARMES_DE_PEUPLE = { elfe: ["Épée longue", "Épée courte", "Arc court", "Arc long"], nain: ["Hache d'armes", "Hachette", "Marteau léger", "Marteau de guerre"],
  drow: ["Rapière", "Épée courte", "Arbalète de poing"] };
function maitriseArme(f, arme) {
  const classes = classesDeFiche(f), p = sansAccentsRegles(f.peuple || ""), sc = sansAccentsRegles(f.sousClasse || "");
  if (classes.some(c => {
    const m = MAITRISES_ARMES[c.id] || "";
    return (arme.cat === "c" && m.includes("courantes")) || (arme.cat === "g" && m.includes("guerre")) || m.split("|").includes(arme.nom)
      || (c.id === "clerc" && arme.cat === "g" && /guerre|tempete/.test(sc));
  })) return true;
  const peuple = /drow|elfe noir/.test(p) ? "drow" : /elfe/.test(p) && !/demi/.test(p) ? "elfe" : /nain/.test(p) ? "nain" : null;
  return !!(peuple && ARMES_DE_PEUPLE[peuple].includes(arme.nom)) || (/elfe/.test(p) && !/demi/.test(p) && ARMES_DE_PEUPLE.elfe.includes(arme.nom));
}
// Attaques de la fiche : une ligne par arme transportée (et mains nues), bonus et dégâts calculés comme au combat
function attaquesFiche(f) {
  const bete = beteDe(f); if (bete) return attaquesBete(bete).map(a => ({ nom: a.nom, attaque: a.attaque, degats: a.degats, deuxMains: "", type: a.type, maitrisee: true }));
  const vues = new Set(), lignes = [], singulier = x => x.replace(/([a-zà-ÿ]{3,})s\b/gi, "$1");
  const trouver1 = x => armeDans(x) || ARMES.find(a => sansAccentsRegles(singulier(x)).includes(sansAccentsRegles(singulier(a.nom)))) || null;
  for (const o of f.inventaire || []) for (const part of String(o).split(/,|;|\bet\b|\+(?!\s*\d)/)) {
    const arme = trouver1(part);
    if (!arme || vues.has(arme.nom)) continue;
    vues.add(arme.nom);
    const a = calculerAttaque(f, arme.nom), deux = arme.polyvalent ? calculerAttaque(f, arme.nom, true) : null;
    if (a) lignes.push({ nom: arme.nom, attaque: a.attaque, degats: a.degats, deuxMains: deux && deux.degats !== a.degats ? deux.degats : "", type: a.type, maitrisee: maitriseArme(f, arme) });
  }
  const n = calculerAttaque(f, "mains nues");
  if (n) lignes.push({ nom: "Mains nues", attaque: n.attaque, degats: n.degats, deuxMains: "", type: n.type, maitrisee: true });
  return lignes;
}
// Maîtrises d'armes et d'armures, en clair (les listes suivent maitriseArme et maitriseArmure)
function maitrisesFiche(f) {
  const cat = c => ARMES.filter(a => a.cat === c), tout = c => cat(c).every(a => maitriseArme(f, a));
  const armes = [tout("c") && "armes courantes", tout("g") && "armes de guerre",
    ...ARMES.filter(a => !tout(a.cat) && maitriseArme(f, a)).map(a => a.nom.toLowerCase())].filter(Boolean);
  const armures = [["legere", "armures légères"], ["intermediaire", "armures intermédiaires"], ["lourde", "armures lourdes"], ["bouclier", "boucliers"]]
    .filter(([c]) => maitriseArmure(f, c)).map(x => x[1]);
  return { armes, armures };
}
// Arme nommée dans un texte (« Attaque à la hache à deux mains ») : le nom le plus long gagne
function armeDans(texte) {
  const t = " " + sansAccentsRegles(texte).replace(/[’']/g, " ") + " ";
  let meilleure = null;
  for (const a of ARMES) {
    const variantes = [a.nom, a.nom.replace(/^(\S+).*/, "$1")].map(x => sansAccentsRegles(x).replace(/[’']/g, " "));
    const n = variantes[0];
    if (t.includes(" " + n + " ") && (!meilleure || n.length > meilleure.n.length)) meilleure = { a, n };
  }
  if (meilleure) return meilleure.a;
  // « la hache » → Hache d'armes ou Hache à deux mains selon l'inventaire : on laisse l'appelant choisir
  return null;
}
const CARAC_LANCEUR = { barde: "CHA", ensorceleur: "CHA", occultiste: "CHA", paladin: "CHA", clerc: "SAG", druide: "SAG", rodeur: "SAG", magicien: "INT" };
const bonusRage = n => n >= 16 ? 4 : n >= 9 ? 3 : 2;
// Bonus d'attaque et dés de dégâts d'une arme (ou d'un sort d'attaque) pour une fiche
function calculerAttaque(f, nomJet, deuxMains = false) {
  const mod = c => modificateur(f.caracs?.[c] ?? 10), maitrise = bonusMaitrise(f.niveau || 1);
  const t = sansAccentsRegles(nomJet), capa = sansAccentsRegles((f.capacites || []).join(" "));
  // Forme sauvage : les attaques sont celles de la bête (morsure, griffes…), pas celles des armes, qui ont fusionné avec elle
  const bete = beteDe(f);
  if (bete) {
    const l = attaquesBete(bete), a = l.find(x => t.includes(sansAccentsRegles(x.nom).replace(/s$/, ""))) || l[0];
    return a ? { arme: a.nom, bete: a.texte, type: a.type, distance: a.distance, de: (a.degats.match(/\d+d\d+/) || ["1d4"])[0], attaque: a.attaque, degats: a.degats,
      detail: `${a.nom} (${bete.nom})`, detailDegats: `${a.nom} (${bete.nom})` } : null;
  }
  // Arme : dans le nom du jet, sinon une seule arme de ce genre dans l'inventaire
  let arme = armeDans(nomJet);
  const objet = (f.inventaire || []).find(o => arme && sansAccentsRegles(o).includes(sansAccentsRegles(arme.nom)));
  if (!arme) {
    const mot = (t.match(/\b(hache|epee|arc|arbalete|marteau|lance|masse|dague|baton|fleau|pic)\b/) || [])[1];
    const candidates = mot ? (f.inventaire || []).map(o => armeDans(o)).filter(a => a && sansAccentsRegles(a.nom).startsWith(mot)) : [];
    if (candidates.length === 1) arme = candidates[0];
  }
  if (arme) {
    const objetArme = objet || (f.inventaire || []).find(o => sansAccentsRegles(o).includes(sansAccentsRegles(arme.nom))) || "";
    const magie = +((sansAccentsRegles(objetArme).match(/\+\s*(\d)/) || [])[1] || 0);
    // Le nom de l'arme ne compte pas comme un lancer : « Attaque à la lance » est un coup au corps à corps, « Je lance ma lance » un jet
    const nomArme = sansAccentsRegles(arme.nom), dernier = [...t.matchAll(new RegExp(`\\b${nomArme}\\b`, "g"))].pop(), geste = dernier ? t.slice(0, dernier.index) + t.slice(dernier.index + nomArme.length) : t;
    const distance = arme.portee === "d" || (/lancer/.test(arme.props) && /lance|jette|distance/.test(geste) && !/corps a corps/.test(t));
    // Arts martiaux : armes de moine = épée courte et armes courantes de corps à corps sans « lourde » ni « deux mains »
    const moine = classesDeFiche(f).find(c => c.id === "moine");
    const armeDeMoine = moine && (arme.nom === "Épée courte" || (arme.cat === "c" && arme.portee === "m" && !/lourde|deux mains/.test(arme.props)));
    const carac = arme.props.includes("finesse") || armeDeMoine ? (mod("DEX") >= mod("FOR") ? "DEX" : "FOR") : arme.portee === "d" ? "DEX" : "FOR";
    const m = mod(carac), maitrisee = maitriseArme(f, arme);
    const archerie = arme.portee === "d" && /archerie/.test(capa) ? 2 : 0;
    const enRage = (f.etats || []).some(e => /^rage/i.test(sansAccentsRegles(e))) && carac === "FOR" && !distance;
    const duel = /\bduel\b/.test(capa) && arme.portee === "m" && !arme.props.includes("deux mains") && !deuxMains ? 2 : 0;
    let de = (deuxMains || /deux mains/.test(t)) && arme.polyvalent ? arme.polyvalent : arme.de;
    if (armeDeMoine) {
      const n = moine.niveau, arts = n >= 17 ? "1d10" : n >= 11 ? "1d8" : n >= 5 ? "1d6" : "1d4";
      if (+arts.split("d")[1] > +(de.split("d")[1] || 0) && !/^2d/.test(de)) de = arts;
    }
    // Combat à deux armes : l'attaque de la seconde arme (action bonus) n'ajoute pas le modificateur aux dégâts, sauf avec ce style
    const seconde = !armeDeMoine && arme.portee === "m" && /legere/.test(sansAccentsRegles(arme.props)) && /seconde arme|deuxieme arme|main gauche|main secondaire|action bonus/.test(t)
      && !/style de combat[^|]*deux armes|combat a deux armes/.test(capa);
    const mDegats = seconde ? Math.min(0, m) : m;
    const bonusDegats = mDegats + magie + duel + (enRage ? bonusRage(classesDeFiche(f).find(c => c.id === "barbare")?.niveau || 1) : 0);
    return { arme: arme.nom, seconde, type: arme.type, distance, de, finesseOuDistance: arme.props.includes("finesse") || arme.portee === "d",
      deuxMainsStyle: /arme a deux mains/.test(capa) && arme.portee === "m" && (arme.props.includes("deux mains") || ((deuxMains || /deux mains/.test(t)) && !!arme.polyvalent)),
      attaque: m + (maitrisee ? maitrise : 0) + magie + archerie,
      degats: `${de}${bonusDegats ? (bonusDegats > 0 ? "+" : "") + bonusDegats : ""}`,
      detail: `${NOMS_CARACS[carac]} ${signe(m)}${maitrisee ? `, maîtrise +${maitrise}` : ", arme non maîtrisée"}${magie ? `, magique +${magie}` : ""}${archerie ? ", Archerie +2" : ""}`,
      detailDegats: `${de} de l'arme, ${seconde ? "seconde arme : sans modificateur" : `${NOMS_CARACS[carac]} ${signe(m)}`}${magie ? `, magique +${magie}` : ""}${duel ? ", Duel +2" : ""}${enRage ? `, Rage +${bonusRage(classesDeFiche(f).find(c => c.id === "barbare")?.niveau || 1)}` : ""}` };
  }
  // Fioles lancées (action « Utiliser un objet ») : attaque improvisée à distance avec la Dextérité, sans maîtrise
  const fiole = /feu gregeois|feu d.alchimiste/.test(t) ? ["Feu grégeois", "1d4", "feu"] : /fiole d.acide|\bacide\b/.test(t) && /fiole|flacon|lance|jet/.test(t) && !/aspersion|fleche/.test(t) ? ["Fiole d'acide", "2d6", "acide"] : /eau benite/.test(t) ? ["Eau bénite", "2d6", "radiants"] : null;
  if (fiole) return { arme: fiole[0], fiole: true, type: fiole[2], distance: true, attaque: mod("DEX"), degats: fiole[1], de: fiole[1], detail: `arme improvisée : ${NOMS_CARACS.DEX} ${signe(mod("DEX"))}`, detailDegats: `${fiole[1]} de la fiole` };
  // Mains nues : arts martiaux du moine (Dextérité possible, dé d'arts martiaux), sinon 1 + Force
  if (/mains nues|\bpoing|coup de pied|deluge de coups|frappe a mains/.test(t)) {
    const moine = classesDeFiche(f).find(c => c.id === "moine");
    const carac = moine && mod("DEX") > mod("FOR") ? "DEX" : "FOR", m = mod(carac);
    return { arme: "mains nues", type: "contondants", distance: false, attaque: m + maitrise,
      degats: moine ? `${deArtsMartiaux(moine.niveau)}${m ? signe(m) : ""}` : `${Math.max(1, 1 + m)}`,
      detail: `${NOMS_CARACS[carac]} ${signe(m)}, maîtrise +${maitrise}`, detailDegats: moine ? `arts martiaux ${deArtsMartiaux(moine.niveau)}, ${NOMS_CARACS[carac]} ${signe(m)}` : "1 + Force" };
  }
  // Sort à jet d'attaque : maîtrise + caractéristique de lanceur
  if (/sort|trait de feu|rayon|decharge occulte|contact glacial|poigne electrique|projectile|orbe|eclair tracant|flammes|fouet epineux|trait ensorcele/.test(t)) {
    const c = classesDeFiche(f).map(x => CARAC_LANCEUR[x.id]).find(Boolean);
    if (c) return { sort: true, attaque: mod(c) + maitrise, detail: `attaque de sort : ${NOMS_CARACS[c]} ${signe(mod(c))}, maîtrise +${maitrise}` };
  }
  return null;
}

// ================= Ressources de classe (Manuel des joueurs) =================
// → { nom: { max, recharge: "court" | "long" } }
function ressourcesMax(f) {
  const r = {}, mod = c => modificateur(f.caracs?.[c] ?? 10);
  const ajout = (nom, max, recharge) => { if (max > 0) r[nom] = { max, recharge }; };
  for (const c of classesDeFiche(f)) {
    const n = c.niveau;
    if (c.id === "barbare") ajout("Rage", n >= 20 ? 99 : n >= 17 ? 6 : n >= 12 ? 5 : n >= 6 ? 4 : n >= 3 ? 3 : 2, "long");
    if (c.id === "guerrier") { ajout("Second souffle", 1, "court"); if (n >= 2) ajout("Fougue", n >= 17 ? 2 : 1, "court"); if (n >= 9) ajout("Indomptable", n >= 17 ? 3 : n >= 13 ? 2 : 1, "long"); }
    if (c.id === "moine" && n >= 2) ajout("Points de ki", n, "court");
    if (c.id === "paladin") { ajout("Imposition des mains (PV)", 5 * n, "long"); ajout("Sens divin", 1 + Math.max(0, mod("CHA")), "long"); if (n >= 3) ajout("Canalisation divine", 1, "court"); }
    if (c.id === "clerc" && n >= 2) ajout("Canalisation divine", n >= 18 ? 3 : n >= 6 ? 2 : 1, "court");
    if (c.id === "barde") ajout("Inspiration bardique", Math.max(1, mod("CHA")), n >= 5 ? "court" : "long");
    if (c.id === "druide" && n >= 2) ajout("Forme sauvage", 2, "court");
    if (c.id === "ensorceleur" && n >= 2) ajout("Points de sorcellerie", n, "long");
    if (c.id === "magicien") ajout("Restauration arcanique", 1, "long");
    if (c.id === "roublard" && n >= 20) ajout("Coup de chance", 1, "court");
  }
  const p = sansAccentsRegles(f.peuple || ""), capa = sansAccentsRegles((f.capacites || []).join(" "));
  if (/drakeide/.test(p)) ajout("Souffle draconique", 1, "court");
  if (/demi-orc|demi orc/.test(p)) ajout("Endurance implacable", 1, "long");
  if (/don — chanceux|don - chanceux|\bchanceux\b/.test(capa)) ajout("Points de chance", 3, "long");
  return r;
}

// ================= Peuples : vision, résistances, capacité de charge =================
function sensDePeuple(peuple) {
  const p = sansAccentsRegles(peuple || "");
  if (/drow|elfe noir/.test(p)) return "vision dans le noir 36 m";
  if (/elfe|nain|gnome|demi-orc|demi orc|tieffelin/.test(p)) return "vision dans le noir 18 m";
  return "";
}
function resistancesDePeuple(peuple) {
  const p = sansAccentsRegles(peuple || "");
  if (/tieffelin/.test(p)) return ["feu"];
  if (/nain|robuste/.test(p)) return ["poison"];
  if (/drakeide/.test(p)) {
    const couleur = { noir: "acide", cuivre: "acide", bleu: "foudre", bronze: "foudre", airain: "feu", or: "feu", rouge: "feu", argent: "froid", blanc: "froid", vert: "poison" };
    const k = Object.keys(couleur).find(c => p.includes(c));
    return k ? [couleur[k]] : [];
  }
  return [];
}
// Un halfelin est enregistré sous le nom de sa variante (« Pied-léger », « Robuste »)
const estHalfelin = peuple => /halfelin|pied.leger|\brobuste\b/.test(sansAccentsRegles(peuple || ""));
const estPetitPeuple = peuple => estHalfelin(peuple) || /\bnain\b|gnome/.test(sansAccentsRegles(peuple || ""));
// Avantages permanents aux sauvegardes (peuple, classe) selon ce qui les provoque → liste de raisons
function avantagesSauvegarde(f, carac, contexte = "", magie = false) {
  const p = sansAccentsRegles(f.peuple || ""), c = sansAccentsRegles(contexte), r = [];
  if ((/\bnain\b/.test(p) || /\brobuste\b/.test(p)) && /poison/.test(c)) r.push("résistance au poison (peuple)");
  if (/elfe|drow/.test(p) && /charm/.test(c)) r.push("ascendance féerique");
  if (estHalfelin(p) && /effray|peur|terreur|effroi/.test(c)) r.push("brave (halfelin)");
  if (/gnome/.test(p) && magie && ["INT", "SAG", "CHA"].includes(carac)) r.push("ruse gnome");
  const barbare = classesDeFiche(f).find(x => x.id === "barbare");
  if (carac === "DEX" && barbare?.niveau >= 2 && !(f.etats || []).some(e => /^(aveugl|assourdi|neutralis|paralys|etourdi|inconscient)/.test(sansAccentsRegles(e)))) r.push("sens du danger");
  return r;
}
// Bonus d'un test de compétence ou de caractéristique d'après la fiche (null si le nom du jet n'en désigne pas une seule)
function bonusTestFiche(f, nomJet) {
  const t = sansAccentsRegles(nomJet), mod = c => modificateur(f.caracs?.[c] ?? 10);
  const barde = classesDeFiche(f).find(c => c.id === "barde");
  const touche = barde?.niveau >= 2 ? Math.floor(bonusMaitrise(f.niveau || 1) / 2) : 0;
  // Initiative : un test de Dextérité (Touche-à-tout du barde, don Vigilant)
  if (/\binitiative\b/.test(t)) {
    const vigilant = (f.capacites || []).some(c => /^don\s*[—:-]\s*vigilant/i.test(c)) ? 5 : 0;
    return { bonus: mod("DEX") + touche + vigilant, detail: `initiative : Dextérité ${signe(mod("DEX"))}${touche ? `, Touche-à-tout +${touche}` : ""}${vigilant ? ", Vigilant +5" : ""}` };
  }
  const comps = Object.keys(COMP_CARAC).filter(c => new RegExp(`\\b${sansAccentsRegles(c)}\\b`).test(t));
  // Forme sauvage : Force, Dextérité et Constitution de la bête (l'esprit reste celui du druide)
  const bete = beteDe(f);
  if (bete && comps.length === 1) {
    const c = COMP_CARAC[comps[0]], x = (bete.competences || "").match(new RegExp(`${comps[0]}\\s*([+\\-−]\\s*\\d+)`, "i")), b = x ? +x[1].replace(/\s/g, "").replace("−", "-") : null;
    const maitrise = (f.competences || []).some(l => sansAccentsRegles(l).startsWith(sansAccentsRegles(comps[0]))) ? bonusMaitrise(f.niveau || 1) : 0;
    if (/FOR|DEX|CON/.test(c)) return { bonus: Math.max(b ?? -9, modificateur(bete.caracs?.[c] ?? 10) + maitrise), detail: `${comps[0]} (${bete.nom})` };
    if (b != null && b > mod(c) + maitrise) return { bonus: b, detail: `${comps[0]} (${bete.nom})` };
  }
  if (comps.length !== 1 || /outils|instrument|vehicule/.test(t)) return null;
  const ligne = (f.competences || []).find(x => sansAccentsRegles(x).startsWith(sansAccentsRegles(comps[0])));
  const n = ligne && String(ligne).match(/([+\-−])\s*(\d+)/);
  if (n) return { bonus: (n[1] === "+" ? 1 : -1) * +n[2], detail: comps[0] };
  if (ligne) return null;
  return { bonus: mod(COMP_CARAC[comps[0]]) + touche, detail: `${comps[0]}, non maîtrisée${touche ? `, Touche-à-tout +${touche}` : ""}` };
}
// Capacité de charge : Force × 7,5 kg (Manuel des joueurs, version métrique)
const capaciteCharge = f => Math.round((f.caracs?.FOR ?? 10) * 7.5);
// Épuisement (niveaux 1 à 6)
const EFFETS_EPUISEMENT = ["", "désavantage aux tests de caractéristique", "vitesse divisée par deux", "désavantage aux jets d'attaque et de sauvegarde",
  "maximum de points de vie divisé par deux", "vitesse réduite à 0", "mort"];

// ================= Sorts : noms du SRD 5.1 et listes de classe =================
// Quelques sorts portent un autre nom dans le SRD ; ceux du seul Manuel des joueurs restent proposés (gérés par le MJ)
const RENOMMAGES_SORTS = { "Passer sans trace": "Passage sans trace", "Fouet d'épines": "Fouet épineux", "Fouet d’épines": "Fouet épineux", "Épargner les mourants": "Stabilisation", "Éclair traçant": "Rayon traçant", "Fou rire de Tasha": "Fou rire",
  "Disque flottant de Tenser": "Disque flottant", "Sphère résiliente d'Otiluke": "Sphère résiliente", "Sphère résiliente d’Otiluke": "Sphère résiliente", "Sphère enflammée": "Sphère de feu", "Création ou destruction d'eau": "Création ou destruction d’eau",
  "Purification de nourriture et d'eau": "Purification de la nourriture et de l’eau" };
// Même sort, autre traduction (Manuel des joueurs, AideDD, anciennes éditions) : « Pas brumeux » = « Foulée brumeuse »
const ALIAS_SORTS = { "Foulée brumeuse": ["Pas brumeux"], "Aspersion acide": ["Aspersion d'acide"], "Flammes": ["Produire une flamme", "Produire des flammes"], "Moquerie cruelle": ["Moquerie vicieuse"],
  "Décharge occulte": ["Explosion occulte"], "Soins": ["Soin des blessures", "Soigner les blessures"], "Mot de guérison": ["Mots de guérison", "Parole de guérison"], "Rayon traçant": ["Trait guidé", "Éclair guidé"], "Blessure": ["Infliger des blessures"],
  "Charme-personne": ["Charme personne", "Charmer une personne"], "Couleurs dansantes": ["Éventail de couleurs"], "Armure du mage": ["Armure de mage"], "Projectile magique": ["Missile magique", "Projectiles magiques", "Trait magique"], "Nappe de brouillard": ["Brouillard"],
  "Simulacre de vie": ["Fausse vie"], "Feuille morte": ["Chute de plume", "Léger comme une plume"], "Appel de familier": ["Trouver un familier"], "Repli expéditif": ["Retraite expéditive"], "Fou rire": ["Rire hideux"], "Lueurs féeriques": ["Lueur féerique"],
  "Maléfice": ["Hex"], "Restauration partielle": ["Restauration inférieure"], "Immobilisation de personne": ["Immobiliser un humanoïde", "Immobiliser une personne"], "Ténèbres": ["Obscurité"], "Localisation d’objet": ["Localiser un objet"],
  "Rayon ardent": ["Rayons ardents"], "Fracassement": ["Brisement"], "Métal brûlant": ["Chauffer le métal"], "Éclair": ["Foudre"], "Contresort": ["Contre-sort"], "Dissipation de la magie": ["Dissiper la magie"], "Terreur": ["Peur"],
  "Caresse du vampire": ["Toucher vampirique"], "Respiration aquatique": ["Respiration subaquatique"], "Marche sur l’onde": ["Marche sur l'eau"], "Esprits gardiens": ["Gardiens spirituels"], "Retour à la vie": ["Revigorer", "Réanimation"],
  "Délivrance des malédictions": ["Lever une malédiction"], "Don des langues": ["Langues"], "Communication à distance": ["Envoi de message"], "Domination de personne": ["Dominer un humanoïde"], "Brume mortelle": ["Nuage létal"], "Colonne de flamme": ["Frappe de flamme"],
  "Assistance": ["Guidance"], "Main arcanique": ["Main de Bigby"], "Poigne électrique": ["Poigne foudroyante"] };
const aliasDuSort = nom => ALIAS_SORTS[Object.keys(ALIAS_SORTS).find(k => sansAccentsRegles(k).replace(/[’']/g, "'") === sansAccentsRegles(nom || "").replace(/[’']/g, "'"))] || [];
// Nom de sort écrit par le MJ → nom de la liste de l'application : alias connus, puis sans le nom du mage
// qui l'a créé (« Sphère résiliente d'Otiluke » → « Sphère résiliente », « Main de Bigby » → « Main »… si ce sort existe)
let INDEX_NOMS_SORTS = null;
const renommerSort = n => {
  const r = RENOMMAGES_SORTS[n] || n;
  if (typeof SORTS_SRD === "undefined" || !r) return r;
  const cle = t => sansAccentsRegles(String(t)).replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
  INDEX_NOMS_SORTS ||= new Map([...Object.entries(ALIAS_SORTS).flatMap(([nom, l]) => l.map(a => [cle(a), (SORTS_SRD.find(s => cle(s.nom) === cle(nom)) || { nom }).nom])), ...SORTS_SRD.map(s => [cle(s.nom), s.nom])]);
  const k = cle(r);
  if (INDEX_NOMS_SORTS.has(k)) return INDEX_NOMS_SORTS.get(k);
  const sans = k.replace(/\s+(?:de |d')\s*[a-z-]+$/, "");
  return sans !== k && INDEX_NOMS_SORTS.has(sans) ? INDEX_NOMS_SORTS.get(sans) : r;
};
const sortsSRDDeClasse = (id, niveau) => (typeof SORTS_SRD !== "undefined" ? SORTS_SRD : [])
  .filter(s => s.niveau === niveau && s.classes.includes(id === "rodeur" ? "rôdeur" : id)).map(s => s.nom);
const parNomFr = (a, b) => a.localeCompare(b, "fr");
for (const c of Object.keys(TOURS)) TOURS[c] = [...new Set([...sortsSRDDeClasse(c, 0), ...TOURS[c].map(renommerSort)])].sort(parNomFr);
for (const c of Object.keys(SORTS_1)) SORTS_1[c] = [...new Set([...sortsSRDDeClasse(c, 1), ...SORTS_1[c].map(renommerSort)])].sort(parNomFr);
for (const c of Object.keys(CONSEIL_SORTS)) CONSEIL_SORTS[c] = CONSEIL_SORTS[c].map(renommerSort);
Object.values(SOUS_CLASSES_N1).forEach(sc => sc.options.forEach(o => ["sorts", "sorts1", "tours"].forEach(k => { if (o[k]) o[k] = o[k].map(renommerSort); })));
Object.entries(RENOMMAGES_SORTS).forEach(([a, b]) => { if (DESC_SORTS[a] && !DESC_SORTS[b]) DESC_SORTS[b] = DESC_SORTS[a]; });
// Description courte d'un sort du SRD absent de la liste écrite à la main : sa première phrase
(typeof SORTS_SRD !== "undefined" ? SORTS_SRD : []).forEach(s => {
  if (!DESC_SORTS[s.nom]) { const p = s.texte.split(/(?<=\.)\s/)[0]; DESC_SORTS[s.nom] = p.length > 90 ? p.slice(0, 87).replace(/\s\S*$/, "") + "…" : p; }
});
TOURS_TOUS = new Set(Object.values(TOURS).flat());

// ================= Capacités de classe du SRD (web/capacites.js) =================
const resumeCapacite = c => {
  const phrases = c.texte.split(/(?<=[.!?])\s+/);
  let r = ""; for (const p of phrases) { if ((r + " " + p).length > 260 && r) break; r = (r + " " + p).trim(); }
  return `${c.nom} — ${r}`;
};
// Sous-classe du SRD correspondant à celle de la fiche (« Domaine de la Vie », « Lignée draconique (ancêtre rouge) »…)
function sousClasseSRD(classeId, nomSousClasse) {
  const sc = typeof CAPACITES_SRD !== "undefined" && CAPACITES_SRD[classeId]?.sousClasse;
  if (!sc || !nomSousClasse) return null;
  // (la « Voie de la Paume » du SRD est la « Voie de la Main Ouverte » du Manuel des joueurs)
  const a = sansAccentsRegles(sc.nom).replace(/[’']/g, " "), b = sansAccentsRegles(nomSousClasse).replace(/[’']/g, " ").replace(/main ouverte/, "paume");
  const motCle = a.split(" ").filter(m => m.length > 3 && !["voie", "college", "domaine", "cercle", "lignee", "ecole", "serment", "tradition"].includes(m)).pop();
  return b.includes(a) || (motCle && b.includes(motCle)) ? sc : null;
}
// Capacités gagnées à un niveau de classe donné
function capacitesAuNiveau(classeId, niveau, nomSousClasse) {
  if (typeof CAPACITES_SRD === "undefined" || !CAPACITES_SRD[classeId]) return [];
  const base = CAPACITES_SRD[classeId].capacites.filter(c => c.niveau === niveau);
  const sc = sousClasseSRD(classeId, nomSousClasse);
  return [...base, ...(sc ? sc.capacites.filter(c => c.niveau === niveau) : [])];
}
// Pouvoirs de la voie choisie (magicien évocateur : Façonneur de sorts…). La voie se choisit pendant la montée de niveau :
// ses premiers pouvoirs s'ajoutent donc après ce choix. Répare aussi les fiches déjà créées. Renvoie les noms ajoutés.
function completerVoie(f) {
  if (!f?.sousClasse) return [];
  const net = t => sansAccentsRegles(t).replace(/[’']/g, " ").trim(), racines = t => new Set((net(t).match(/[a-z]{5,}/g) || []).slice(0, 40).map(m => m.slice(0, 5)));
  const ajouts = [];
  for (const c of classesDeFiche(f)) {
    // (domaine, origine et protecteur se choisissent à la création, avec leurs pouvoirs)
    if (["clerc", "ensorceleur", "occultiste"].includes(c.id)) continue;
    const sc = sousClasseSRD(c.id, f.sousClasse); if (!sc) continue;
    for (const p of sc.capacites) {
      if (p.niveau > c.niveau) continue;
      const nom = net(p.nom), r = racines(`${p.nom} ${p.texte}`);
      // Déjà sur la fiche, sous ce nom ou décrit autrement par le MJ
      if ((f.capacites || []).some(x => { if (net(x).includes(nom)) return true; const q = [...racines(x)]; return q.length >= 5 && q.filter(m => r.has(m)).length / q.length >= 0.6; })) continue;
      ajouts.push(p);
    }
  }
  if (ajouts.length) f.capacites = [...(f.capacites || []), ...ajouts.map(resumeCapacite)];
  return ajouts.map(p => p.nom);
}
// Attaques par action Attaquer (Attaque supplémentaire ; ne s'additionnent pas en multiclasse)
function attaquesParAction(f) {
  let n = 1;
  if (beteDe(f)?.actions?.some(a => /attaques multiples/i.test(a.nom) && /deux attaques/i.test(a.texte))) n = 2;
  for (const c of classesDeFiche(f)) {
    if (c.id === "guerrier") n = Math.max(n, c.niveau >= 20 ? 4 : c.niveau >= 11 ? 3 : c.niveau >= 5 ? 2 : 1);
    if (["barbare", "paladin", "rodeur", "moine"].includes(c.id) && c.niveau >= 5) n = Math.max(n, 2);
  }
  return n;
}
const deInspirationBardique = n => n >= 15 ? "1d12" : n >= 10 ? "1d10" : n >= 5 ? "1d8" : "1d6";
const desSournoise = n => `${Math.ceil(n / 2)}d6`;
const deArtsMartiaux = n => n >= 17 ? "1d10" : n >= 11 ? "1d8" : n >= 5 ? "1d6" : "1d4";

// Styles de combat (guerrier au niveau 1 ; paladin et rôdeur au niveau 2)
const STYLES_COMBAT = [
  { nom: "Archerie", desc: "+2 aux jets d'attaque avec une arme à distance." },
  { nom: "Défense", desc: "+1 à la CA quand il porte une armure." },
  { nom: "Duel", desc: "+2 aux dégâts avec une arme de corps à corps tenue d'une seule main, sans autre arme." },
  { nom: "Arme à deux mains", desc: "Relance les 1 et les 2 aux dés de dégâts d'une arme tenue à deux mains." },
  { nom: "Combat à deux armes", desc: "Ajoute son modificateur aux dégâts de l'attaque de sa seconde arme." },
  { nom: "Protection", desc: "Avec un bouclier, impose le désavantage à un ennemi qui attaque un allié proche (réaction)." },
];

// Apparence (et surtout le genre) donnée au MJ même si le portrait n'a pas encore été peint (ou a échoué) :
// un remplaçant validé vite arrivait sans « une jeune femme… » et le MJ parlait d'elle au masculin
function apparenceChoix(choix) {
  if (choix.apparence) return choix.apparence;
  if (!choix.genre || typeof Portraits === "undefined") return "";
  try { return (choix.apparence = Portraits.apparence(choix).texte); } catch { return ""; }
}
