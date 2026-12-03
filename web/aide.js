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
    <p><b>Le Maître du Jeu (MJ)</b> raconte le monde : il décrit les lieux, fait parler et agir tous les autres personnages (les « PNJ », personnages non joueurs : aubergistes, rois, monstres…) et décide de ce qui arrive. Ici, le MJ est une intelligence artificielle qui parle avec différentes voix.</p>
    <p><b>Tu peux tout tenter</b> : il n'y a pas de liste d'actions obligatoire. Quand le résultat est sûr (marcher dans une rue, ouvrir une porte non verrouillée), ça réussit. Quand c'est <b>incertain et que ça compte</b> (escalader un mur glissant, convaincre un garde), on <b>lance un dé</b> pour savoir ce qui se passe.</p>
    <p><b>Un peu de vocabulaire</b> : une <b>campagne</b> est une longue aventure jouée en plusieurs soirées ; une <b>scène</b> est un moment de l'histoire (une discussion à la taverne, un combat…) ; la <b>fiche de personnage</b> rassemble tous ses chiffres. Ici, c'est le MJ qui tient les fiches à jour pour vous.</p>
    <p>Le plus important : <b>il n'y a pas de mauvaise façon de jouer</b>. Pose des questions au MJ, essaie des idées folles, et amuse-toi.</p>` },

  { id: "personnage", titre: "🧝 Ton personnage", html: `
    <p>Un personnage se construit avec quelques grands choix. Chacun donne des capacités et des chiffres qui serviront pendant le jeu.</p>
    <p><b>Le peuple</b> (on dit aussi la race) : humain, elfe, nain… C'est son origine. Il donne des <b>bonus</b> à certaines caractéristiques et des talents naturels : les nains résistent au poison, les elfes voient dans le noir, les drakéides crachent un souffle comme les dragons.</p>
    <p><b>La classe</b> : c'est son « métier » d'aventurier, le choix le plus important. Elle décide de ce qu'il sait faire : le <b>guerrier</b> se bat avec des armes et des armures lourdes, le <b>magicien</b> lance des sorts appris dans un grimoire, le <b>roublard</b> est discret et frappe là où ça fait mal, le <b>clerc</b> soigne grâce à son dieu… Elle donne aussi son <b>dé de vie</b> (ses points de vie).</p>
    <p><b>L'historique</b> : ce qu'il faisait avant de partir à l'aventure (soldat, noble, criminel…). Il apporte deux <b>compétences</b>, un peu d'équipement et des idées pour son caractère.</p>
    <p><b>L'alignement</b> : sa boussole morale. <b>Bon</b> ou <b>mauvais</b> dit s'il aide les autres ; <b>loyal</b> ou <b>chaotique</b> dit s'il respecte les règles et les promesses ou s'il suit ses envies. C'est un repère pour l'interpréter, pas une prison.</p>
    <p><b>Le niveau</b> : un personnage commence au niveau 1 et peut monter jusqu'au niveau 20. À chaque niveau, il gagne des points de vie et de nouveaux pouvoirs. Le MJ décide quand le groupe monte de niveau, en général après une étape importante de l'aventure.</p>` },

  { id: "des", titre: "🎲 Les dés", html: `
    <p>D&amp;D utilise sept dés différents. Leur nom est un « d » suivi du nombre de faces : <b>d4</b> (une petite pyramide), <b>d6</b> (le dé classique), <b>d8</b>, <b>d10</b>, <b>d12</b>, <b>d20</b>, et <b>d100</b> (on lance deux d10 : un pour les dizaines, un pour les unités).</p>
    <p><b>Lire une formule</b> : « <b>2d6+3</b> » veut dire : lance <b>2</b> dés à <b>6</b> faces, additionne-les, puis <b>ajoute 3</b>. Si les dés font 4 et 5, le résultat est 4 + 5 + 3 = <b>12</b>.</p>
    <p><b>Le d20 est le dé du destin</b>. On le lance chaque fois qu'on veut savoir si une action réussit : attaquer, escalader, convaincre, résister à un poison… Plus le résultat est haut, mieux c'est. On y ajoute un <b>bonus</b> (expliqué dans « Les six caractéristiques » et « Compétences »), puis on compare le total à un nombre à atteindre.</p>
    <p><b>Les autres dés</b> mesurent surtout une quantité : les <b>dégâts</b> d'une arme (une dague fait 1d4, une épée longue 1d8, une hache à deux mains 1d12), les <b>soins</b> d'un sort ou les <b>points de vie</b> gagnés.</p>
    <p>Ici, tu n'as pas besoin de vrais dés : la table les lance pour toi quand tu appuies sur un bouton 🎲, et affiche le détail du calcul.</p>` },

  { id: "caracs", titre: "💪 Les six caractéristiques", html: `
    <p>Chaque personnage a six <b>caractéristiques</b> qui décrivent ses talents naturels. Chacune a une <b>valeur</b>, en général entre 8 (faible) et 18 (exceptionnel) ; 10 est la moyenne d'une personne ordinaire.</p>
    <table>
      <tr><td><b>Force</b></td><td>Les muscles : soulever, pousser, frapper fort avec une épée ou une hache.</td></tr>
      <tr><td><b>Dextérité</b></td><td>L'agilité et les réflexes : tirer à l'arc, esquiver, se faufiler. Elle rend plus difficile à toucher et aide à agir vite au combat.</td></tr>
      <tr><td><b>Constitution</b></td><td>L'endurance et la santé : elle donne des points de vie en plus et aide à résister au poison, au froid, à la fatigue.</td></tr>
      <tr><td><b>Intelligence</b></td><td>La mémoire et la logique : connaissances, enquêtes. C'est la magie du magicien.</td></tr>
      <tr><td><b>Sagesse</b></td><td>Les sens et le bon sens : remarquer un danger, deviner un mensonge, soigner. C'est la magie du clerc, du druide et du rôdeur.</td></tr>
      <tr><td><b>Charisme</b></td><td>La présence et l'assurance : convaincre, mentir, impressionner. C'est la magie du barde, de l'ensorceleur, de l'occultiste et du paladin.</td></tr>
    </table>
    <p><b>Valeur et modificateur.</b> Pendant le jeu, on n'utilise presque jamais la valeur elle-même, mais son <b>modificateur</b> : le petit bonus (ou malus) qu'on ajoute au dé. Il se calcule ainsi : (valeur − 10) ÷ 2, arrondi vers le bas.</p>
    <table>
      <tr><td>Valeur</td><td>8–9</td><td>10–11</td><td>12–13</td><td>14–15</td><td>16–17</td><td>18–19</td><td>20</td></tr>
      <tr><td>Modificateur</td><td><b>−1</b></td><td><b>+0</b></td><td><b>+1</b></td><td><b>+2</b></td><td><b>+3</b></td><td><b>+4</b></td><td><b>+5</b></td></tr>
    </table>
    <p><b>Exemple</b> : Varga a une Force de 17, donc un modificateur de <b>+3</b>. Quand il frappe avec sa hache ou enfonce une porte, il ajoute 3 au résultat du d20.</p>
    <p>Chaque caractéristique est découpée en <b>compétences</b> plus précises : voir le sujet suivant.</p>` },

  { id: "competences", titre: "🧭 Les compétences", html: `
    <p><b>Pourquoi des « sous-sections » sous les caractéristiques ?</b> Une caractéristique est un <b>talent naturel</b> ; une compétence est un <b>domaine où ce talent a été entraîné</b>. Deux personnes peuvent être aussi agiles l'une que l'autre, mais une seule a appris à se cacher sans bruit. Les compétences permettent de faire cette différence.</p>
    <p><b>La maîtrise.</b> Chaque personnage <b>maîtrise</b> quelques compétences, données par sa classe et son historique. Quand il fait un test dans une compétence maîtrisée, il ajoute son <b>bonus de maîtrise</b> (+2 au niveau 1, il augmente avec les niveaux jusqu'à +6) en plus du modificateur de caractéristique.</p>
    <p><b>Exemple</b> : Lorien et Varga ont tous les deux Dextérité 14 (+2). Lorien est roublard et maîtrise la Discrétion : pour se cacher, il lance d20 <b>+4</b> (+2 de Dextérité, +2 de maîtrise). Varga ne la maîtrise pas : il lance seulement d20 <b>+2</b>. Ils ont le même talent, mais Lorien est entraîné.</p>
    <p><b>Les 18 compétences</b>, rangées sous leur caractéristique :</p>
    <table>
      ${Object.entries(COMPETENCES).filter(([, l]) => l.length).map(([c, liste]) =>
        liste.map((k, i) => `<tr><td>${i === 0 ? `<b>${NOMS_LONGS[c]}</b>` : ""}</td><td><b>${k}</b> : ${EXPLICATIONS_COMPETENCES[k]}</td></tr>`).join("")).join("")}
    </table>
    <p>La <b>Constitution</b> n'a pas de compétence : on l'utilise directement pour tenir un effort long (courir des heures, retenir son souffle) et pour les jets de sauvegarde.</p>
    <p><b>Perception ou Investigation ?</b> La Perception, c'est <b>remarquer</b> quelque chose avec ses sens (« j'entends des pas »). L'Investigation, c'est <b>réfléchir</b> à ce qu'on a trouvé (« ces traces de griffes viennent du mur, donc il y a un passage secret »).</p>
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
    <p>Le MJ garde souvent le DD <b>secret</b> : on découvre si on a réussi par la suite de l'histoire. Un échec n'arrête pas toujours tout : parfois l'action réussit, mais avec un coût ou une complication.</p>` },

  { id: "attaque", titre: "⚔️ Attaques et dégâts", html: `
    <p>Une attaque se fait en <b>deux jets</b> : un pour savoir si on <b>touche</b>, un pour savoir <b>combien de mal</b> on fait.</p>
    <p><b>1. Le jet d'attaque</b> : d20 + modificateur + bonus de maîtrise (si le personnage sait manier cette arme, ce qui est presque toujours le cas). On touche si le total est <b>égal ou supérieur à la classe d'armure (CA)</b> de la cible.</p>
    <p><b>La classe d'armure</b>, c'est à quel point une créature est difficile à toucher : son armure, son bouclier, son agilité. Un gobelin a environ 15, un chevalier en armure complète 18 ou plus. Le MJ ne dit pas toujours la CA, mais il raconte si le coup porte.</p>
    <ul>
      <li>Armes de <b>corps à corps</b> (épée, hache, masse) : on utilise la <b>Force</b>.</li>
      <li>Armes <b>à distance</b> (arc, arbalète) et armes « de finesse » (dague, rapière) : la <b>Dextérité</b>.</li>
      <li><b>Sorts</b> : la caractéristique magique de la classe (Intelligence pour le magicien, Sagesse pour le clerc, Charisme pour le barde…).</li>
    </ul>
    <p><b>2. Le jet de dégâts</b>, seulement si l'attaque a touché (le MJ le demande ensuite) : le dé de l'arme + le même modificateur. Sur un coup critique, la table double elle-même les dés. Le total est retiré aux <b>points de vie</b> de la cible.</p>
    <p><b>Exemple</b> : Varga attaque un gobelin (CA 15) avec sa hache à deux mains. Jet d'attaque : il fait 11, +5 = <b>16</b>, il touche ! Dégâts : 1d12 + 3, il fait 7 + 3 = <b>10 dégâts</b>. Le gobelin, qui n'avait que 7 points de vie, s'effondre.</p>` },

  { id: "sauvegarde", titre: "🛡️ Jets de sauvegarde", html: `
    <p>Un <b>test</b>, c'est quand <b>ton personnage agit</b> (il escalade, il cherche, il convainc). Un <b>jet de sauvegarde</b>, c'est quand <b>quelque chose lui arrive</b> et qu'il essaie d'y <b>résister</b> : une boule de feu, un piège, un poison, un sort qui veut le contrôler.</p>
    <p><b>Le calcul</b> : d20 + modificateur de la caractéristique demandée (+ bonus de maîtrise si sa classe maîtrise cette sauvegarde). Si le total atteint le DD, le personnage résiste : il évite l'effet, ou subit seulement la moitié des dégâts.</p>
    <table>
      <tr><td><b>Dextérité</b></td><td>se jeter de côté : explosion, souffle de dragon, piège qui se déclenche.</td></tr>
      <tr><td><b>Constitution</b></td><td>encaisser : poison, maladie, froid extrême, garder sa concentration sur un sort.</td></tr>
      <tr><td><b>Sagesse</b></td><td>garder l'esprit clair : charme, peur, illusion.</td></tr>
      <tr><td><b>Force</b></td><td>tenir bon : ne pas être repoussé, renversé ou emporté.</td></tr>
      <tr><td><b>Intelligence</b></td><td>résister à une attaque contre l'esprit ou à une illusion très puissante.</td></tr>
      <tr><td><b>Charisme</b></td><td>rester soi-même : résister à une possession ou à un bannissement.</td></tr>
    </table>
    <p>Chaque classe maîtrise <b>deux</b> jets de sauvegarde : Force et Constitution pour le guerrier, Intelligence et Sagesse pour le magicien, etc.</p>
    <p><b>Exemple</b> : un piège lance des flammes. Le MJ demande une sauvegarde de Dextérité DD 13. Lorien fait 9, +2 = 11 : raté, il subit tous les dégâts. Avec 13 ou plus, il n'en aurait subi que la moitié.</p>` },

  { id: "avantage", titre: "⬆️ Avantage et désavantage", html: `
    <p>Plutôt que d'ajouter des petits bonus partout, D&amp;D utilise une règle simple quand la situation aide ou gêne vraiment.</p>
    <p><b>Avantage</b> : on lance <b>deux d20</b> et on garde le <b>meilleur</b>. Ça arrive quand on a une bonne idée ou une situation favorable : attaquer un ennemi qui ne nous a pas vus, recevoir l'aide d'un allié, viser une cible à terre au corps à corps.</p>
    <p><b>Désavantage</b> : on lance deux d20 et on garde le <b>pire</b>. Par exemple : agir dans le noir sans pouvoir voir, être empoisonné, tirer à l'arc sur quelqu'un qui est juste à côté de soi.</p>
    <p>Ça change beaucoup les chances : l'avantage vaut à peu près un bonus de <b>+5</b>, le désavantage un malus de −5.</p>
    <p><b>Ils ne s'additionnent pas</b> : trois raisons d'avoir l'avantage donnent toujours deux dés, pas quatre. Et si on a à la fois un avantage et un désavantage, ils s'annulent : on lance un seul d20.</p>
    <p>Ici, le bouton 🎲 indique « avec avantage » ou « avec désavantage », et la table lance les deux dés pour toi.</p>` },

  { id: "naturel", titre: "✨ 20 et 1 naturels", html: `
    <p>Un résultat <b>naturel</b>, c'est le chiffre <b>affiché par le d20 lui-même</b>, avant d'ajouter les bonus. Un « 20 naturel » veut dire que le dé est tombé sur 20, le meilleur résultat possible ; un « 1 naturel », sur 1, le pire.</p>
    <p><b>20 naturel sur un jet d'attaque = coup critique.</b> L'attaque touche automatiquement, même un ennemi très bien protégé, et on lance <b>deux fois les dés de dégâts</b>. Le modificateur, lui, ne s'ajoute qu'une fois. Exemple : une épée longue fait normalement 1d8+3 ; en coup critique, elle fait 2d8+3.</p>
    <p><b>1 naturel sur un jet d'attaque = raté automatique</b>, même avec un énorme bonus. Même les plus grands héros glissent parfois.</p>
    <p><b>Pour les tests et les jets de sauvegarde</b>, les règles officielles ne prévoient <b>pas</b> de réussite ou d'échec automatique : seul le total compte. Un 20 ne permet pas de sauter jusqu'à la lune ! Beaucoup de MJ racontent quand même un moment spectaculaire sur un 20, ou une petite maladresse sur un 1.</p>
    <p>Ici, la table suit la règle officielle : « coup critique » et « raté automatique » seulement pour les attaques. Si ta table préfère que le 20 et le 1 comptent partout, active la <b>règle maison</b> dans ⚙️ Réglages.</p>
    <p><b>Exception</b> : les <b>jets contre la mort</b>, quand un personnage est à 0 point de vie (voir « Points de vie et repos »). Là, un 20 le relève et un 1 compte comme deux échecs.</p>` },

  { id: "combat", titre: "🗡️ Le combat", html: `
    <p>Quand un combat commence, le jeu devient plus organisé : chacun joue <b>à son tour</b>.</p>
    <p><b>1. L'initiative.</b> Tout le monde lance d20 + modificateur de Dextérité. On joue ensuite du plus haut au plus bas. La table affiche cet ordre : « ⚔️ Lorien › Gobelin › Varga ».</p>
    <p><b>2. Le round.</b> Quand tout le monde a joué une fois, c'est un <b>round</b> (environ 6 secondes dans l'histoire), puis on recommence.</p>
    <p><b>3. Ton tour.</b> Tu peux faire, dans l'ordre que tu veux :</p>
    <ul>
      <li><b>Un déplacement</b> jusqu'à ta vitesse (en général 9 mètres), même en plusieurs fois (avancer, frapper, reculer).</li>
      <li><b>Une action</b> : <b>Attaquer</b>, <b>Lancer un sort</b>, <b>Foncer</b> (se déplacer deux fois plus loin), <b>Se désengager</b> (s'éloigner sans risque), <b>Esquiver</b> (les attaques contre toi ont un désavantage), <b>Aider</b> un allié (il gagne l'avantage), <b>Se cacher</b>, <b>Chercher</b>, <b>Utiliser un objet</b>, ou <b>Se tenir prêt</b> (préparer une action qui se déclenchera plus tard).</li>
      <li><b>Une action bonus</b>, seulement si un pouvoir ou un sort le permet (à partir du niveau 2, le roublard peut par exemple se cacher en action bonus).</li>
      <li><b>Parler</b> un peu : crier un avertissement, provoquer un ennemi.</li>
    </ul>
    <p><b>4. La réaction.</b> Une fois par round, même pendant le tour des autres, tu peux réagir. La plus courante est l'<b>attaque d'opportunité</b> : frapper un ennemi qui s'éloigne de toi.</p>
    <p><b>5. Les états.</b> Certains effets changent les jets, et la table les applique toute seule :</p>
    <ul>
      <li><b>À terre</b> : on attaque avec désavantage ; au corps à corps, on te touche plus facilement (avantage), à distance moins (désavantage).</li>
      <li><b>Aveuglé, empoisonné, entravé, effrayé</b> : tes attaques ont un désavantage. Contre une cible aveuglée ou entravée, on a l'avantage.</li>
      <li><b>Paralysé, étourdi, inconscient</b> : tu rates automatiquement les sauvegardes de Force et de Dextérité, et un coup au corps à corps qui te touche est un <b>coup critique</b>.</li>
      <li><b>Invisible</b> : avantage pour attaquer, désavantage pour celui qui t'attaque.</li>
      <li><b>Épuisement</b> (niveaux 1 à 6) : 1 = désavantage aux tests, 3 = désavantage aux attaques et sauvegardes, 4 = PV maximum divisés par deux, 6 = mort. Un repos long retire un niveau.</li>
    </ul>
    <p><b>6. La grille.</b> Pendant un combat, une grille apparaît sur la carte, posée sur les cases dessinées de la carte : <b>une case = 1,50 mètre</b>, et une diagonale compte comme une case. La table mesure les distances elle-même : un personnage ne va pas plus loin que sa vitesse (le double s'il fonce), une épée ne touche qu'un ennemi au contact (3 m avec une arme à allonge comme la hallebarde), un arc a une portée normale et une portée longue (avec désavantage au-delà de la première), et tirer avec un ennemi au contact donne un désavantage. Si quelqu'un s'éloigne d'un ennemi sans se désengager, la table résout l'attaque d'opportunité, ou fait apparaître ton bouton 🎲 si c'est toi qui peux frapper.</p>
    <p><b>Les lieux et le brouillard.</b> Sur les cartes préparées, la table connaît les murs, les portes, l'eau, les gouffres, les hauteurs et les objets. On contourne les murs, une porte fermée s'ouvre au passage mais une porte verrouillée bloque, l'eau profonde et les gravats comptent double, et tomber de haut fait mal. On ne voit pas à travers les murs : la carte reste dans le brouillard tant que vos personnages n'ont pas vu un endroit, et les ennemis hors de vue ne s'affichent pas. Les pièges et les passages secrets restent invisibles tant que vous ne les avez pas trouvés. Le brouillard peut être désactivé dans les réglages.</p>
    <p><b>Le livre d'aventure.</b> Si tu possèdes l'aventure (par exemple <i>Phandelver and Below</i>) au format Markdown (.md), importe-la dans Réglages → 📖 Importer un livre d'aventure. Elle reste seulement dans la mémoire de la TV. Quand le groupe est dans un lieu relié au livre, le MJ reçoit le passage correspondant (la salle où vous êtes, les lieux de la ville dont vous parlez) et suit l'aventure telle qu'elle est écrite.</p>
    <p><b>7. Les ressources.</b> Certaines capacités ont un nombre d'utilisations : Rage, Second souffle, points de ki, Imposition des mains… Ta fiche 📜 montre ce qu'il te reste, et la table refuse si tu n'en as plus.</p>
    <p><b>8. Les capacités de classe.</b> La table ajoute à ta fiche les capacités officielles de ta classe à chaque niveau, et applique elle-même les plus courantes : <b>Attaque supplémentaire</b> (deux attaques par action au niveau 5), <b>Attaque sournoise</b> du roublard (ajoutée aux dégâts quand il a l'avantage ou un allié au contact de la cible, une fois par tour), <b>Châtiment divin</b> du paladin (un emplacement de sort dépensé pour des dés radiants en plus), <b>Second souffle</b>, <b>Imposition des mains</b>, <b>Inspiration bardique</b> (le dé s'ajoute tout seul au prochain jet raté de l'allié), <b>Fougue</b>, arts martiaux du moine, critique sur 19-20 du Champion et Critique brutal du barbare.</p>
    <p>Tu n'as pas à retenir tout ça : dis simplement ce que tu veux faire, et le MJ s'occupe des règles.</p>` },

  { id: "magie", titre: "🔮 La magie", html: `
    <p>Les classes magiques (magicien, clerc, druide, barde, ensorceleur, occultiste, et plus tard le paladin et le rôdeur) lancent des <b>sorts</b>.</p>
    <p><b>Les tours de magie</b> sont de petits sorts qu'on peut lancer <b>à volonté</b>, sans limite : faire de la lumière, lancer un trait de feu, réparer un objet…</p>
    <p><b>Les sorts plus puissants</b> utilisent des <b>emplacements de sorts</b> : une sorte de réserve d'énergie magique. Chaque sort lancé consomme un emplacement ; on les récupère avec un <b>repos long</b> (l'occultiste, lui, les récupère après un repos court). Au niveau 1, un magicien a seulement deux emplacements : il faut choisir le bon moment !</p>
    <p><b>Le niveau d'un sort</b> va de 1 à 9 et n'est pas le même que le niveau du personnage. Un personnage de niveau 1 ne peut lancer que des sorts de niveau 1.</p>
    <p><b>La concentration</b> : certains sorts durent dans le temps (rendre invisible, maintenir un mur de feu). On ne peut en garder <b>qu'un seul à la fois</b>, et si on est blessé, on doit réussir une sauvegarde de Constitution pour ne pas le perdre.</p>
    <p><b>Ce que fait la table</b> : elle connaît les 317 sorts du SRD. Quand tu lances un sort, elle vérifie que tu le connais (ou que tu l'as préparé), que la cible est à portée, retire l'emplacement, lance les dégâts une seule fois, fait faire les sauvegardes aux monstres, applique les soins et gère la concentration. Un sort lancé avec un emplacement plus élevé devient plus fort, et les tours de magie grandissent aux niveaux 5, 11 et 17.</p>
    <p><b>Toucher avec un sort</b> : soit on fait un <b>jet d'attaque de sort</b> (comme une attaque, avec la caractéristique magique), soit c'est la cible qui fait un <b>jet de sauvegarde</b> contre le <b>DD de tes sorts</b> (8 + bonus de maîtrise + modificateur de la caractéristique magique).</p>` },

  { id: "pv", titre: "❤️ Points de vie et repos", html: `
    <p>Les <b>points de vie (PV)</b> mesurent combien de coups un personnage peut encaisser, mais aussi sa chance et sa volonté de tenir. Au niveau 1, il a le maximum de son <b>dé de vie</b> (d6 pour un magicien, d12 pour un barbare) plus son modificateur de Constitution. Les dégâts les font baisser, les soins les font remonter.</p>
    <p><b>À 0 PV, on ne meurt pas tout de suite</b> : on tombe <b>inconscient</b>. Au début de chacun de ses tours, le personnage fait un <b>jet contre la mort</b> : un d20, sans aucun bonus.</p>
    <ul>
      <li><b>10 ou plus</b> = un succès ; <b>moins de 10</b> = un échec.</li>
      <li><b>3 succès</b> : il est stabilisé (toujours inconscient, mais hors de danger). <b>3 échecs</b> : il meurt.</li>
      <li><b>1 naturel</b> = deux échecs d'un coup ; <b>20 naturel</b> = il reprend 1 PV et se relève.</li>
      <li>Recevoir des dégâts à 0 PV = un échec (deux sur un coup critique).</li>
      <li>La table compte les succès et les échecs, affichés près de ses PV : ☠️ 2✔ 1✖.</li>
      <li>N'importe quel soin, même petit, le réveille. Un allié peut aussi le stabiliser avec un test de Médecine DD 10.</li>
      <li>Rare : si un seul coup fait tomber à 0 PV et que les dégâts qui restent atteignent son maximum de PV, il meurt sur le coup.</li>
    </ul>
    <p><b>Les PV temporaires</b> (sorts comme Simulacre de vie ou Héroïsme) sont un bouclier : les dégâts les retirent en premier. Ils ne s'additionnent pas : on garde le plus grand. Ils s'affichent en bleu près des PV (+8).</p>
    <p><b>Se reposer</b> :</p>
    <ul>
      <li><b>Les dés de vie</b> : un par niveau, du type de ta classe (d10 pour un guerrier). Ta fiche 📜 indique combien il t'en reste, par exemple « 2/3 d10 ».</li>
      <li><b>Repos court</b> (environ 1 heure) : on peut dépenser des <b>dés de vie</b> pour regagner des PV (on lance le dé et on ajoute son modificateur de Constitution). Le MJ te demande combien tu en dépenses.</li>
      <li><b>Repos long</b> (une nuit de 8 heures) : on récupère <b>tous ses PV</b>, la <b>moitié</b> de ses dés de vie, et les lanceurs de sorts récupèrent leurs emplacements. On ne peut en faire qu'un par jour, et se reposer ne fait <b>jamais</b> monter de niveau.</li>
    </ul>
    <p>Pour vous reposer, dis-le simplement au MJ : « On monte le camp pour la nuit. »</p>` },

  { id: "monstres", titre: "🐉 Les monstres", html: `
    <p>Les monstres viennent du <b>Document de Référence du Système 5.1</b> (SRD), la partie officielle et gratuite des règles : 317 créatures, des gobelins aux dragons, avec leurs vraies statistiques.</p>
    <ul>
      <li>Quand des ennemis apparaissent, la table leur donne leurs <b>points de vie</b> et leur <b>classe d'armure</b> officiels, et les numérote : Gobelin 1, Gobelin 2…</li>
      <li>En haut à droite de la carte, <b>⚔️ Ennemis</b> montre leur état : en forme, blessé, mal en point, hors de combat. Comme à une vraie table, tu ne vois pas leurs PV exacts.</li>
      <li>Quand tu attaques, le bouton 🎲 indique la cible (« → Gobelin 1 »). La table compare ton jet à sa CA et retire les dégâts, en tenant compte de ses résistances.</li>
      <li>Quand un monstre attaque, la table lance ses dés contre ta CA et retire les dégâts de ta fiche. Les résultats s'affichent dans <b>🎲 Dés lancés par la table</b>, puis le MJ les raconte. Tu peux laisser Gemini lancer les dés des monstres dans ⚙️ Réglages.</li>
      <li>La table respecte aussi leurs règles spéciales : le nombre d'attaques par tour, la recharge des souffles (« recharge 5–6 » : un d6 à chaque tour), les actions légendaires et la Résistance légendaire. Pour un souffle ou un regard, elle crée tes boutons de sauvegarde et applique les dégâts selon ton résultat.</li>
      <li>Elle lance aussi leur <b>initiative</b> et donne l'ordre complet du combat.</li>
      <li>Pour un chef ou un monstre absent du SRD, le MJ prend le profil le plus proche : « Klarg (Gobelours) ».</li>
    </ul>
    <p class="recap">Ce travail comprend la documentation tirée du Document de Référence du Système 5.1 (« SRD 5.1 ») par Wizards of the Coast LLC, disponible à l'adresse https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence Creative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/legalcode.fr).</p>` },

  { id: "table", titre: "🎙️ Utiliser la table", html: `
    <ul>
      <li><b>🎙️ Parler — Lorien</b> (bouton OK) : dis ce que fait <b>ce personnage</b>, comme à une vraie table. « Je fouille le cadavre », « Je demande au marchand d'où vient cette épée ». Le bouton affiche le personnage qui a la parole : il suit automatiquement celui à qui le MJ s'adresse.</li>
      <li><b>Changer de personnage</b> : ◀ sur le bouton Parler passe au personnage suivant. Tu peux aussi commencer ta phrase par son nom : « Varga, je fouille le coffre ».</li>
      <li><b>🔁 Tour de table</b> : quand le MJ s'adresse à tout le groupe hors combat, chaque personnage annonce son action à son tour (« Lorien, que fais-tu ? » puis « Varga… »). Quand tout le monde a parlé, tout part ensemble au MJ. ⏭️ Passer : ce personnage ne fait rien. 📤 Envoyer maintenant : sans attendre les autres. Se désactive dans ⚙️ Réglages.</li>
      <li><b>En combat</b>, on joue chacun son tour dans l'ordre d'initiative : seul le personnage dont c'est le tour agit, puis le MJ fait jouer les monstres et s'arrête au personnage suivant.</li>
      <li><b>Boutons 🎲 rouges</b> : le MJ attend un jet de dé. Appuie sur OK pour le lancer avec le bon bonus, ou dis « lance le dé ». Quand tous les jets demandés sont faits, les résultats partent tout seuls au MJ. Le bouton <b>❓</b> à côté explique ce type de jet.</li>
      <li><b>Suggestions</b> : trois idées d'actions proposées par le MJ. OK sur l'une, ou dis « suggestion deux ». Tu restes toujours libre de faire autre chose.</li>
      <li><b>🎯 À toi…</b> : le personnage qui doit agir, et l'ordre de jeu pendant un combat.</li>
      <li>« <b>Lance un d20 plus 5</b> » : un jet de dé libre. « <b>Répète</b> » : réécouter la dernière scène. « <b>Aide</b> » : ouvrir cet écran.</li>
      <li><b>▲▼</b> : faire défiler le récit. <b>📖</b> : cette aide. <b>🏠</b> : le menu (continuer, charger ou commencer une campagne). <b>Retour</b> : revenir en arrière.</li>
    </ul>` },
];

// Trouve la section d'aide correspondant à un jet demandé (« Perception », « Sauvegarde de Dextérité »…)
function sectionPourJet(nom) {
  const t = (nom || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/contre la mort/.test(t)) return "pv";
  if (/sauvegarde/.test(t)) return "sauvegarde";
  if (/sort|incantation|concentration/.test(t)) return "magie";
  if (/de de vie|des de vie/.test(t)) return "pv";
  if (/attaque|degats/.test(t)) return "attaque";
  if (/initiative/.test(t)) return "combat";
  return "competences";
}
