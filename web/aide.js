// Aide et règles de D&D 5e pour débutants (Manuel des joueurs, termes de la version française)

const COMPETENCES = {
  FOR: ["Athlétisme"],
  DEX: ["Acrobaties", "Discrétion", "Escamotage"],
  CON: [],
  INT: ["Arcanes", "Histoire", "Investigation", "Nature", "Religion"],
  SAG: ["Dressage", "Intuition", "Médecine", "Perception", "Survie"],
  CHA: ["Intimidation", "Persuasion", "Représentation", "Tromperie"],
};

const EXPLICATIONS_COMPETENCES = {
  "Athlétisme": "grimper une falaise, nager dans un courant, sauter un ravin, lutter au corps à corps.",
  "Acrobaties": "garder l'équilibre sur une poutre, faire une roulade, retomber sur ses pieds, se dégager d'une prise par la souplesse.",
  "Discrétion": "se cacher, se déplacer sans bruit, suivre quelqu'un sans être vu.",
  "Escamotage": "voler dans une poche, cacher un objet sur soi, faire un tour de passe-passe.",
  "Arcanes": "reconnaître un sort, un symbole magique, un objet enchanté ou une créature magique.",
  "Histoire": "se souvenir d'un roi, d'une guerre, d'une légende, d'une ruine ancienne.",
  "Investigation": "réfléchir à partir d'indices : fouiller une pièce avec méthode, comprendre un mécanisme, repérer une incohérence.",
  "Nature": "connaître les plantes, les animaux, le temps qu'il fera, le terrain.",
  "Religion": "connaître les dieux, les rites, les symboles sacrés, les morts-vivants.",
  "Dressage": "calmer un animal, le diriger, monter à cheval dans une situation difficile.",
  "Intuition": "deviner les intentions de quelqu'un, sentir qu'on vous ment.",
  "Médecine": "soigner une blessure, stabiliser un compagnon mourant, comprendre une maladie.",
  "Perception": "remarquer avec ses sens : entendre un bruit, voir une embuscade, sentir une odeur.",
  "Survie": "suivre des traces, chasser, trouver son chemin, survivre dans la nature.",
  "Intimidation": "faire peur, menacer, impressionner par la force ou la colère.",
  "Persuasion": "convaincre honnêtement, négocier, se faire des alliés.",
  "Représentation": "chanter, jouer d'un instrument, danser, divertir un public.",
  "Tromperie": "mentir, bluffer, se faire passer pour quelqu'un d'autre.",
};

const NOMS_LONGS = { FOR: "Force", DEX: "Dextérité", CON: "Constitution", INT: "Intelligence", SAG: "Sagesse", CHA: "Charisme" };

const AIDE = [
  { id: "debuter", titre: "🐉 C'est quoi D&D ?", html: `
    <p><b>Donjons et Dragons</b> est un <b>jeu de rôle</b> : une histoire qu'on invente ensemble, à voix haute, un peu comme un film dont vous êtes les héros. Il n'y a pas de plateau obligatoire et <b>on ne joue pas les uns contre les autres</b> : le groupe gagne ensemble en vivant une aventure.</p>
    <p><b>Chaque joueur incarne un personnage</b> (un « PJ », personnage joueur) : un nain guerrier, une elfe magicienne… Tu décris ce qu'il fait ou ce qu'il dit : « J'ouvre la porte doucement », « Je demande à l'aubergiste s'il a vu passer des voyageurs ».</p>
    <p><b>Le Maître du Jeu (MJ)</b> raconte le monde : il décrit les lieux, fait parler et agir tous les autres personnages (les « PNJ », personnages non joueurs : aubergistes, rois, monstres…) et décide de ce qui arrive. Ici, le MJ est une intelligence artificielle (Gemini) qui parle avec différentes voix. <b>L'application</b>, elle, joue le rôle de l'arbitre : elle lance les dés, tient les fiches, compte les points de vie, les sorts et les capacités, et vérifie que les règles sont respectées.</p>
    <p><b>Tu peux tout tenter</b> : il n'y a pas de liste d'actions obligatoire. Quand le résultat est sûr (marcher dans une rue, ouvrir une porte non verrouillée), ça réussit. Quand c'est <b>incertain et que ça compte</b> (escalader un mur glissant, convaincre un garde), on <b>lance un dé</b> pour savoir ce qui se passe.</p>
    <p><b>Un peu de vocabulaire</b> : une <b>campagne</b> est une longue aventure jouée en plusieurs soirées ; une <b>scène</b> est un moment de l'histoire (une discussion à la taverne, un combat…) ; la <b>fiche de personnage</b> rassemble tous ses chiffres. Ici, c'est l'application qui tient les fiches à jour pour vous.</p>
    <p><b>Quelles règles ?</b> La table suit la 5e édition de D&amp;D telle qu'elle est écrite dans le <b>Manuel des joueurs</b> de 2014 et le <b>Document de Référence du Système 5.1</b> (SRD). Voir aussi « Règles 2014 et 2025 ».</p>
    <p>Le plus important : <b>il n'y a pas de mauvaise façon de jouer</b>. Pose des questions au MJ, essaie des idées folles, et amuse-toi.</p>` },

  { id: "personnage", titre: "🧝 Créer ton personnage", html: `
    <p>Un personnage se construit avec quelques grands choix, posés <b>une question à la fois</b> par l'assistant de création. Chacun donne des capacités et des chiffres qui serviront pendant le jeu.</p>
    <p><b>1. Son physique</b> (pour son portrait) : homme ou femme, âge, carrure, cheveux, coiffure et un signe distinctif (cicatrice, tatouage…). Ces choix ne changent pas les règles.</p>
    <p><b>2. Le peuple</b> (on dit aussi la race) : humain, elfe, nain, halfelin, gnome, demi-elfe, demi-orc, drakéide, tieffelin… Il donne des <b>bonus</b> à certaines caractéristiques, une <b>vitesse</b> et des talents naturels : vision dans le noir des elfes et des nains, résistance au poison des nains, souffle des drakéides, résistance au feu des tieffelins… L'application les ajoute elle-même à la fiche (sens, résistances).</p>
    <p><b>3. La classe</b> : son « métier » d'aventurier, le choix le plus important. Elle décide de ce qu'il sait faire : le <b>guerrier</b> se bat avec des armes et des armures lourdes, le <b>magicien</b> lance des sorts appris dans un grimoire, le <b>roublard</b> est discret et frappe là où ça fait mal, le <b>clerc</b> soigne grâce à son dieu… Elle donne aussi son <b>dé de vie</b>, ses <b>maîtrises</b> (armures, armes, sauvegardes, compétences) et ses capacités.</p>
    <p><b>4. Les caractéristiques</b> : les six valeurs (Force, Dextérité…), réparties avec le tableau standard (15, 14, 13, 12, 10, 8) puis augmentées par le peuple.</p>
    <p><b>5. L'historique</b> : ce qu'il faisait avant de partir à l'aventure (soldat, noble, criminel…). Il apporte deux <b>compétences</b>, un peu d'équipement et des idées pour son caractère.</p>
    <p><b>6. L'alignement</b> : sa boussole morale. <b>Bon</b> ou <b>mauvais</b> dit s'il aide les autres ; <b>loyal</b> ou <b>chaotique</b> dit s'il respecte les règles et les promesses ou s'il suit ses envies. C'est un repère pour l'interpréter, pas une prison.</p>
    <p><b>7. Les sorts et l'équipement</b>, selon la classe.</p>
    <p><b>8. Le portrait</b> : à la fin, avant le récapitulatif de la fiche, Gemini peint un portrait d'après son physique, son peuple et sa classe ; il est différent à chaque fois. Le bouton « 🎨 Autre portrait » en peint un nouveau. Ce portrait apparaît ensuite sur sa fiche et pendant les combats.</p>
    <p><b>Le niveau</b> : un personnage commence au niveau 1 et peut monter jusqu'au niveau 20. À chaque niveau, il gagne des points de vie et de nouveaux pouvoirs (voir « Niveaux, expérience et équipement »).</p>
    <p><b>Règles optionnelles</b> (⚙️ Réglages › Règles optionnelles, à choisir de préférence avant la création) : les <b>dons</b> à la place d'une amélioration de caractéristiques, l'<b>humain variante</b> (+1 à deux caractéristiques, une compétence et un don au lieu de +1 partout) et le <b>multiclassage</b> (prendre un niveau dans une autre classe, avec 13 dans les caractéristiques demandées).</p>` },

  { id: "des", titre: "🎲 Les dés", html: `
    <p>D&amp;D utilise sept dés différents. Leur nom est un « d » suivi du nombre de faces : <b>d4</b> (une petite pyramide), <b>d6</b> (le dé classique), <b>d8</b>, <b>d10</b>, <b>d12</b>, <b>d20</b>, et <b>d100</b> (on lance deux d10 : un pour les dizaines, un pour les unités).</p>
    ${VISUELS.des}
    <p><b>Lire une formule</b> : « <b>2d6+3</b> » veut dire : lance <b>2</b> dés à <b>6</b> faces, additionne-les, puis <b>ajoute 3</b>. Si les dés font 4 et 5, le résultat est 4 + 5 + 3 = <b>12</b>.</p>
    <p><b>Le d20 est le dé du destin</b>. On le lance chaque fois qu'on veut savoir si une action réussit : attaquer, escalader, convaincre, résister à un poison… Plus le résultat est haut, mieux c'est. On y ajoute un <b>bonus</b>, puis on compare le total à un nombre à atteindre.</p>
    <p><b>Les autres dés</b> mesurent surtout une quantité : les <b>dégâts</b> d'une arme (une dague fait 1d4, une épée longue 1d8, une hache à deux mains 1d12), les <b>soins</b> d'un sort ou les <b>points de vie</b> gagnés.</p>
    <p><b>Arrondis</b> : en D&amp;D, quand on divise (la moitié des dégâts, par exemple), on arrondit toujours <b>vers le bas</b>.</p>
    <p><b>Ici</b> :</p>
    <ul>
      <li>Par défaut, la table lance les dés pour toi quand tu appuies sur un bouton 🎲, et affiche le détail du calcul. Le dé roule à l'écran en 3D (désactivable dans ⚙️ Réglages).</li>
      <li>Si vous préférez vos <b>vrais dés</b>, choisis « Dés des joueurs : vrais dés de la table » dans ⚙️ Réglages : chacun lance son dé et donne le chiffre (bouton, voix ou clavier) ; l'application ajoute les bonus et applique les règles. Le résultat montre ton dé, puis le total avec les bonus. Tu peux aussi annoncer ton chiffre avec ton action : « J'attaque le gobelin, j'ai fait 17 ».</li>
      <li>Les dés des monstres sont lancés par l'application et s'affichent dans <b>🎲 Dés lancés par la table</b>.</li>
    </ul>` },

  { id: "caracs", titre: "💪 Les six caractéristiques", html: `
    <p>Chaque personnage a six <b>caractéristiques</b> qui décrivent ses talents naturels. Chacune a une <b>valeur</b>, en général entre 8 (faible) et 18 (exceptionnel) ; 10 est la moyenne d'une personne ordinaire. Sans objet magique, elle ne dépasse pas 20.</p>
    <table>
      <tr><td><b>Force</b></td><td>Les muscles : soulever, pousser, frapper fort avec une épée ou une hache. Elle fixe aussi ce qu'on peut porter : Force × 7,5 kg.</td></tr>
      <tr><td><b>Dextérité</b></td><td>L'agilité et les réflexes : tirer à l'arc, esquiver, se faufiler. Elle rend plus difficile à toucher et sert à l'initiative.</td></tr>
      <tr><td><b>Constitution</b></td><td>L'endurance et la santé : elle donne des points de vie en plus et aide à résister au poison, au froid, à la fatigue, et à garder sa concentration sur un sort.</td></tr>
      <tr><td><b>Intelligence</b></td><td>La mémoire et la logique : connaissances, enquêtes. C'est la magie du magicien.</td></tr>
      <tr><td><b>Sagesse</b></td><td>Les sens et le bon sens : remarquer un danger, deviner un mensonge, soigner. C'est la magie du clerc, du druide et du rôdeur.</td></tr>
      <tr><td><b>Charisme</b></td><td>La présence et l'assurance : convaincre, mentir, impressionner. C'est la magie du barde, de l'ensorceleur, de l'occultiste et du paladin.</td></tr>
    </table>
    <p><b>Valeur et modificateur.</b> Pendant le jeu, on n'utilise presque jamais la valeur elle-même, mais son <b>modificateur</b> : le petit bonus (ou malus) qu'on ajoute au dé. Il se calcule ainsi : (valeur − 10) ÷ 2, arrondi vers le bas.</p>
    <table>
      <tr><td>Valeur</td><td>6–7</td><td>8–9</td><td>10–11</td><td>12–13</td><td>14–15</td><td>16–17</td><td>18–19</td><td>20</td></tr>
      <tr><td>Modificateur</td><td><b>−2</b></td><td><b>−1</b></td><td><b>+0</b></td><td><b>+1</b></td><td><b>+2</b></td><td><b>+3</b></td><td><b>+4</b></td><td><b>+5</b></td></tr>
    </table>
    ${VISUELS.modificateur}
    <p><b>Exemple</b> : Varga a une Force de 17, donc un modificateur de <b>+3</b>. Quand il frappe avec sa hache ou enfonce une porte, il ajoute 3 au résultat du d20.</p>
    <p>Chaque caractéristique est découpée en <b>compétences</b> plus précises : voir le sujet suivant.</p>` },

  { id: "competences", titre: "🧭 Les compétences", html: `
    <p><b>Pourquoi des « sous-sections » sous les caractéristiques ?</b> Une caractéristique est un <b>talent naturel</b> ; une compétence est un <b>domaine où ce talent a été entraîné</b>. Deux personnes peuvent être aussi agiles l'une que l'autre, mais une seule a appris à se cacher sans bruit.</p>
    <p><b>La maîtrise.</b> Chaque personnage <b>maîtrise</b> quelques compétences, données par sa classe et son historique. Quand il fait un test dans une compétence maîtrisée, il ajoute son <b>bonus de maîtrise</b> en plus du modificateur de caractéristique :</p>
    <table>
      <tr><td>Niveau</td><td>1–4</td><td>5–8</td><td>9–12</td><td>13–16</td><td>17–20</td></tr>
      <tr><td>Bonus de maîtrise</td><td><b>+2</b></td><td><b>+3</b></td><td><b>+4</b></td><td><b>+5</b></td><td><b>+6</b></td></tr>
    </table>
    <p><b>L'expertise</b> (roublard, barde) double le bonus de maîtrise pour quelques compétences choisies.</p>
    <p><b>Exemple</b> : Lorien et Varga ont tous les deux Dextérité 14 (+2). Lorien est roublard et maîtrise la Discrétion : pour se cacher, il lance d20 <b>+4</b> (+2 de Dextérité, +2 de maîtrise). Varga ne la maîtrise pas : il lance seulement d20 <b>+2</b>.</p>
    <p><b>Les 18 compétences</b>, rangées sous leur caractéristique :</p>
    <table>
      ${Object.entries(COMPETENCES).filter(([, l]) => l.length).map(([c, liste]) =>
        liste.map((k, i) => `<tr><td>${i === 0 ? `<b>${NOMS_LONGS[c]}</b>` : ""}</td><td><b>${k}</b> : ${EXPLICATIONS_COMPETENCES[k]}</td></tr>`).join("")).join("")}
    </table>
    <p>La <b>Constitution</b> n'a pas de compétence : on l'utilise directement pour tenir un effort long (courir des heures, retenir son souffle) et pour les jets de sauvegarde.</p>
    <p><b>Perception ou Investigation ?</b> La Perception, c'est <b>remarquer</b> quelque chose avec ses sens (« j'entends des pas »). L'Investigation, c'est <b>réfléchir</b> à ce qu'on a trouvé (« ces traces de griffes viennent du mur, donc il y a un passage secret »).</p>
    <p><b>La Perception passive</b> = 10 + bonus de Perception (+5 avec l'avantage, −5 avec le désavantage). Elle sert quand personne ne cherche activement : le MJ la compare au DD d'un piège ou d'un ennemi caché, sans jet. Elle est indiquée sur ta fiche 📜.</p>
    <p><b>Les outils</b> (outils de voleur, d'herboriste, instruments…) fonctionnent comme des compétences : maîtrisés, ils ajoutent le bonus de maîtrise.</p>
    <p>Pas besoin de connaître la liste par cœur : tu décris ce que tu fais, et le MJ choisit la bonne compétence et affiche le bouton 🎲 avec le bon bonus.</p>` },

  { id: "dd", titre: "🎯 Réussir ou rater (DD)", html: `
    <p><b>Quand lance-t-on le dé ?</b> Seulement quand le résultat est <b>incertain</b> et qu'un échec aurait des <b>conséquences</b>. Traverser une salle vide : pas de jet. La traverser en silence pendant que des gardes dorment : jet de Discrétion.</p>
    <p><b>Le calcul</b> : d20 + modificateur de caractéristique (+ bonus de maîtrise si la compétence est maîtrisée). On compare le total au <b>degré de difficulté (DD)</b>, un nombre choisi par le MJ selon la difficulté de l'action. Si le total est <b>égal ou supérieur</b> au DD, c'est réussi.</p>
    <table>
      <tr><td>Très facile</td><td><b>DD 5</b></td><td>sauter par-dessus une flaque</td></tr>
      <tr><td>Facile</td><td><b>DD 10</b></td><td>escalader une échelle de corde</td></tr>
      <tr><td>Moyen</td><td><b>DD 15</b></td><td>crocheter une serrure ordinaire</td></tr>
      <tr><td>Difficile</td><td><b>DD 20</b></td><td>nager dans un torrent en armure</td></tr>
      <tr><td>Très difficile</td><td><b>DD 25</b></td><td>convaincre un roi de céder son trône</td></tr>
      <tr><td>Presque impossible</td><td><b>DD 30</b></td><td>sauter par-dessus une rivière</td></tr>
    </table>
    <p><b>Exemple</b> : Lorien cherche un passage secret. Il lance le d20 et fait 12, ajoute +3 : total <b>15</b>. Le MJ avait fixé un DD de 13 : il trouve le passage.</p>
    <p><b>Les tests opposés</b> : quand deux créatures s'affrontent (bras de fer, se cacher face à un garde qui cherche, empoigner, bousculer), chacune fait son test et le plus haut total l'emporte. <b>En cas d'égalité, rien ne change</b> : la situation reste comme avant. Pour les oppositions de combat, l'application lance le dé du monstre et te dit le total à battre.</p>
    <p><b>Travailler ensemble</b> : un personnage qui aide un autre (action Aider) lui donne l'<b>avantage</b> à son test.</p>
    <p><b>Les tests de groupe</b> : quand tout le groupe tente la même chose (traverser un marais sans bruit), le groupe réussit si au moins la moitié des personnages réussissent.</p>
    <p>Le MJ garde souvent le DD <b>secret</b> : on découvre si on a réussi par la suite de l'histoire. Un échec n'arrête pas toujours tout : parfois l'action réussit, mais avec un coût ou une complication.</p>
    <p><b>Dans l'application</b> : le MJ fixe le DD <b>avant</b> le jet, puis c'est l'application qui compare et affiche « Réussi ! » ou « Raté… » : le MJ ne peut pas changer le DD après coup. Par défaut le DD reste secret. Pour le voir sur le bouton du jet (« 🎲 Kallista · Perception (+1) · <b>DD 12</b> »), active <b>⚙️ Réglages › Options de jeu › 🎯 Difficulté des tests</b>.</p>` },

  { id: "attaque", titre: "⚔️ Attaques et dégâts", html: `
    <p>Une attaque se fait en <b>deux jets</b> : un pour savoir si on <b>touche</b>, un pour savoir <b>combien de mal</b> on fait.</p>
    <p><b>1. Le jet d'attaque</b> : d20 + modificateur + bonus de maîtrise (si le personnage maîtrise cette arme). On touche si le total est <b>égal ou supérieur à la classe d'armure (CA)</b> de la cible.</p>
    <p><b>La classe d'armure</b>, c'est à quel point une créature est difficile à toucher : son armure, son bouclier, son agilité. Un gobelin a environ 15, un chevalier en armure complète 18 ou plus. Ta CA est calculée par l'application d'après l'armure que tu <b>portes</b> et ton bouclier (pas tout ce que tu transportes), ta Dextérité, ta classe et tes sorts (Armure du mage, Bouclier de la foi…).</p>
    <ul>
      <li>Armes de <b>corps à corps</b> (épée, hache, masse) : on utilise la <b>Force</b>.</li>
      <li>Armes <b>à distance</b> (arc, arbalète) : la <b>Dextérité</b>. Armes de <b>finesse</b> (dague, rapière, cimeterre) : au choix, Force ou Dextérité.</li>
      <li><b>Sorts</b> : la caractéristique magique de la classe (Intelligence pour le magicien, Sagesse pour le clerc, Charisme pour le barde…).</li>
      <li>Une armure <b>non maîtrisée</b> donne le désavantage aux attaques et aux tests et sauvegardes de Force et de Dextérité, et empêche de lancer des sorts.</li>
    </ul>
    <p><b>Portée</b> : une arme de corps à corps touche une cible au contact (1,50 m), ou à 3 m avec une arme à <b>allonge</b> (hallebarde, coutille, fouet). Une arme à distance a une <b>portée normale</b> et une <b>portée longue</b> (ex. arc court 24/96 m) : au-delà de la portée normale, désavantage ; au-delà de la portée longue, impossible. Tirer quand un ennemi est au contact donne aussi un désavantage. L'application mesure tout ça sur la grille.</p>
    ${VISUELS.portee}
    <p><b>Abri</b> : une cible derrière un obstacle bas (muret, caisse, autre créature) a un <b>demi-abri</b> : +2 à sa CA (et à ses sauvegardes de Dextérité). Un trois-quarts d'abri donne +5, un abri total empêche de la viser. L'application ajoute le demi-abri quand la ligne de tir passe par un obstacle.</p>
    <p><b>2. Le jet de dégâts</b>, seulement si l'attaque a touché : le dé de l'arme + le même modificateur. Le total est retiré aux <b>points de vie</b> de la cible. L'application recalcule le bonus et les dés d'après ta fiche : il suffit de nommer l'arme.</p>
    <p><b>Résistance, vulnérabilité, immunité</b> : une créature résistante à un type de dégâts (feu, froid, perforant…) n'en subit que la <b>moitié</b> ; vulnérable, le <b>double</b> ; immunisée, <b>aucun</b>. Beaucoup de monstres résistent aux armes non magiques : dis au MJ si ton arme est magique. L'application applique tout ça elle-même, pour les monstres comme pour les personnages (résistances de peuple, Rage…).</p>
    <p><b>Combat à deux armes</b> : avec une arme légère dans chaque main, on peut attaquer avec la seconde en action bonus, sans ajouter le modificateur aux dégâts (sauf s'il est négatif).</p>
    <p><b>Exemple</b> : Varga attaque un gobelin (CA 15) avec sa hache à deux mains. Jet d'attaque : il fait 11, +5 = <b>16</b>, il touche ! Dégâts : 1d12 + 3, il fait 7 + 3 = <b>10 dégâts</b>. Le gobelin, qui n'avait que 7 points de vie, s'effondre.</p>` },

  { id: "sauvegarde", titre: "🛡️ Jets de sauvegarde", html: `
    <p>Un <b>test</b>, c'est quand <b>ton personnage agit</b> (il escalade, il cherche, il convainc). Un <b>jet de sauvegarde</b>, c'est quand <b>quelque chose lui arrive</b> et qu'il essaie d'y <b>résister</b> : une boule de feu, un piège, un poison, un sort qui veut le contrôler.</p>
    <p><b>Le calcul</b> : d20 + modificateur de la caractéristique demandée (+ bonus de maîtrise si sa classe maîtrise cette sauvegarde). Si le total atteint le DD, le personnage résiste : il évite l'effet, ou subit seulement la moitié des dégâts.</p>
    <table>
      <tr><td><b>Dextérité</b></td><td>se jeter de côté : explosion, souffle de dragon, piège qui se déclenche.</td></tr>
      <tr><td><b>Constitution</b></td><td>encaisser : poison, maladie, froid extrême, garder sa concentration sur un sort.</td></tr>
      <tr><td><b>Sagesse</b></td><td>garder l'esprit clair : charme, peur, illusion, paralysie magique.</td></tr>
      <tr><td><b>Force</b></td><td>tenir bon : ne pas être repoussé, renversé ou emporté.</td></tr>
      <tr><td><b>Intelligence</b></td><td>résister à une attaque contre l'esprit ou à une illusion très puissante.</td></tr>
      <tr><td><b>Charisme</b></td><td>rester soi-même : résister à une possession ou à un bannissement.</td></tr>
    </table>
    <p>Chaque classe maîtrise <b>deux</b> jets de sauvegarde : Force et Constitution pour le guerrier, Intelligence et Sagesse pour le magicien, etc.</p>
    ${VISUELS.zone}
    <p><b>Ce qui change une sauvegarde</b> (appliqué par l'application) :</p>
    <ul>
      <li><b>Paralysé, étourdi, inconscient ou pétrifié</b> : échec automatique aux sauvegardes de Force et de Dextérité.</li>
      <li><b>Entravé</b> : désavantage aux sauvegardes de Dextérité. <b>Épuisement 3 ou plus</b> : désavantage à toutes les sauvegardes. Armure non maîtrisée : désavantage en Force et Dextérité.</li>
      <li><b>Esquive</b> (action Esquiver) : avantage aux sauvegardes de Dextérité.</li>
      <li><b>Inspiration bardique</b> : le dé s'ajoute tout seul à un jet raté qu'il peut sauver.</li>
    </ul>
    <p><b>Sauvegardes répétées</b> : beaucoup d'effets (paralysie d'Immobilisation de personne, poison d'une goule…) permettent de retenter la sauvegarde <b>à la fin de chacun de ses tours</b>. L'application crée ce bouton 🎲 toute seule à la fin de ton tour (voir « Durées et concentration »).</p>
    <p><b>Exemple</b> : un piège lance des flammes. Le MJ demande une sauvegarde de Dextérité DD 13. Lorien fait 9, +2 = 11 : raté, il subit tous les dégâts. Avec 13 ou plus, il n'en aurait subi que la moitié.</p>` },

  { id: "avantage", titre: "⬆️ Avantage et désavantage", html: `
    <p>Plutôt que d'ajouter des petits bonus partout, D&amp;D utilise une règle simple quand la situation aide ou gêne vraiment.</p>
    <p><b>Avantage</b> : on lance <b>deux d20</b> et on garde le <b>meilleur</b>. <b>Désavantage</b> : on lance deux d20 et on garde le <b>pire</b>. Ça vaut à peu près un bonus de <b>+5</b> ou un malus de −5.</p>
    ${VISUELS.avantage}
    <p><b>Ils ne s'additionnent pas</b> : trois raisons d'avoir l'avantage donnent toujours deux dés, pas quatre. Et si on a à la fois un avantage et un désavantage (même plusieurs d'un côté), ils s'annulent : on lance un seul d20.</p>
    <p><b>Ce que l'application applique toute seule aux attaques</b> :</p>
    <table>
      <tr><td><b>Avantage</b></td><td>attaquant invisible ; cible aveuglée, entravée, paralysée, étourdie, inconsciente ou pétrifiée ; cible à terre attaquée au corps à corps (à 1,50 m) ; attaquant aidé par un allié (action Aider) ; attaquant caché dans le noir (la cible ne le voit pas).</td></tr>
      <tr><td><b>Désavantage</b></td><td>attaquant aveuglé, empoisonné, à terre, entravé ou effrayé ; épuisement 3 ou plus ; armure non maîtrisée ; cible invisible ; cible à terre attaquée à distance ; cible qui esquive ; cible dans le noir (on ne la voit pas) ; tir au-delà de la portée normale ; tir avec un ennemi au contact.</td></tr>
    </table>
    <p><b>Sur les tests</b> : désavantage avec l'épuisement 1 ou plus, aux tests de Discrétion en armure lourde, et selon la situation (fouiller dans le noir…). L'<b>inspiration</b> donne l'avantage au jet de son choix.</p>
    <p>Ici, le bouton 🎲 indique « avec avantage » ou « avec désavantage » et la raison, et la table lance les deux dés pour toi.</p>` },

  { id: "naturel", titre: "✨ 20 et 1 naturels", html: `
    <p>Un résultat <b>naturel</b>, c'est le chiffre <b>affiché par le d20 lui-même</b>, avant d'ajouter les bonus. Un « 20 naturel » veut dire que le dé est tombé sur 20, le meilleur résultat possible ; un « 1 naturel », sur 1, le pire.</p>
    <p><b>20 naturel sur un jet d'attaque = coup critique.</b> L'attaque touche automatiquement, même un ennemi très bien protégé, et on lance <b>deux fois les dés de dégâts</b> (y compris ceux de l'Attaque sournoise ou du Châtiment divin). Le modificateur, lui, ne s'ajoute qu'une fois. Exemple : une épée longue fait normalement 1d8+3 ; en coup critique, elle fait 2d8+3. Le Champion fait un critique sur 19 ou 20, et le Critique brutal du barbare ajoute un dé.</p>
    ${VISUELS.critique}
    <p><b>Coup critique automatique</b> : un coup au corps à corps qui touche une cible <b>paralysée ou inconsciente</b> à 1,50 m est toujours un critique.</p>
    <p><b>1 naturel sur un jet d'attaque = raté automatique</b>, même avec un énorme bonus.</p>
    <p><b>Pour les tests et les jets de sauvegarde</b>, les règles officielles ne prévoient <b>pas</b> de réussite ou d'échec automatique : seul le total compte. Un 20 ne permet pas de sauter jusqu'à la lune ! Le MJ peut quand même raconter un moment spectaculaire sur un 20, ou une petite maladresse sur un 1.</p>
    <p>Ici, la table suit la règle officielle. Si ta table préfère que le 20 et le 1 comptent partout, active la <b>règle maison</b> dans ⚙️ Réglages › Options de jeu.</p>
    <p><b>Exception</b> : les <b>jets contre la mort</b>, quand un personnage est à 0 point de vie (voir « Points de vie, mort et repos »). Là, un 20 le relève avec 1 PV et un 1 compte comme deux échecs.</p>` },

  { id: "combat", titre: "🗡️ Le combat", html: `
    <p>Quand un combat commence, le jeu devient plus organisé : chacun joue <b>à son tour</b>.</p>
    <p><b>1. La surprise.</b> Si un camp tend une embuscade, le MJ compare sa Discrétion à la Perception passive de l'autre camp. Une créature <b>surprise</b> ne peut ni agir ni réagir pendant son premier tour.</p>
    <p><b>2. L'initiative.</b> Tout le monde lance d20 + modificateur de Dextérité. Le MJ demande le jet de chaque personnage ; l'application lance celle des monstres dès leur arrivée et donne l'ordre complet, du plus haut au plus bas : « ⚔️ Lorien › Gobelin 1 › Varga ».</p>
    <p><b>3. Le round.</b> Quand tout le monde a joué une fois, c'est un <b>round</b> (environ 6 secondes dans l'histoire), puis on recommence. 10 rounds = 1 minute.</p>
    <p><b>4. Ton tour.</b> Tu peux faire, dans l'ordre que tu veux :</p>
    <ul>
      <li><b>Un déplacement</b> jusqu'à ta vitesse (en général 9 m, 7,50 m pour les nains, halfelins et gnomes), en plusieurs fois si tu veux (avancer, frapper, reculer). Se relever quand on est à terre coûte la moitié de sa vitesse ; le terrain difficile compte double.</li>
      <li><b>Une action</b> : Attaquer, Lancer un sort, Foncer, Se désengager, Esquiver, Aider, Se cacher, Chercher, Utiliser un objet, Se tenir prêt, Empoigner, Bousculer… (voir « Actions de combat »).</li>
      <li><b>Une action bonus</b>, seulement si un pouvoir ou un sort le permet (Second souffle, Rage, Ruse du roublard, Mot de guérison, attaque avec la seconde arme…).</li>
      <li><b>Une interaction gratuite</b> avec un objet (dégainer une épée, ouvrir une porte) et <b>parler</b> un peu.</li>
    </ul>
    ${VISUELS.tour}
    <p><b>Ton tour peut se jouer en plusieurs messages</b>, dans l'ordre que tu veux : « je m'approche du gobelin », puis « je l'attaque », puis « je recule derrière le pilier ». Te déplacer ne te fait pas perdre ton action, et tu peux couper ton déplacement en deux autour de ton action (avec Attaque supplémentaire, tu peux même bouger entre tes deux attaques). Sous « 🎯 À toi », la table affiche ce qu'il te reste : <b>🏃 4,5 m · ⚔️ action · ✨ action bonus</b> (barré quand c'est utilisé). Elle refuse une deuxième action, mais jamais un déplacement qui tient dans ta vitesse. Ton tour se termine quand tu as utilisé ton action et que tu n'annonces plus rien, ou quand tu appuies sur <b>⏭️ Finir mon tour</b> (ou dis « je finis mon tour »).</p>
    <p><b>5. Attaques multiples.</b> L'action Attaquer ne donne qu'une attaque, sauf avec <b>Attaque supplémentaire</b> (deux attaques au niveau 5 pour le guerrier, le paladin, le rôdeur, le barbare et le moine ; trois et quatre plus tard pour le guerrier). Les monstres ont leurs <b>Attaques multiples</b> indiquées dans leur profil. L'application refuse les attaques en trop.</p>
    <p><b>6. La réaction.</b> <b>Une seule fois par round</b>, même pendant le tour des autres, une créature peut réagir : <b>attaque d'opportunité</b> contre un ennemi qui sort de son allonge sans se désengager, sort <b>Bouclier</b> quand on est touché, <b>Contresort</b>, <b>Parade</b> d'un monstre… L'application compte la réaction de chaque personnage et de chaque monstre et refuse la deuxième. Elle revient au début du tour suivant de la créature (ici : au round suivant).</p>
    <p><b>7. La fin du combat.</b> Un ennemi à 0 PV est hors de combat (mort, assommé ou en fuite selon la situation). Quand le combat est fini, l'application retire les ennemis, termine les effets qu'ils portaient et, si la progression aux points d'expérience est choisie, donne leurs PX au groupe.</p>
    <p><b>La difficulté</b> : l'application calcule la difficulté de chaque rencontre selon les barèmes du Guide du maître (facile, moyenne, difficile, mortelle) et l'annonce à son début.</p>
    <p>Tu n'as pas à retenir tout ça : dis simplement ce que tu veux faire, et le MJ et l'application s'occupent des règles.</p>` },

  { id: "actions", titre: "🤼 Actions de combat", html: `
    <p>Pendant ton tour, tu as <b>une action</b>. Voici celles du Manuel des joueurs et ce que fait la table pour chacune.</p>
    <table>
      <tr><td><b>Attaquer</b></td><td>Une attaque avec une arme (ou plus avec Attaque supplémentaire). Le bouton 🎲 indique la cible ; l'application compare à sa CA, puis retire les dégâts.</td></tr>
      <tr><td><b>Lancer un sort</b></td><td>Un sort dont le temps d'incantation est « 1 action ». Voir « La magie ».</td></tr>
      <tr><td><b>Foncer</b></td><td>On gagne un déplacement supplémentaire égal à sa vitesse (on va deux fois plus loin). Dis « Varga fonce » : la grille le permet alors.</td></tr>
      <tr><td><b>Se désengager</b></td><td>On peut s'éloigner des ennemis sans provoquer d'attaque d'opportunité pendant ce tour.</td></tr>
      <tr><td><b>Esquiver</b></td><td>Jusqu'au début de ton prochain tour, les attaques contre toi ont un <b>désavantage</b> (si tu vois l'attaquant) et tu as l'<b>avantage</b> aux sauvegardes de Dextérité. L'esquive cesse si tu es neutralisé ou entravé. L'application pose l'état « Esquive » et le retire toute seule au début de ton tour suivant.</td></tr>
      <tr><td><b>Aider</b></td><td>Un allié gagne l'<b>avantage</b> à son prochain test, ou à sa prochaine attaque contre un ennemi à 1,50 m de toi, avant le début de ton prochain tour. L'application pose « Aidé », l'applique à sa prochaine attaque puis le retire.</td></tr>
      <tr><td><b>Empoigner</b></td><td>À la place d'une attaque : test d'Athlétisme contre l'Athlétisme ou l'Acrobaties de la cible (au plus une taille plus grande que toi). Réussi : elle est <b>agrippée</b> (vitesse 0). L'application lance le dé du monstre, tu lances le tien (ou l'inverse quand un monstre t'empoigne).</td></tr>
      <tr><td><b>Se libérer</b></td><td>Une action : Athlétisme ou Acrobaties contre l'Athlétisme de celui qui agrippe (ou contre le DD d'évasion indiqué par l'attaque du monstre, ex. « évasion DD 13 »). Une prise cesse aussi si celui qui agrippe est neutralisé, tombe à 0 PV, ou si on est éloigné de lui.</td></tr>
      <tr><td><b>Bousculer</b></td><td>À la place d'une attaque : Athlétisme contre Athlétisme ou Acrobaties. Réussi : la cible tombe <b>à terre</b> ou est <b>repoussée de 1,50 m</b>. Même fonctionnement que pour empoigner.</td></tr>
      <tr><td><b>Se cacher</b></td><td>Test de Discrétion, hors de vue des ennemis. Tant qu'on est caché, on attaque avec l'avantage et on est plus difficile à viser.</td></tr>
      <tr><td><b>Chercher</b></td><td>Test de Perception ou d'Investigation pour trouver quelque chose ou quelqu'un.</td></tr>
      <tr><td><b>Utiliser un objet</b></td><td>Boire une potion, allumer une torche, actionner un levier…</td></tr>
      <tr><td><b>Se tenir prêt</b></td><td>Préparer une action et son déclencheur (« je tire si un gobelin passe la porte ») : elle part en réaction quand ça arrive.</td></tr>
    </table>
    ${VISUELS.opposition}
    <p><b>L'attaque d'opportunité</b> : quand un ennemi quitte ton allonge sans se désengager, tu peux le frapper une fois avec ta réaction. Sur la grille, l'application la résout pour les monstres ou fait apparaître ton bouton 🎲 si c'est toi qui peux frapper ; la deuxième dans le même round est refusée.</p>
    ${VISUELS.opportunite}
    <p>Tu n'as pas besoin de nommer l'action : dis « je me mets en garde », « je l'attrape par le col », « je le pousse dans le vide », et le MJ traduit.</p>` },

  { id: "etats", titre: "🩹 Les états", html: `
    <p>Un <b>état</b> change ce qu'une créature peut faire. Il s'affiche près de ses PV, et l'application applique ses effets aux dés toute seule.</p>
    ${VISUELS.etats}
    <table>
      <tr><td><b>À terre</b></td><td>Désavantage à ses attaques. Contre elle : avantage au corps à corps (à 1,50 m), désavantage à distance. Se relever coûte la moitié de sa vitesse ; ramper coûte double.</td></tr>
      <tr><td><b>Agrippé</b></td><td>Vitesse 0. Prend fin si celui qui agrippe est neutralisé ou hors de combat. Voir « Se libérer » dans « Actions de combat ».</td></tr>
      <tr><td><b>Assourdi</b></td><td>N'entend rien : rate les tests qui demandent l'ouïe.</td></tr>
      <tr><td><b>Aveuglé</b></td><td>Ne voit rien : rate les tests qui demandent la vue. Désavantage à ses attaques, avantage aux attaques contre lui.</td></tr>
      <tr><td><b>Charmé</b></td><td>Ne peut pas attaquer celui qui l'a charmé ; celui-ci a l'avantage pour interagir socialement avec lui.</td></tr>
      <tr><td><b>Effrayé</b></td><td>Désavantage aux tests et aux attaques tant que la source de sa peur est en vue ; ne peut pas s'en approcher volontairement.</td></tr>
      <tr><td><b>Empoisonné</b></td><td>Désavantage aux attaques et aux tests.</td></tr>
      <tr><td><b>Entravé</b></td><td>Vitesse 0. Désavantage à ses attaques et à ses sauvegardes de Dextérité ; avantage aux attaques contre lui.</td></tr>
      <tr><td><b>Étourdi</b></td><td>Neutralisé, ne bouge plus, parle à peine. Échec automatique aux sauvegardes de Force et de Dextérité ; avantage aux attaques contre lui.</td></tr>
      <tr><td><b>Inconscient</b></td><td>Neutralisé, lâche ce qu'il tient et tombe à terre. Échec automatique aux sauvegardes de Force et de Dextérité ; avantage aux attaques contre lui ; un coup au corps à corps qui le touche est un <b>coup critique</b>.</td></tr>
      <tr><td><b>Invisible</b></td><td>Avantage à ses attaques ; désavantage aux attaques contre lui.</td></tr>
      <tr><td><b>Neutralisé</b></td><td>Ne peut faire ni action ni réaction.</td></tr>
      <tr><td><b>Paralysé</b></td><td>Neutralisé, ne bouge plus, ne parle plus. Échec automatique aux sauvegardes de Force et de Dextérité ; avantage aux attaques contre lui ; un coup au corps à corps qui le touche est un <b>coup critique</b>.</td></tr>
      <tr><td><b>Pétrifié</b></td><td>Changé en pierre : neutralisé, résistance à tous les dégâts, échec automatique aux sauvegardes de Force et de Dextérité, avantage aux attaques contre lui.</td></tr>
    </table>
    <p><b>États ajoutés par les actions de combat</b> : <b>Esquive</b> (désavantage aux attaques contre lui, avantage aux sauvegardes de Dextérité, jusqu'au début de son prochain tour) et <b>Aidé</b> (avantage à sa prochaine attaque).</p>
    <p><b>L'épuisement</b> (fatigue, faim, froid…) va par niveaux qui s'additionnent :</p>
    <table>
      <tr><td><b>1</b></td><td>Désavantage aux tests de caractéristique</td></tr>
      <tr><td><b>2</b></td><td>Vitesse divisée par deux</td></tr>
      <tr><td><b>3</b></td><td>Désavantage aux attaques et aux jets de sauvegarde</td></tr>
      <tr><td><b>4</b></td><td>Maximum de PV divisé par deux</td></tr>
      <tr><td><b>5</b></td><td>Vitesse réduite à 0</td></tr>
      <tr><td><b>6</b></td><td>Mort</td></tr>
    </table>
    <p>Un repos long retire un niveau d'épuisement (si on a mangé et bu).</p>
    <p><b>Combien de temps dure un état ?</b> Voir « Durées et concentration » : l'application retire elle-même les états qui ont une durée.</p>` },

  { id: "durees", titre: "⏳ Durées et concentration", html: `
    <p>Beaucoup d'effets ne durent qu'un temps. L'application les suit dans l'ordre d'initiative, d'une réponse du MJ à l'autre, et les termine toute seule.</p>
    <p><b>Les durées</b> :</p>
    <ul>
      <li>« <b>jusqu'à la fin de son prochain tour</b> » : l'effet cesse quand ce tour-là se termine ;</li>
      <li>« <b>jusqu'au début de son prochain tour</b> » (Esquiver, Aider) : il cesse quand ce tour commence ;</li>
      <li>« <b>1 minute</b> » = 10 rounds ; « <b>N rounds</b> » : il cesse après ce nombre de rounds.</li>
    </ul>
    <p><b>Les sauvegardes répétées.</b> Quand un effet dit « la cible peut refaire son jet de sauvegarde <b>à la fin de chacun de ses tours</b> » (Immobilisation de personne, Fou rire de Tasha, Terreur, poison de certains monstres…) :</p>
    <ul>
      <li>si c'est un <b>monstre</b>, l'application lance sa sauvegarde à la fin de son tour et retire l'état s'il réussit ;</li>
      <li>si c'est <b>ton personnage</b>, un bouton 🎲 « Fin de ton tour : sauvegarde… » apparaît ; une réussite le libère.</li>
    </ul>
    ${VISUELS.repetee}
    <p><b>La concentration.</b> Certains sorts durent tant que leur lanceur se <b>concentre</b> (Immobilisation de personne, Bénédiction, Invisibilité, Toile d'araignée…). Les règles :</p>
    <ul>
      <li>on ne garde qu'<b>un seul</b> sort de concentration à la fois : en lancer un autre met fin au premier ;</li>
      <li>quand le lanceur est <b>blessé</b>, il fait une sauvegarde de Constitution, DD 10 ou la moitié des dégâts si c'est plus (une sauvegarde par source de dégâts) ; s'il la rate, le sort cesse ;</li>
      <li>elle cesse aussi s'il est neutralisé, tombe à 0 PV ou meurt.</li>
    </ul>
    <p>L'application suit la concentration de <b>tes personnages et des monstres</b>. Pour un personnage, elle crée le bouton de sauvegarde quand il est blessé ; pour un monstre, elle lance elle-même sa sauvegarde. Dès que la concentration est rompue, <b>tous les effets du sort prennent fin</b> : la prêtresse sahuagin tombe, et Varga n'est plus paralysé.</p>
    ${VISUELS.concentration}
    <p><b>Ce que voit le MJ</b> : une liste « effets en cours » avec chaque état, sa source, sa durée et la sauvegarde à refaire, pour qu'il raconte juste.</p>` },

  { id: "lumiere", titre: "🌑 Lumière, obscurité et vision", html: `
    <p><b>Les trois niveaux de lumière</b> :</p>
    <ul>
      <li><b>Lumière vive</b> (jour, torche de près) : on voit normalement.</li>
      <li><b>Lumière faible</b> (crépuscule, bord d'une torche) : la zone est « légèrement obscurcie » : désavantage aux tests de Perception qui demandent la vue.</li>
      <li><b>Obscurité</b> (nuit sans lune, souterrain, Ténèbres) : la zone est « fortement obscurcie » : on y est comme <b>aveuglé</b>.</li>
    </ul>
    <p><b>Les sources de lumière</b> : une torche éclaire vivement sur 6 m et faiblement 6 m de plus ; une lanterne à capuchon 9 m et 9 m de plus ; le sort Lumière 6 m et 6 m de plus.</p>
    <p><b>La vision dans le noir</b> (elfes, nains, gnomes, demi-elfes, demi-orcs, tieffelins, et beaucoup de monstres) : dans son rayon (18 m en général), on voit dans l'obscurité comme en lumière faible, en noir et blanc. Certaines créatures ont mieux : <b>vision aveugle</b> (sans les yeux), <b>perception des vibrations</b>, <b>vision véritable</b>.</p>
    <p><b>Au combat</b> : attaquer une créature qu'on ne voit pas donne un <b>désavantage</b> ; être attaqué par une créature qu'on ne voit pas lui donne l'<b>avantage</b>.</p>
    <p><b>Ce que fait la table</b> : sur les cartes préparées, l'application connaît les zones sombres. Elle suppose que le groupe porte une lumière qui éclaire tout dans un rayon de <b>12 m</b> autour des personnages. Au-delà, dans une zone sombre, une créature n'est visible que dans le rayon de vision dans le noir de celui qui regarde : l'application ajoute « cible dans le noir » (désavantage) ou « attaquant caché dans le noir » (avantage). Les archers ennemis qui tirent depuis l'ombre deviennent donc dangereux, et un nain voit plus loin qu'un humain.</p>
    ${VISUELS.lumiere}` },

  { id: "grille", titre: "🗺️ Carte, grille et déplacements", html: `
    <p><b>La grille.</b> Pendant un combat, une grille apparaît sur la carte, posée sur les cases dessinées : <b>une case = 1,50 mètre</b>, et une diagonale compte comme une case. L'application mesure les distances elle-même :</p>
    <ul>
      <li>un personnage ou un monstre ne va pas plus loin que sa <b>vitesse</b> (le double s'il fonce) ; sinon il s'arrête en chemin ;</li>
      <li>une arme de corps à corps ne touche qu'un ennemi au contact (3 m avec une arme à allonge) ;</li>
      <li>une arme à distance a une portée normale et une portée longue (désavantage au-delà de la première, impossible au-delà de la seconde) ; tirer avec un ennemi au contact donne un désavantage ;</li>
      <li>une cible derrière un obstacle bas a un demi-abri (+2 à la CA) ;</li>
      <li>s'éloigner d'un ennemi sans se désengager provoque une attaque d'opportunité.</li>
    </ul>
    <p>Au tour d'un personnage, la carte peut montrer les cases où il peut aller, sa portée de tir et les ennemis qu'il peut atteindre (⚙️ Réglages › Déplacement et portée).</p>
    <p><b>Les lieux.</b> Sur les cartes préparées, la table connaît les murs, les portes, l'eau, les gouffres, les hauteurs, les objets, les pièges et les passages secrets :</p>
    <ul>
      <li>on contourne les murs ; une porte fermée s'ouvre au passage, mais une porte verrouillée bloque (il faut la crocheter, l'enfoncer ou trouver la clé) ;</li>
      <li>l'eau profonde, les gravats et les broussailles sont du <b>terrain difficile</b> : chaque case compte double ;</li>
      <li><b>tomber</b> fait 1d6 dégâts contondants par tranche de 3 m de chute (20d6 au maximum), et on atterrit à terre ;</li>
      <li>les pièges se déclenchent quand on marche dessus, s'ils n'ont pas été trouvés.</li>
    </ul>
    <p><b>Le brouillard.</b> On ne voit pas à travers les murs : la carte reste dans le brouillard tant que vos personnages n'ont pas vu un endroit, et les ennemis hors de vue ne s'affichent pas. Les pièges et les passages secrets restent invisibles tant que vous ne les avez pas trouvés. Le brouillard peut être désactivé dans ⚙️ Réglages.</p>
    <p><b>Les déplacements spéciaux</b> : escalader, nager et ramper coûtent double (sauf vitesse d'escalade ou de nage) ; un saut en longueur avec élan va jusqu'à la valeur de Force en pieds (Force × 0,30 m), la moitié sans élan.</p>
    <p><b>Les lieux sans carte préparée</b> reçoivent une image d'ambiance, générique ou peinte par Gemini (option payante dans ⚙️ Réglages).</p>` },

  { id: "magie", titre: "🔮 La magie", html: `
    <p>Les classes magiques (magicien, clerc, druide, barde, ensorceleur, occultiste, et à partir du niveau 2 le paladin et le rôdeur) lancent des <b>sorts</b>.</p>
    <p><b>Les tours de magie</b> sont de petits sorts qu'on peut lancer <b>à volonté</b>, sans limite : faire de la lumière, lancer un trait de feu, réparer un objet… Leurs dégâts grandissent aux niveaux 5, 11 et 17 du personnage.</p>
    <p><b>Les emplacements de sorts</b> : les sorts de niveau 1 ou plus consomment un emplacement, une sorte de réserve d'énergie magique. On les récupère avec un <b>repos long</b> ; l'occultiste, lui, a des emplacements de pacte qu'il récupère après un <b>repos court</b>. Au niveau 1, un magicien a seulement deux emplacements : il faut choisir le bon moment !</p>
    <p><b>Lire sa fiche</b> : « niv. 1 : 2/4 » veut dire qu'il reste <b>2</b> emplacements de niveau 1 sur <b>4</b>. Chaque sort lancé en retire un ; le repos long remet tout à 4/4.</p>
    ${VISUELS.lireEmplacements}
    <p><b>Le niveau d'un sort</b> va de 1 à 9 et n'est pas le même que le niveau du personnage. Lancé avec un emplacement <b>plus élevé</b>, un sort devient souvent plus fort (Boule de feu : +1d6 par niveau au-dessus du 3e).</p>
    <p><b>Combien d'emplacements</b> : ils dépendent de la classe et du niveau du personnage (le nombre d'emplacements de chaque niveau de sort, colonnes 1 à 9).</p>
    <p><b>Lanceurs complets</b> (barde, clerc, druide, ensorceleur, magicien) :</p>
    <table class="emplacements"><tr><td><b>Niveau</b></td><td><b>1</b></td><td><b>2</b></td><td><b>3</b></td><td><b>4</b></td><td><b>5</b></td><td><b>6</b></td><td><b>7</b></td><td><b>8</b></td><td><b>9</b></td></tr><tr><td>1</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>2</td><td>3</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>3</td><td>4</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>4</td><td>4</td><td>3</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>5</td><td>4</td><td>3</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>6</td><td>4</td><td>3</td><td>3</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>7</td><td>4</td><td>3</td><td>3</td><td>1</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>8</td><td>4</td><td>3</td><td>3</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>9</td><td>4</td><td>3</td><td>3</td><td>3</td><td>1</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>10</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>11</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>–</td><td>–</td><td>–</td></tr><tr><td>12</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>–</td><td>–</td><td>–</td></tr><tr><td>13</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>–</td><td>–</td></tr><tr><td>14</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>–</td><td>–</td></tr><tr><td>15</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>1</td><td>–</td></tr><tr><td>16</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>1</td><td>–</td></tr><tr><td>17</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>1</td><td>1</td></tr><tr><td>18</td><td>4</td><td>3</td><td>3</td><td>3</td><td>3</td><td>1</td><td>1</td><td>1</td><td>1</td></tr><tr><td>19</td><td>4</td><td>3</td><td>3</td><td>3</td><td>3</td><td>2</td><td>1</td><td>1</td><td>1</td></tr><tr><td>20</td><td>4</td><td>3</td><td>3</td><td>3</td><td>3</td><td>2</td><td>2</td><td>1</td><td>1</td></tr></table>
    <p><b>Demi-lanceurs</b> (paladin, rôdeur) : rien au niveau 1, puis :</p>
    <table class="emplacements"><tr><td><b>Niveau</b></td><td><b>1</b></td><td><b>2</b></td><td><b>3</b></td><td><b>4</b></td><td><b>5</b></td></tr><tr><td>1</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>2</td><td>2</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>3</td><td>3</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>4</td><td>3</td><td>–</td><td>–</td><td>–</td><td>–</td></tr><tr><td>5</td><td>4</td><td>2</td><td>–</td><td>–</td><td>–</td></tr><tr><td>6</td><td>4</td><td>2</td><td>–</td><td>–</td><td>–</td></tr><tr><td>7</td><td>4</td><td>3</td><td>–</td><td>–</td><td>–</td></tr><tr><td>8</td><td>4</td><td>3</td><td>–</td><td>–</td><td>–</td></tr><tr><td>9</td><td>4</td><td>3</td><td>2</td><td>–</td><td>–</td></tr><tr><td>10</td><td>4</td><td>3</td><td>2</td><td>–</td><td>–</td></tr><tr><td>11</td><td>4</td><td>3</td><td>3</td><td>–</td><td>–</td></tr><tr><td>12</td><td>4</td><td>3</td><td>3</td><td>–</td><td>–</td></tr><tr><td>13</td><td>4</td><td>3</td><td>3</td><td>1</td><td>–</td></tr><tr><td>14</td><td>4</td><td>3</td><td>3</td><td>1</td><td>–</td></tr><tr><td>15</td><td>4</td><td>3</td><td>3</td><td>2</td><td>–</td></tr><tr><td>16</td><td>4</td><td>3</td><td>3</td><td>2</td><td>–</td></tr><tr><td>17</td><td>4</td><td>3</td><td>3</td><td>3</td><td>1</td></tr><tr><td>18</td><td>4</td><td>3</td><td>3</td><td>3</td><td>1</td></tr><tr><td>19</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td></tr><tr><td>20</td><td>4</td><td>3</td><td>3</td><td>3</td><td>2</td></tr></table>
    <p><b>Occultiste</b> (magie de pacte, rendue par un repos court) :</p>
    <table class="emplacements"><tr><td><b>Niveau d'occultiste</b></td><td><b>Emplacements</b></td><td><b>Tous du niveau</b></td></tr><tr><td>1</td><td>1</td><td>1</td></tr><tr><td>2</td><td>2</td><td>1</td></tr><tr><td>3</td><td>2</td><td>2</td></tr><tr><td>4</td><td>2</td><td>2</td></tr><tr><td>5</td><td>2</td><td>3</td></tr><tr><td>6</td><td>2</td><td>3</td></tr><tr><td>7</td><td>2</td><td>4</td></tr><tr><td>8</td><td>2</td><td>4</td></tr><tr><td>9</td><td>2</td><td>5</td></tr><tr><td>10</td><td>2</td><td>5</td></tr><tr><td>11–16</td><td>3</td><td>5</td></tr><tr><td>17–20</td><td>4</td><td>5</td></tr></table>
    <p><b>Le sort le plus puissant</b> qu'un personnage peut lancer est celui de son plus haut emplacement : un druide de niveau 5 lance des sorts de niveau 3, un paladin de niveau 5 seulement de niveau 2, un magicien de niveau 17 jusqu'au niveau 9. Un sort de bas niveau peut toujours être lancé avec un emplacement plus haut pour être plus fort.</p>
    <p><b>Sorts connus et sorts préparés</b> : le barde, l'ensorceleur, l'occultiste et le rôdeur connaissent une liste fixe. Le clerc, le druide, le magicien et le paladin <b>préparent</b> chaque jour des sorts parmi ceux de leur classe (le magicien parmi ceux de son grimoire) : seuls ceux-là peuvent être lancés. Après un repos long, l'application propose de changer les sorts préparés. Le détail pour chaque classe est dans « Règles de chaque classe ».</p>
    <p><b>Les rituels</b> : certains sorts (Détection de la magie, Compréhension des langues…) peuvent être lancés en rituel, 10 minutes de plus, sans dépenser d'emplacement.</p>
    <p><b>Le temps d'incantation</b> : la plupart des sorts prennent une action. Certains prennent une <b>action bonus</b> (Mot de guérison) : ce tour-là, on ne peut lancer comme autre sort qu'un tour de magie d'une action. D'autres sont des <b>réactions</b> (Bouclier, Contresort, Feuille morte) : ils comptent comme la réaction du round.</p>
    <p><b>Toucher avec un sort</b> : soit on fait un <b>jet d'attaque de sort</b> (d20 + maîtrise + caractéristique magique), soit c'est la cible qui fait un <b>jet de sauvegarde</b> contre le <b>DD de tes sorts</b> (8 + bonus de maîtrise + modificateur de la caractéristique magique).</p>
    <p><b>La concentration</b> : voir « Durées et concentration ». Une armure non maîtrisée empêche de lancer des sorts.</p>
    <p><b>Ce que fait la table</b> : elle connaît les 317 sorts du SRD. Quand tu lances un sort, elle :</p>
    <ul>
      <li>vérifie que tu le connais ou l'as préparé et que tu as encore un emplacement (le rituel n'en dépense pas) ;</li>
      <li>vérifie la portée sur la grille, retire l'emplacement et refuse un sort de réaction si ta réaction est déjà utilisée ce round ;</li>
      <li>fait les jets d'attaque de sort, ou les sauvegardes des monstres contre ton DD ;</li>
      <li>lance les dégâts ou les soins une seule fois (niveau supérieur et tours de magie compris) et les applique ;</li>
      <li>applique l'<b>état</b> d'un sort raté (paralysé, charmé, effrayé, entravé…), suit les sauvegardes répétées et la concentration, et termine l'effet quand il le faut.</li>
    </ul>` },

  { id: "classes", titre: "🏅 Capacités de classe et ressources", html: `
    <p>La table ajoute à ta fiche les capacités officielles de ta classe à chaque niveau, et applique elle-même les plus courantes :</p>
    <ul>
      <li><b>Attaque supplémentaire</b> : deux attaques par action au niveau 5 (plus tard trois et quatre pour le guerrier) ; l'application refuse les attaques en trop.</li>
      <li><b>Attaque sournoise</b> du roublard : ajoutée aux dégâts quand il a l'avantage ou qu'un allié est au contact de la cible, une fois par tour, avec une arme de finesse ou à distance.</li>
      <li><b>Châtiment divin</b> du paladin : un emplacement de sort dépensé pour 2d8 radiants de plus (+1d8 par niveau d'emplacement, +1d8 contre les morts-vivants et les fiélons).</li>
      <li><b>Second souffle</b> du guerrier : 1d10 + niveau PV en action bonus. <b>Fougue</b> : une action de plus.</li>
      <li><b>Rage</b> du barbare : bonus aux dégâts et résistance aux dégâts contondants, perforants et tranchants. <b>Critique brutal</b> : un dé de plus sur les critiques.</li>
      <li><b>Imposition des mains</b> du paladin : une réserve de PV à donner. <b>Inspiration bardique</b> : le dé (d6, puis d8, d10, d12) s'ajoute tout seul au prochain jet raté de l'allié qu'il peut sauver.</li>
      <li><b>Arts martiaux</b> et <b>points de ki</b> du moine, <b>Critique amélioré</b> du Champion (19-20), <b>Canalisation divine</b>, <b>Forme sauvage</b>, <b>points de sorcellerie</b>, <b>Souffle draconique</b>…</li>
    </ul>
    <p><b>Les ressources</b> : les capacités limitées ont un nombre d'utilisations qui revient après un repos court ou un repos long selon la capacité. Ta fiche 📜 montre ce qu'il te reste, et la table refuse si tu n'en as plus.</p>
    <p><b>L'inspiration</b> : quand tu joues particulièrement bien ton caractère, ton passé ou ton alignement, le MJ peut te donner l'<b>inspiration</b> (une seule à la fois). Dis que tu l'utilises : ton prochain jet a l'avantage.</p>` },

  { id: "regles-classes", titre: "🧙 Règles de chaque classe", html: `
    <p>Chaque classe a ses propres règles, surtout pour la magie.</p>
    <p><b>Le grand partage</b> : certaines classes <b>connaissent</b> une petite liste fixe de sorts ; d'autres <b>préparent</b> chaque jour leurs sorts dans une liste plus grande.</p>
    ${VISUELS.connusPrepares}
    <p><b>Les repos</b> : un <b>repos court</b> est une pause d'au moins 1 heure ; un <b>repos long</b> est une nuit de 8 heures, une fois par jour. Beaucoup de pouvoirs reviennent seulement après l'un ou l'autre.</p>
    ${VISUELS.repos}
    <h3>🪓 Barbare</h3>
    <p><b>Magie</b> : aucune.</p>
    <p><b>Rage</b> : 2 fois par repos long au niveau 1 (3 au niveau 3, 4 au niveau 6…), en action bonus, pendant 1 minute.</p>
    <p><b>Pendant la rage</b> : +2 aux dégâts au corps à corps avec la Force (+3 au niveau 9, +4 au niveau 16), avantage aux tests et sauvegardes de Force, résistance aux dégâts contondants, perforants et tranchants. Mais impossible de lancer un sort ou de se concentrer.</p>
    <p><b>Fin de la rage</b> : elle s'arrête plus tôt si le barbare n'a ni attaqué ni subi de dégâts depuis son dernier tour.</p>
    <p><b>Défense sans armure</b> : CA = 10 + Dextérité + Constitution.</p>
    <p><b>Attaque téméraire</b> : (niveau 2) avantage à ses attaques, mais les ennemis ont l'avantage contre lui jusqu'à son prochain tour.</p>
    <p class="table-fait"><i>Ce que fait la table :</i> ajoute le bonus de rage aux dégâts, applique la résistance et met fin à la rage à la fin du combat.</p>
    <h3>🎻 Barde</h3>
    <p><b>Magie</b> : <b>sorts connus</b>, avec le Charisme : 4 au niveau 1, puis un de plus à presque chaque niveau.</p>
    <p><b>Changer un sort</b> : à chaque montée de niveau, il peut remplacer un sort connu par un autre.</p>
    <p><b>Inspiration bardique</b> : autant de fois que son modificateur de Charisme (au moins 1), en action bonus : un allié reçoit un dé (d6, d8 au niveau 5, d10 au 10, d12 au 15) à ajouter à un jet. Elle revient après un repos long, ou après un repos court dès le niveau 5.</p>
    <p class="table-fait"><i>Ce que fait la table :</i> ajoute le dé d'inspiration au jet raté qu'il peut sauver.</p>
    <h3>✝️ Clerc</h3>
    <p><b>Magie</b> : <b>sorts préparés</b>, avec la Sagesse.</p>
    <p><b>Combien</b> : modificateur de Sagesse + niveau de clerc (au moins 1), choisis dans <b>toute</b> la liste des sorts de clerc.</p>
    <p><b>Quand</b> : après chaque repos long. Il n'« apprend » aucun sort en montant de niveau.</p>
    ${VISUELS.preparation}
    <p><b>Sorts de domaine</b> : toujours préparés ; ils ne comptent pas dans ce nombre.</p>
    <p><b>Canalisation divine</b> : 1 fois par repos court (2 au niveau 6, 3 au niveau 18).</p>
    <p class="table-fait"><i>Ce que fait la table :</i> bouton 📖 « sorts préparés » après un repos long, ou quand une montée de niveau permet d'en préparer plus. Seuls les sorts préparés peuvent être lancés.</p>
    <h3>🌿 Druide</h3>
    <p><b>Magie</b> : <b>sorts préparés</b>, avec la Sagesse, exactement comme le clerc : modificateur de Sagesse + niveau de druide, choisis dans toute la liste du druide après un repos long.</p>
    <p><b>Forme sauvage</b> : (dès le niveau 2) 2 fois par repos court, se transformer en animal : FP ¼ sans vol ni nage au niveau 2, FP ½ sans vol au niveau 4, FP 1 au niveau 8. Dis « je me transforme en loup » : l'application prend les PV, la classe d'armure, la vitesse et les attaques de la bête. Les coups touchent d'abord la bête ; à 0 PV tu reprends ta forme et le surplus de dégâts passe sur toi. Pas de sort sous cette forme ; « je reprends ma forme » coûte l'action bonus.</p>
    <p><b>Armure</b> : pas d'armure ni de bouclier en métal.</p>
    <p><b>Cercle de la Terre</b> : au niveau 3, il choisit un terrain (arctique, littoral, désert, forêt, plaine, montagne, marais). Les <b>sorts de cercle</b> de ce terrain (aux niveaux 3, 5, 7 et 9) sont toujours préparés, en plus des autres.</p>
    <p><b>Récupération naturelle</b> : une fois par jour, il récupère des emplacements pendant un repos court.</p>
    <p class="table-fait"><i>Ce que fait la table :</i> ajoute les sorts de cercle du terrain choisi et propose le bouton 📖 comme pour le clerc.</p>
    <h3>🔥 Ensorceleur</h3>
    <p><b>Magie</b> : <b>sorts connus</b>, avec le Charisme : 2 au niveau 1, puis un de plus par niveau jusqu'au 11e.</p>
    <p><b>Changer un sort</b> : il peut en remplacer un à chaque montée de niveau.</p>
    <p><b>Points de sorcellerie</b> : (dès le niveau 2) autant que son niveau. Ils se changent en emplacements de sorts, et inversement, et reviennent après un repos long.</p>
    <p><b>Métamagie</b> : (niveau 3) dépenser ces points pour modifier un sort : plus long, plus loin, sans paroles…</p>
    <h3>⚔️ Guerrier</h3>
    <p><b>Magie</b> : aucune (sauf l'archétype Chevalier occulte, hors SRD).</p>
    <p><b>Style de combat</b> : au niveau 1.</p>
    <p><b>Second souffle</b> : 1d10 + niveau en PV, en action bonus, 1 fois par repos court.</p>
    <p><b>Fougue</b> : (niveau 2) une action de plus pendant un tour, 1 fois par repos court.</p>
    <p><b>Attaque supplémentaire</b> : 2 attaques par action au niveau 5, 3 au niveau 11, 4 au niveau 20.</p>
    <h3>📚 Magicien</h3>
    <p><b>Grimoire</b> : 6 sorts de niveau 1 au départ, puis <b>2 nouveaux sorts</b> à chaque niveau. Il peut aussi recopier ceux qu'il trouve.</p>
    <p><b>Magie</b> : <b>sorts préparés</b>, avec l'Intelligence : modificateur d'Intelligence + niveau de magicien, choisis <b>dans son grimoire</b> après un repos long.</p>
    <p><b>Rituels</b> : il peut lancer un sort rituel de son grimoire sans l'avoir préparé.</p>
    <p><b>Restauration arcanique</b> : une fois par jour, après un repos court, il récupère des emplacements (total des niveaux = la moitié de son niveau, arrondie au supérieur).</p>
    <p class="table-fait"><i>Ce que fait la table :</i> en montant de niveau, le magicien choisit ses 2 sorts pour le grimoire ; ensuite, bouton 📖 pour préparer.</p>
    <h3>👊 Moine</h3>
    <p><b>Magie</b> : aucune.</p>
    <p><b>Arts martiaux</b> : attaques à mains nues avec la Dextérité, dé de dégâts qui grandit (d4, puis d6, d8, d10) et une attaque à mains nues de plus en action bonus.</p>
    <p><b>Ki</b> : (dès le niveau 2) autant de points que son niveau, rendus par un repos court : Déluge de coups, Défense patiente, Déplacement aérien.</p>
    <p><b>Défense sans armure</b> : CA = 10 + Dextérité + Sagesse.</p>
    <h3>😈 Occultiste</h3>
    <p><b>Magie</b> : <b>sorts connus</b>, avec le Charisme : 2 au niveau 1, puis environ un de plus par niveau.</p>
    <p><b>Changer un sort</b> : il peut en remplacer un à chaque montée de niveau.</p>
    <p><b>Magie de pacte</b> : peu d'emplacements (1, puis 2 au niveau 2, jusqu'à 4), mais <b>tous du même niveau</b>, le plus haut possible (niveau 5 au maximum). Ils reviennent après un <b>repos court</b>.</p>
    ${VISUELS.pacte}
    <p><b>Manifestations occultes</b> : au niveau 2.</p>
    <p><b>Pacte</b> : (niveau 3) de la lame, de la chaîne ou du grimoire.</p>
    <p><b>Maléfice</b> : comme la Marque du chasseur : +1d6 nécrotiques à chaque coup sur la cible maudite.</p>
    <h3>🛡️ Paladin</h3>
    <p><b>Magie</b> : <b>aucun sort au niveau 1</b>. À partir du niveau 2 : <b>sorts préparés</b>, avec le Charisme.</p>
    <p><b>Combien</b> : modificateur de Charisme + <b>la moitié</b> de son niveau de paladin (arrondie à l'inférieur, au moins 1), choisis dans toute la liste du paladin après un repos long. Il n'apprend aucun sort en montant de niveau.</p>
    <p><b>Sorts de serment</b> : (niveau 3) toujours préparés, en plus des autres.</p>
    <p><b>Châtiment divin</b> : (niveau 2) ce n'est pas un sort : après un coup réussi au corps à corps, il dépense un emplacement pour +2d8 radiants (+1d8 par niveau d'emplacement au-dessus du 1er, +1d8 contre morts-vivants et fiélons, 5d8 au maximum).</p>
    ${VISUELS.chatiment}
    <p><b>Imposition des mains</b> : une réserve de 5 × niveau PV à donner, rendue par un repos long.</p>
    <p><b>Sens divin</b> : repérer célestes, fiélons et morts-vivants proches.</p>
    <p class="table-fait"><i>Ce que fait la table :</i> au niveau 2, le bouton 📖 apparaît pour choisir ses premiers sorts ; le Châtiment divin est ajouté aux dégâts et l'emplacement retiré.</p>
    <h3>🏹 Rôdeur</h3>
    <p><b>Magie</b> : <b>aucun sort au niveau 1</b>. À partir du niveau 2 : <b>sorts connus</b>, avec la Sagesse.</p>
    <p><b>Combien</b> : 2 au niveau 2, 3 au niveau 3, 4 au niveau 5, puis un de plus tous les 2 niveaux (11 au niveau 19).</p>
    <p><b>Changer un sort</b> : il peut en remplacer un à chaque montée de niveau.</p>
    <p><b>Marque du chasseur</b> : (sort, concentration) +1d6 aux dégâts de chaque coup sur la cible marquée.</p>
    ${VISUELS.marque}
    <p><b>Ennemi juré et Explorateur-né</b> : au niveau 1.</p>
    <p><b>Style de combat</b> : au niveau 2.</p>
    <p><b>Archétype</b> : (niveau 3) Chasseur ou Maître des bêtes.</p>
    <p class="table-fait"><i>Ce que fait la table :</i> ne propose que le nombre de nouveaux sorts permis par la table du rôdeur, et ajoute le 1d6 de la Marque du chasseur (et du Maléfice de l'occultiste).</p>
    <h3>🗝️ Roublard</h3>
    <p><b>Magie</b> : aucune (sauf l'archétype Arnaqueur arcanique, hors SRD).</p>
    <p><b>Attaque sournoise</b> : une fois par tour, dégâts en plus (1d6, +1d6 tous les 2 niveaux) avec une arme de finesse ou à distance, s'il a l'avantage ou si un allié est au contact de la cible.</p>
    <p><b>Expertise</b> : bonus de maîtrise doublé pour deux compétences.</p>
    <p><b>Ruse</b> : (niveau 2) Foncer, Se désengager ou Se cacher en action bonus.</p>` },

  { id: "pv", titre: "❤️ Points de vie, mort et repos", html: `
    <p>Les <b>points de vie (PV)</b> mesurent combien de coups un personnage peut encaisser, mais aussi sa chance et sa volonté de tenir. Au niveau 1, il a le maximum de son <b>dé de vie</b> (d6 pour un magicien, d12 pour un barbare) plus son modificateur de Constitution. Les dégâts les font baisser, les soins les font remonter (jamais au-dessus du maximum).</p>
    <p><b>À 0 PV, on ne meurt pas tout de suite</b> : on tombe <b>inconscient</b>. Au début de chacun de ses tours, le personnage fait un <b>jet contre la mort</b> : un d20, sans aucun bonus.</p>
    ${VISUELS.mort}
    <ul>
      <li><b>10 ou plus</b> = un succès ; <b>moins de 10</b> = un échec.</li>
      <li><b>3 succès</b> : il est stabilisé (toujours inconscient, mais hors de danger ; il se réveille avec 1 PV au bout de 1d4 heures). <b>3 échecs</b> : il meurt.</li>
      <li><b>1 naturel</b> = deux échecs d'un coup ; <b>20 naturel</b> = il reprend 1 PV et se relève.</li>
      <li>Recevoir des dégâts à 0 PV = un échec (deux sur un coup critique).</li>
      <li>La table compte les succès et les échecs, affichés près de ses PV : ☠️ 2✔ 1✖.</li>
      <li>N'importe quel soin, même petit, le réveille. Un allié peut aussi le stabiliser avec un test de Médecine DD 10.</li>
      <li><b>Mort sur le coup</b> : si un seul coup fait tomber à 0 PV et que les dégâts qui restent atteignent son maximum de PV, il meurt immédiatement.</li>
    </ul>
    <p><b>Les PV temporaires</b> (Simulacre de vie, Héroïsme…) sont un bouclier : les dégâts les retirent en premier. Ils ne s'additionnent pas : on garde le plus grand. Ils s'affichent en bleu près des PV (+8).</p>
    <p><b>Se reposer</b> :</p>
    <ul>
      <li><b>Les dés de vie</b> : un par niveau, du type de ta classe (d10 pour un guerrier). Ta fiche 📜 indique combien il t'en reste, par exemple « 2/3 d10 ».</li>
      <li><b>Repos court</b> (au moins 1 heure de calme) : on peut dépenser des <b>dés de vie</b> pour regagner des PV (on lance le dé et on ajoute son modificateur de Constitution). Certaines ressources reviennent (Second souffle, ki, emplacements de pacte…).</li>
      <li><b>Repos long</b> (8 heures, un seul par 24 heures ; interrompu par plus d'une heure de combat ou d'effort) : on récupère <b>tous ses PV</b>, la <b>moitié</b> de ses dés de vie, ses emplacements de sorts et ses capacités, et on perd un niveau d'épuisement. Il faut avoir au moins 1 PV en le commençant. Se reposer ne fait <b>jamais</b> monter de niveau.</li>
      <li>Après un repos long, les <b>ennemis qui ont survécu</b> se reposent aussi (voir « Les monstres »), et les effets temporaires sont terminés.</li>
    </ul>
    <p>Pour vous reposer, dis-le simplement au MJ : « On monte le camp pour la nuit. »</p>` },

  { id: "monstres", titre: "🐉 Les monstres", html: `
    <p><b>D'où viennent-ils ?</b> Des profils officiels du <b>SRD 5.1</b> (317 créatures, des gobelins aux dragons), et pour les aventures du livre, des profils du bestiaire de l'aventure gardés seulement sur cet appareil (dont des profils du Monster Manual de 2025). Le MJ n'invente jamais de statistiques : pour un chef ou une créature absente, il prend le profil le plus proche : « Klarg (Gobelours) ».</p>
    <p><b>À l'écran</b> :</p>
    <ul>
      <li>Les ennemis reçoivent leurs <b>PV</b> et leur <b>CA</b> officiels et sont numérotés : Gobelin 1, Gobelin 2… Leur nom, leurs attaques et leurs sorts sont affichés <b>en français</b>, même quand le profil est en anglais.</li>
      <li>Le panneau <b>⚔️ Ennemis</b> montre leur portrait et leur état : en forme, blessé, mal en point, hors de combat. Comme à une vraie table, tu ne vois pas leurs PV exacts.</li>
      <li>L'application lance leur <b>initiative</b> et calcule la difficulté de la rencontre.</li>
    </ul>
    <p><b>Leurs attaques</b> : quand un monstre attaque, l'application lance ses dés contre ta CA (avec avantage ou désavantage selon les états, l'abri et la lumière), retire les dégâts de ta fiche et applique ce que dit l'attaque : poison, mise à terre, prise (« évasion DD 13 »)… Les résultats s'affichent dans <b>🎲 Dés lancés par la table</b>, puis le MJ les raconte. Tu peux laisser Gemini lancer lui-même les dés des monstres dans ⚙️ Réglages.</p>
    <p><b>Leurs règles spéciales</b>, toutes comptées par l'application :</p>
    <ul>
      <li><b>Attaques multiples</b> : pas plus d'attaques par tour que leur profil.</li>
      <li><b>Recharge</b> (« recharge 5–6 ») : un d6 au début de chacun de leurs tours ; le souffle n'est disponible que s'il est rechargé.</li>
      <li><b>Capacités par jour</b> (« 1/jour », « 3/Day ») : une capacité épuisée est refusée.</li>
      <li><b>Réactions</b> (Parade…) : une seule par round.</li>
      <li><b>Actions légendaires</b> (en général 3 par round, entre les tours des autres) et <b>Résistance légendaire</b> (« 3/jour » : transformer une sauvegarde ratée en réussite, utilisée automatiquement).</li>
      <li><b>Souffles, regards, cris</b> : l'application lance les dégâts une seule fois, crée tes boutons de sauvegarde et applique dégâts et états selon ton résultat.</li>
    </ul>
    <p><b>Leurs sorts</b> : l'application lit la liste de sorts de chaque profil (« à volonté », « 2/jour chacun », ou emplacements par niveau comme un magicien) et :</p>
    <ul>
      <li>refuse un sort qu'il ne connaît pas ou qu'il a épuisé, et décompte ses emplacements (le plus bas niveau disponible) ;</li>
      <li>trouve son DD de sauvegarde et son bonus d'attaque de sort dans le profil ;</li>
      <li>pour un sort du SRD : crée tes boutons de sauvegarde (avec les dégâts, l'état et la sauvegarde répétée), ou lance l'attaque de sort et applique les dégâts ;</li>
      <li>suit sa <b>concentration</b> : blessé, il fait sa sauvegarde de Constitution ; s'il la rate ou tombe, son sort cesse et tu es libéré.</li>
    </ul>
    <p><b>En sang</b> : un monstre à la moitié de ses PV ou moins est « en sang » (« Bloodied » dans les profils de 2025). Certaines de ses capacités en dépendent.</p>
    <p><b>Le moral</b> (règle du Guide du maître, désactivable dans ⚙️ Réglages) : un monstre seul tombé à la moitié de ses PV, ou un groupe qui a perdu la moitié des siens, fait un jet de Sagesse DD 10. S'il le rate, il <b>fuit ou se rend</b> selon sa nature. Les morts-vivants et les créatures artificielles ne fuient jamais.</p>
    <p><b>Ceux qui reviennent</b> : un ennemi nommé, ou un ennemi qui a fui, garde ses blessures, ses capacités et ses sorts déjà dépensés s'il réapparaît plus tard. Après un repos long du groupe, il est de nouveau en pleine forme.</p>
    <p class="recap">Ce travail comprend la documentation tirée du Document de Référence du Système 5.1 (« SRD 5.1 ») par Wizards of the Coast LLC, disponible à l'adresse https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/legalcode.fr).</p>` },

  { id: "editions", titre: "📏 Règles 2014 et 2025", html: `
    <p>D&amp;D a deux versions récentes de ses règles : celle de <b>2014</b> (Manuel des joueurs, SRD 5.1) et celle de <b>2024-2025</b> (nouveaux Manuel des joueurs et Monster Manual).</p>
    <p><b>Tes personnages suivent les règles de 2014</b>, celles de leur fiche. Le MJ ne leur applique jamais les nouveautés de 2024 :</p>
    <ul>
      <li>pas d'épuisement à « −2 par niveau » : on garde le tableau à six niveaux (voir « Les états ») ;</li>
      <li>pas d'« inspiration héroïque » : l'inspiration se gagne en jouant son personnage ;</li>
      <li>pas de « bottes d'armes » (maîtrises spéciales des armes) ;</li>
      <li>les peuples, les classes, les dons et les sorts sont ceux du Manuel de 2014.</li>
    </ul>
    <p><b>Certains monstres ont des profils de 2025</b> (pour les aventures du livre). Ils gardent leurs propres capacités : actions bonus et réactions marquées dans leur profil, capacités qui changent quand ils sont « en sang » (Bloodied), sorts « par jour ». L'application les lit tels qu'ils sont écrits ; ça ne change rien aux règles de tes personnages.</p>
    <p><b>Les noms anglais</b> de ces profils restent invisibles : la table affiche leurs noms, leurs attaques et leurs sorts en français, et le MJ raconte toujours en français.</p>` },

  { id: "niveaux", titre: "📈 Niveaux, expérience et équipement", html: `
    <p><b>Monter de niveau</b>, deux façons au choix (⚙️ Réglages › Règles optionnelles › Progression) :</p>
    <ul>
      <li><b>Étapes de l'histoire</b> (par défaut) : le MJ décide quand le groupe monte, en général après une étape importante de l'aventure.</li>
      <li><b>Points d'expérience (PX)</b> : chaque monstre vaincu rapporte des PX, partagés dans le groupe ; l'application les donne à la fin du combat et annonce « ⭐ assez d'expérience pour passer au niveau N ». Paliers : 300 PX pour le niveau 2, 900 pour le 3, 2 700 pour le 4, 6 500 pour le 5…</li>
    </ul>
    <p>À chaque niveau, chaque personnage fait ses choix : PV gagnés, nouvelles capacités, sorts, et aux niveaux 4, 8, 12, 16 et 19 (plus souvent pour le guerrier et le roublard) une <b>amélioration de caractéristiques</b> (+2 à une ou +1 à deux) ou un <b>don</b> si la règle est choisie. Si le groupe n'a pas le niveau conseillé pour une aventure du livre, la table propose de le monter.</p>
    <p><b>L'armure portée</b> : la CA vient de l'armure que tu portes et de ton bouclier, pas de tout ton sac. Enfiler ou retirer une armure prend de 1 à 10 minutes (impossible en plein combat) ; prendre ou ranger un bouclier prend une action. Une armure lourde sans la Force demandée réduit la vitesse de 3 m, et donne le désavantage en Discrétion.</p>
    <p><b>La charge</b> : on peut porter jusqu'à Force × 7,5 kg.</p>
    <p><b>Les objets magiques</b> : certains demandent une <b>harmonisation</b> (un repos court passé avec l'objet) ; un personnage peut être harmonisé avec <b>3 objets au maximum</b>. L'application le signale au MJ s'il y en a trop.</p>
    <p><b>L'argent</b> : 1 pièce de platine <span class="piece pp">pp</span> = 10 pièces d'or <span class="piece po">po</span> = 100 pièces d'argent <span class="piece pa">pa</span> = 1 000 pièces de cuivre <span class="piece pc">pc</span>. L'application compte tout, jusqu'à la pièce de cuivre, et rend la monnaie : une bière coûte 4 pc. Un marchand rachète une arme ou une armure à la moitié de son prix, et une gemme à son prix entier. Sans assez d'argent, l'achat est refusé.</p>` },

  { id: "reglages", titre: "⚙️ Les réglages", html: `
    <p>⚙️ Réglages s'ouvre depuis le jeu ou le menu. Chaque option change dès qu'on appuie sur OK et reste enregistrée sur cet appareil.</p>
    <p><b>🎲 Options de jeu</b></p>
    <table>
      <tr><td><b>🔁 Tour de table hors combat</b></td><td>Chaque personnage annonce son action à son tour, puis tout part ensemble au MJ.</td></tr>
      <tr><td><b>✨ 20 et 1 naturels</b></td><td>Règles officielles (critique seulement sur les attaques) ou règle maison (réussite ou échec critique sur tous les jets).</td></tr>
      <tr><td><b>🐉 Attaques des monstres</b></td><td>Lancées par la table (dés, CA et dégâts calculés par l'application, recommandé) ou par le MJ (Gemini lance lui-même).</td></tr>
      <tr><td><b>🏳️ Moral des monstres</b></td><td>Jet de Sagesse pour fuir ou se rendre (Guide du maître).</td></tr>
      <tr><td><b>🌫️ Brouillard sur les cartes</b></td><td>Seul ce que les personnages ont vu est dévoilé, ou toute la carte est visible.</td></tr>
      <tr><td><b>🎯 Déplacement et portée</b></td><td>Au tour d'un personnage : cases où il peut aller, portée de tir, ennemis atteignables.</td></tr>
      <tr><td><b>🎲 Dés des joueurs</b></td><td>Lancés par l'application, ou vrais dés de la table (chacun donne son chiffre).</td></tr>
      <tr><td><b>🎲 Animation des dés en 3D</b></td><td>Le dé roule à l'écran avant le résultat.</td></tr>
      <tr><td><b>🎨 Décors des lieux sans carte</b></td><td>Images génériques, ou peintes par Gemini (environ 3 à 4 ¢ par nouveau lieu, clé Gemini avec facturation).</td></tr>
    </table>
    <p><b>📜 Règles optionnelles</b> (à choisir avant de créer les personnages) : <b>dons</b>, <b>humain variante</b>, <b>multiclassage</b>, et <b>progression</b> par étapes de l'histoire ou par points d'expérience.</p>
    <p><b>🔊 Audio</b> : narration (voix ElevenLabs, voix gratuite de l'appareil, ou désactivée) ; modèle de voix ElevenLabs (v3 avec les tons, ou Multilingual v2) ; volumes de la narration, de la musique et des effets (par paliers de 25 %) ; baisser la musique quand le MJ parle ; musique dans les menus ; bouton pour tester le son.</p>
    <p><b>🔑 Clés API</b> : la clé Gemini (le MJ, les portraits, les décors), la clé ElevenLabs (les voix) et les modèles utilisés. Les clés restent uniquement sur cet appareil, jamais sur GitHub.</p>
    <p><b>💾 Sauvegardes et livres</b> : place utilisée dans la mémoire de l'appareil (environ 5 Mo), archivage des aventures terminées dans un fichier, et import d'un livre d'aventure.</p>
    <p><b>📖 Règles du jeu</b> : ouvre cet écran d'aide sur le sujet choisi.</p>` },

  { id: "ambiance", titre: "🔊 Voix, sons et images", html: `
    <p><b>Les voix</b> : avec ElevenLabs, le narrateur et chaque personnage du MJ ont leur voix selon leur rôle : aubergiste, marchand, noble, vieillard, marin, enfant ou fée, nain, elfe, gnome, roublard, sorcière, fantôme, orc ou barbare, ogre, gobelin, créature, reptile, dragon… Un PNJ nommé garde la même voix toute la campagne. Avec le modèle v3, les PNJ peuvent chuchoter, crier, rire ou trembler ; si ton compte refuse v3, la table repasse seule au modèle v2.</p>
    <p><b>Les effets sonores</b> : épées, portes, flèches, sorts, explosions, rugissements, cloches, pièces… Le MJ les place dans son récit et ils sont joués au bon moment pendant la narration (trois au maximum par réponse). La table en ajoute d'elle-même : dés qui roulent, coups qui portent, soins, dégâts magiques, or gagné.</p>
    <p><b>Les ambiances</b> : chaque carte de l'aventure a sa musique de fond (taverne, port, navire, marais, forêt, donjon, grotte, maison hantée, sous-marin, tempête…). Le MJ peut en changer selon la scène, une musique de combat prend le relais pendant les combats, et une musique accompagne les menus.</p>
    <p><b>Les images</b> :</p>
    <ul>
      <li>les <b>cartes</b> des lieux préparés, avec la grille et le brouillard ;</li>
      <li>des <b>décors</b> pour les lieux sans carte (génériques, ou peints par Gemini) ;</li>
      <li>le <b>portrait</b> de chaque personnage, peint par Gemini à la création ;</li>
      <li>le <b>portrait des ennemis</b> dans le panneau de combat : le monstre lui-même s'il a son portrait, sinon une image de son type de créature.</li>
    </ul>` },


  { id: "table", titre: "🎙️ Utiliser la table", html: `
    <ul>
      <li><b>🎙️ Parler — Lorien</b> (bouton OK) : dis ce que fait <b>ce personnage</b>, comme à une vraie table. « Je fouille le cadavre », « Je demande au marchand d'où vient cette épée ». Le bouton affiche le personnage qui a la parole : il suit automatiquement celui à qui le MJ s'adresse.</li>
      <li><b>Changer de personnage</b> : ◀ sur le bouton Parler passe au personnage suivant. Tu peux aussi commencer ta phrase par son nom : « Varga, je fouille le coffre ».</li>
      <li><b>Plusieurs joueurs sur la même TV</b> : chaque personnage a sa couleur. À gauche du bouton Parler, la pastille <b>« 🎙️ Varga a la parole »</b> montre qui va parler ; elle clignote quand le micro change de main (le MJ s'adresse à quelqu'un d'autre). Appuie dessus pour donner la parole au personnage suivant. En combat, elle prévient si ce n'est pas le tour de celui qui a la parole (« · c'est le tour de Lorien »). Dans le récit, le nom de celui qui a parlé est écrit à sa couleur.</li>
      <li><b>↩️ Annuler</b> : le MJ s'est trompé (mauvaise cible, pion mal placé, dégâts au mauvais personnage) ? Appuie deux fois sur Annuler, ou dis « annule ». La partie revient exactement à l'état d'avant ton dernier message : PV, ennemis, carte, jets, journal. Le bouton <b>🔁 Redemander au MJ</b> renvoie alors le même message pour une nouvelle réponse, ou tu dis autre chose. On peut remonter jusqu'à 5 messages, pendant la séance en cours (pas après avoir fermé l'application).</li>
      <li><b>📜 Journal de combat</b> : pendant un combat, l'application note chaque jet, attaque, dégât, soin et effet, round par round. Bouton <b>📜 Journal</b> dans la bande du bas, ou dis « journal de combat ». À la fin du combat, un <b>🏆 bilan</b> s'affiche dans le récit : ennemis vaincus, PV de chacun avant et après, emplacements de sorts et capacités dépensés, PX gagnés, pièces et objets ramassés pendant le combat. Les bilans des derniers combats restent dans le Carnet, onglet « ⚔️ Combats ».</li>
      <li><b>🔁 Tour de table</b> : quand le MJ s'adresse à tout le groupe hors combat, chaque personnage annonce son action à son tour (« Lorien, que fais-tu ? » puis « Varga… »). Quand tout le monde a parlé, tout part ensemble au MJ. ⏭️ Passer : ce personnage ne fait rien. 📤 Envoyer maintenant : sans attendre les autres. Se désactive dans ⚙️ Réglages.</li>
      <li><b>En combat</b>, on joue chacun son tour dans l'ordre d'initiative : seul le personnage dont c'est le tour agit, puis le MJ fait jouer les monstres et s'arrête au personnage suivant.</li>
      <li><b>Boutons 🎲 rouges</b> : le MJ attend un jet de dé. Appuie sur OK pour le lancer avec le bon bonus, ou dis « lance le dé ». Quand tous les jets demandés sont faits, les résultats partent tout seuls au MJ. Le bouton <b>❓</b> à côté explique ce type de jet.</li>
      <li><b>Téléphones</b> : Menu, puis « 📱 Connecter les téléphones ». Chacun scanne le code, voit sa fiche et écrit son action en secret ; la TV montre seulement qui est prêt. En combat, à ton tour, c'est toi qui déplaces ton pion : touche une case bleue sur la carte du téléphone. Pour bouger aussi après ton action, coche « Je veux aussi bouger après mon action ». Hors combat, dis simplement où tu vas. (Réglages : « Déplacements en combat ».) Quand tu écris un sort ou une attaque, le téléphone te dit si c'est possible : emplacements, portée, murs.</li>
      <li><b>Dés sur le téléphone</b> : appuie sur « 🎲 Lancer », ou ouvre « J'ai lancé un vrai dé » et touche ton chiffre. Le résultat s'affiche sur la TV. Tu peux couper cette option dans ⚙️ Réglages.</li>
      <li><b>Onglet ❓ Aide</b> : il explique ce qui se passe pour ce personnage (avantage, désavantage, état, action impossible, sort annulé…). Un point rouge signale une nouvelle explication.</li>
      <li><b>Réactions</b> : Bouclier, Contresort, Esquive instinctive ou Protection sont proposées sur le téléphone du personnage concerné. Attention : un mage ennemi peut lui aussi lancer Bouclier ou Contresort.</li>
      <li><b>Zone d'un sort</b> : écris « Je lance Boule de feu », puis touche « 🎯 Placer la zone sur la carte ». Touche ensuite la case visée : le téléphone montre qui est touché, alliés compris, avant de lancer.</li>
      <li><b>Messages secrets</b> : le Maître du Jeu peut dire quelque chose à un seul joueur. La TV indique qui a reçu un message, sans le montrer.</li>
      <li><b>Donner un objet ou de l'or</b> : onglet Inventaire, « Donner ». En combat, il faut être au contact.</li>
      <li><b>Niveaux et sorts du jour</b> : chacun fait ses choix sur son téléphone, tous en même temps. La TV reste utilisable pour ceux qui n'ont pas de téléphone.</li>
      <li><b>Il te reste…</b> : en combat, la TV et chaque téléphone montrent toujours ton déplacement, ton action, ton action bonus et ta réaction. Ce qui est barré est déjà utilisé.</li>
      <li><b>Sorts grisés</b> : un sort que tu ne peux pas lancer maintenant (pas préparé, plus d'emplacement, hors de portée, action déjà prise) est grisé, avec la raison.</li>
      <li><b>Mauvais chiffre ou mauvaise phrase ?</b> Sur le téléphone, « ↩️ Refaire mon dé » (pour un vrai dé) ou « ↩️ Annuler ma dernière action ». Chacun ne peut annuler que la sienne. Sur la TV, le bouton Annuler fait la même chose.</li>
      <li><b>Fioles</b> (feu grégeois, acide, eau bénite) : « je lance ma fiole de feu grégeois sur le troll », à 6 m au plus. La cible brûle ensuite à chacun de ses tours.</li>
      <li><b>Entravé, en feu, sangsue ?</b> Dis « je me dégage », « j'éteins le feu » ou « j'arrache la strige ». Cela prend ton action.</li>
      <li><b>Potions de soins</b> : dis « je bois une potion » ou « je fais boire une potion à Brokk ». L'application la retire du sac, lance les dés (ou te les demande) et rend les PV. Cela prend ton action.</li>
      <li><b>À toi de jouer</b> : le téléphone sonne et l'écran s'illumine. Il vibre aussi sur Android ; Safari sur iPhone ne le permet pas aux pages web. Bouton 🔔 pour couper.</li>
      <li><b>Suggestions</b> : des idées d'actions pour le personnage qui a la parole ; elles changent avec lui. OK sur l'une, ou dis « suggestion deux ». Tu restes toujours libre de faire autre chose.</li>
      <li><b>🎯 À toi…</b> : le personnage qui doit agir, et l'ordre de jeu pendant un combat.</li>
      <li>« <b>Lance un d20 plus 5</b> » : un jet de dé libre. « <b>Répète</b> » : réécouter la dernière scène. « <b>Aide</b> » : ouvrir cet écran.</li>
      <li><b>▲▼</b> : faire défiler le récit. <b>📖</b> : cette aide. <b>⚙️</b> : les réglages. <b>📜</b> : la fiche de ton personnage. <b>🏠</b> : le menu (continuer la dernière aventure, lancer le même groupe dans une nouvelle aventure, commencer une nouvelle campagne ou en charger une autre).</li>
      <li><b>La fin d'une aventure</b> : quand le but de l'aventure est atteint, le MJ raconte un épilogue et un écran « 🏁 Aventure terminée » propose l'aventure suivante du livre (pour les recueils comme Ghosts of Saltmarsh), une nouvelle aventure avec le même groupe, ou de continuer à explorer librement. Dites « fin de l'aventure » (ou le bouton 🏁 du menu) pour que le MJ conclue maintenant, et « l'aventure n'est pas finie » s'il a conclu trop tôt.</li>
      <li><b>La mémoire du MJ</b> : quand le même groupe part dans une nouvelle aventure, le MJ se souvient des aventures précédentes, des PNJ et des lieux rencontrés.</li>
      <li><b>Où commencer ?</b> Pour un livre déjà commencé ailleurs, l'écran « Où commencer ? » permet de reprendre à une partie précise. Si le groupe n'a pas le niveau conseillé pour une aventure d'un livre, l'écran de fin et l'écran « Où commencer ? » proposent de le monter au bon niveau : chaque personnage fait alors ses choix de montée de niveau.</li>
      <li><b>La sauvegarde</b> : la partie est enregistrée toute seule après chaque réponse. La mémoire de l'appareil est limitée (environ 5 Mo) : Réglages › Sauvegardes montre la place utilisée et permet d'archiver les aventures terminées dans un fichier. <b>Retour</b> : revenir en arrière.</li>
    </ul>
    <p><b>Le livre d'aventure.</b> Les livres intégrés (comme <i>Ghosts of Saltmarsh</i>) se déverrouillent avec ta clé Gemini. Tu peux aussi importer une aventure que tu possèdes au format Markdown (.md) dans ⚙️ Réglages › Sauvegardes et livres ; elle reste seulement dans la mémoire de l'appareil. Quand le groupe est dans un lieu relié au livre, le MJ reçoit le passage correspondant (la salle où vous êtes, les lieux de la ville dont vous parlez) et suit l'aventure telle qu'elle est écrite, avec les cartes, les monstres et les trésors prévus.</p>` },
];

// Trouve la section d'aide correspondant à un jet demandé (« Perception », « Sauvegarde de Dextérité »…)
function sectionPourJet(nom) {
  const t = (nom || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/contre la mort/.test(t)) return "pv";
  if (/concentration|fin de ton tour/.test(t)) return "durees";
  if (/sauvegarde/.test(t)) return "sauvegarde";
  if (/sort|incantation/.test(t)) return "magie";
  if (/empoign|bouscul|echapper|retenir|se liberer|prise de/.test(t)) return "actions";
  if (/de de vie|des de vie/.test(t)) return "pv";
  if (/attaque|degats/.test(t)) return "attaque";
  if (/initiative/.test(t)) return "combat";
  return "competences";
}
