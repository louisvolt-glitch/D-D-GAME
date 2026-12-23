// Bestiaire privé : profils de monstres hors SRD, tirés
//  1) des fiches de monstres présentes dans les livres d'aventure (annexes « >## Nom … **Armor Class** … »),
//  2) des bestiaires importés (fichier CSV exporté d'un outil comme 5etools), chiffrés comme les livres.
// Rien de tout cela n'est publié en clair : les livres et bestiaires restent sur l'appareil (IndexedDB)
// ou chiffrés avec la clé Gemini (assets/livres/*.bin).
// Les profils sont convertis au format de web/monstres.js (SRD) pour que les combats les gèrent pareil.

const Bestiaire = {
  index: new Map(),          // nom sans accents → { modele, priorite }
  compte: { livres: 0, importes: 0 },

  // Nom français affiché pour un profil anglais (la recherche du profil, elle, reste en anglais)
  NOMS_FR: {"Swarm of Insects": "Nuée d’insectes", "Acolyte": "Acolyte", "Cult Fanatic": "Fanatique de secte", "Crocodile": "Crocodile", "Giant Crocodile": "Crocodile géant", "Constrictor Snake": "Serpent constricteur", "Poisonous Snake": "Serpent venimeux", "Giant Poisonous Snake": "Serpent venimeux géant", "Swarm of Poisonous Snakes": "Nuée de serpents venimeux", "Swarm of Bats": "Nuée de chauves-souris", "Swarm of Ravens": "Nuée de corbeaux", "Mummy": "Momie", "Ochre Jelly": "Gelée ocre", "Giant Sea Horse": "Hippocampe géant", "Ogre": "Ogre", "Troll": "Troll", "Mastiff": "Molosse", "Boar": "Sanglier", "Black Bear": "Ours noir", "Vulture": "Vautour", "Raven": "Corbeau", "Rat": "Rat", "Bat": "Chauve-souris", "Giant Bat": "Chauve-souris géante", "Swarm of Insects (Spiders)": "Nuée d’insectes", "Sahuagin": "Sahuagin", "Merrow": "Merrow", "Gnoll": "Gnoll", "Bugbear": "Gobelours", "Tribal Warrior": "Guerrier tribal", "Archmage": "Archimage", "Werewolf": "Loup-garou", "Quasit": "Quasit", "Homunculus": "Homoncule", "Flying Snake": "Serpent volant", "Sea Horse": "Hippocampe", "Flying Sword": "Épée volante", "Rug of Smothering": "Tapis étrangleur", "Gargoyle": "Gargouille", "Basilisk": "Basilic", "Darkmantle": "Manteleur", "Grick": "Grick", "Rust Monster": "Oxydeur", "Otyugh": "Otyugh", "Hell Hound": "Molosse infernal", "Aboleth": "Aboleth", "Adult Bronze Dragon": "Dragon de bronze adulte", "Adult Green Dragon": "Dragon vert adulte", "Air Elemental": "Élémentaire de l'air", "Amphisbaena": "Amphisbène", "Ancient Bronze Dragon": "Dragon de bronze vénérable", "Animated Armor": "Armure animée", "Ankheg": "Ankheg", "Assassin Vine": "Liane assassine", "Awakened Tree": "Arbre éveillé", "Baboon": "Babouin", "Bandit Captain": "Capitaine bandit", "Bard": "Barde", "Black Pudding": "Pouding noir", "Blink Dog": "Chien esquiveur", "Blood Hawk": "Faucon de sang", "Brown Bear": "Ours brun", "Bullywug Croaker": "Coasseur bullywug", "Bullywug Royal": "Roi bullywug", "Bullywug Warrior": "Guerrier bullywug", "Bullywug Knight": "Chevalier bullywug", "Bullywug Bog Sage": "Sage des marais bullywug", "Camel": "Chameau", "Chuul": "Cthuul", "Clockwork Iron Cobra": "Cobra de fer mécanique", "Commoner": "Roturier", "Crab": "Crabe", "Cultist": "Sectateur", "Cultist Fanatic": "Fanatique de secte", "Death Knight": "Chevalier de la mort", "Deep Scion": "Rejeton des profondeurs", "Demilich": "Demi-liche", "Dire Wolf": "Loup sanguinaire", "Dolphin": "Dauphin", "Draft Horse": "Cheval de trait", "Dragon Turtle": "Tortue-dragon", "Drowned Ascetic": "Ascète noyé", "Drowned Assassin": "Assassin noyé", "Drowned Blade": "Lame noyée", "Drowned Master": "Maître noyé", "Druid": "Druide", "Dryad": "Dryade", "Flameskull": "Crâne enflammé", "Flesh Golem": "Golem de chair", "Gelatinous Cube": "Cube gélatineux", "Ghast": "Blême", "Ghost": "Fantôme", "Ghoul": "Goule", "Giant Ape": "Singe géant", "Giant Boar": "Sanglier géant", "Giant Centipede": "Mille-pattes géant", "Giant Constrictor Snake": "Serpent constricteur géant", "Giant Coral Snake": "Serpent corail géant", "Giant Crab": "Crabe géant", "Giant Eagle": "Aigle géant", "Giant Frog": "Grenouille géante", "Giant Lizard": "Lézard géant", "Giant Octopus": "Pieuvre géante", "Giant Rat": "Rat géant", "Giant Sea Eel": "Anguille de mer géante", "Giant Seahorse": "Hippocampe géant", "Giant Shark": "Requin géant", "Giant Spider": "Araignée géante", "Giant Toad": "Crapaud géant", "Giant Wasp": "Guêpe géante", "Giant Weasel": "Belette géante", "Giant White Moray Eel": "Murène blanche géante", "Giant Wolf Spider": "Araignée-loup géante", "Gladiator": "Gladiateur", "Gnoll Pack Lord": "Chef de meute gnoll", "Goat": "Chèvre", "Goblin": "Gobelin", "Goblin Boss": "Chef gobelin", "Gorgon": "Gorgone", "Gray Ooze": "Vase grise", "Green Hag": "Guenaude verte", "Guard": "Garde", "Harpy": "Harpie", "Harpy Matriarch": "Matriarche harpie", "Hawk": "Faucon", "Hobgoblin": "Hobgobelin", "Hunter Shark": "Requin-chasseur", "Hydra": "Hydre", "Imp": "Diablotin", "Invisible Stalker": "Traqueur invisible", "Iron Golem": "Golem de fer", "Jackalwere": "Chacal-garou", "Juvenile Kraken": "Jeune kraken", "Killer Whale": "Épaulard", "Knight": "Chevalier", "Kobold": "Kobold", "Koalinth Sergeant": "Sergent koalinth", "Kraken Priest": "Prêtre du kraken", "Kuo-toa Monitor": "Moniteur kuo-toa", "Kuo-toa Whip": "Fouetteur kuo-toa", "Lamia": "Lamie", "Living Iron Statue": "Statue de fer vivante", "Lizardfolk": "Homme-lézard", "Lizardfolk Commoner": "Homme-lézard du peuple", "Lizardfolk Geomancer": "Géomancien homme-lézard", "Lizardfolk Render": "Déchireur homme-lézard", "Lizardfolk Scaleshield": "Bouclier-écaille homme-lézard", "Lizardfolk Sovereign": "Souverain homme-lézard", "Lizardfolk Subchief": "Sous-chef homme-lézard", "Lizardfolk Warden": "Gardien homme-lézard", "Locathah Hunter": "Chasseur locathah", "Magma Mephit": "Méphite magmatique", "Manes": "Mânes", "Maw Demon": "Démon-gueule", "Medusa": "Méduse", "Merfolk": "Thalasséen", "Merfolk Salvager": "Récupérateur thalasséen", "Minotaur": "Minotaure", "Minotaur Living Crystal Statue": "Minotaure de cristal vivant", "Minotaur Skeleton": "Minotaure squelette", "Monstrous Peryton": "Peryton monstrueux", "Mud Mephit": "Méphite de boue", "Myconid Adult": "Myconide adulte", "Myconid Sovereign": "Souverain myconide", "Myconid Sprout": "Jeune myconide", "Needle Blight": "Aiguilleux", "Night Hag": "Guenaude nocturne", "Octopus": "Pieuvre", "Ogre Zombie": "Ogre zombi", "Orc": "Orc", "Orc War Chief": "Chef de guerre orc", "Orog": "Orog", "Owlbear": "Hibours", "Phase Spider": "Araignée de phase", "Pirate": "Pirate", "Pirate Bosun": "Maître d'équipage pirate", "Pirate Captain": "Capitaine pirate", "Pirate Deck Wizard": "Magicien de pont pirate", "Pirate First Mate": "Second pirate", "Plesiosaurus": "Plésiosaure", "Priest": "Prêtre", "Pteranodon": "Ptéranodon", "Red Slaad": "Slaad rouge", "Reef Shark": "Requin de récif", "Sahuagin Baron": "Baron sahuagin", "Sahuagin Blademaster": "Maître-lame sahuagin", "Sahuagin Champion": "Champion sahuagin", "Sahuagin Coral Smasher": "Briseur de corail sahuagin", "Sahuagin Deep Diver": "Plongeur des abysses sahuagin", "Sahuagin Hatchling Swarm": "Nuée de petits sahuagins", "Sahuagin High Priestess": "Grande prêtresse sahuagin", "Sahuagin Priest": "Prêtresse sahuagin", "Sahuagin Warrior": "Guerrier sahuagin", "Sahuagin Wave Shaper": "Façonneur de vagues sahuagin", "Scout": "Éclaireur", "Sea Hag": "Guenaude marine", "Sea Lion": "Lion de mer", "Shadow": "Ombre", "Shambling Mound": "Tertre errant", "Shell Shark": "Requin à carapace", "Shield Guardian": "Garde animé", "Shrieker": "Criard", "Skeletal Alchemist": "Alchimiste squelette", "Skeletal Juggernaut": "Colosse squelettique", "Skeletal Swarm": "Nuée d'ossements", "Skeleton": "Squelette", "Specter": "Spectre", "Spider": "Araignée", "Sprite": "Esprit follet", "Spy": "Espion", "Stirge": "Strige", "Stone Golem": "Golem de pierre", "Storm Giant": "Géant des tempêtes", "Storm Giant Quintessent": "Géant des tempêtes quintessent", "Swarm of Rats": "Nuée de rats", "Swarm of Quippers": "Nuée de piranhas", "Swarm of Rot Grubs": "Nuée de vers putrides", "Thug": "Malfrat", "Treant": "Sylvanien", "Tough": "Malfrat", "Twig Blight": "Brindilleux", "Unicorn": "Licorne", "Vampire Spawn": "Rejeton vampirique", "Vampiric Jade Statue": "Statue de jade vampirique", "Veteran": "Vétéran", "Vine Blight": "Lianeux", "Violet Fungus": "Thallophyte violette", "Warrior": "Guerrier", "Water Elemental": "Élémentaire de l'eau", "Wererat": "Rat-garou", "Wight": "Nécrophage", "Will-o'-Wisp": "Feu follet", "Winged Kobold": "Kobold ailé", "Wolf": "Loup", "Wraith": "Âme-en-peine", "Young Black Dragon": "Jeune dragon noir", "Young Bronze Dragon": "Jeune dragon de bronze", "Zombie": "Zombi", "Quipper": "Piranha", "Mage": "Mage", "Noble": "Noble", "Bandit": "Bandit", "Assassin": "Assassin", "Berserker": "Berserker", "Banshee": "Banshee"},
  // Noms d'attaques et d'actions des profils anglais, traduits pour l'affichage
  ATTAQUES_FR: {"Acid Breath": "Souffle acide", "Acid Spray": "Jet d'acide", "Animate Trees": "Animation des arbres", "Animating Spores": "Spores animatrices", "Aquatic Lash": "Fouet aquatique", "Arcane Burst": "Explosion arcanique", "Aura of Annihilation": "Aura d'annihilation", "Avalanche of Bones": "Avalanche d'os", "Battleaxe": "Hache d'armes", "Beak": "Bec", "Beguile": "Envoûtement", "Bite": "Morsure", "Bites": "Morsures", "Blade": "Lame", "Bladed Arm": "Bras-lame", "Blood Reaper": "Faucheuse de sang", "Bone Javelin": "Javeline en os", "Bone Whip": "Fouet d'os", "Boulder Toss": "Lancer de rocher", "Bubble Dash": "Ruée de bulles", "Cacophony": "Cacophonie", "Captain's Charm": "Charme du capitaine", "Change Shape": "Changement de forme", "Charge": "Charge", "Charged Tendril": "Vrille chargée", "Charging Horn": "Corne chargeante", "Charm": "Charme", "Chromatic Spittle": "Crachat chromatique", "Claw": "Griffe", "Claws": "Griffes", "Club": "Gourdin", "Conjure Slimy Glob": "Boule visqueuse", "Constrict": "Constriction", "Constricting Vine": "Liane étrangleuse", "Consume Life": "Dévorer la vie", "Consume Memories": "Dévorer les souvenirs", "Coral Rapier": "Rapière de corail", "Corrupting Touch": "Contact corrupteur", "Create Specter": "Création de spectre", "Croaked Decree": "Décret coassé", "Cunning Action": "Ruse", "Dagger": "Dague", "Death Glare": "Regard mortel", "Deathless Agility": "Agilité immortelle", "Deathless Strike": "Frappe immortelle", "Deathly Wail": "Plainte mortelle", "Detect": "Détection", "Disgorge": "Régurgitation", "Dissolving Pseudopod": "Pseudopode dissolvant", "Dive Attack": "Attaque en piqué", "Divine Aid": "Aide divine", "Dominate Mind": "Domination de l'esprit", "Dragon-Tooth Blade": "Lame en dent de dragon", "Draining Swipe": "Coup draineur", "Dread Authority": "Autorité terrifiante", "Dread Blade": "Lame funeste", "Earth Burst": "Éruption de terre", "Earthen Maul": "Maillet de terre", "Enchanting Bow": "Arc enchanteur", "Energy Drain": "Absorption d'énergie", "Engulf": "Engloutissement", "Entangling Plants": "Plantes enchevêtrantes", "Entangling Vines": "Lianes enchevêtrantes", "Envenomed Crossbow": "Arbalète empoisonnée", "Ethereal Jaunt": "Saut éthéré", "Etherealness": "Forme éthérée", "Faerie Dust": "Poussière de fée", "Fell Word": "Parole funeste", "Fetid Cloud": "Nuage fétide", "Fiendish Aid": "Aide fiélonne", "Fiery Bolt": "Trait de feu", "Fire Breath": "Souffle de feu", "Fire Ray": "Rayon de feu", "Fist": "Poing", "Fleeting Form": "Forme fugace", "Fling": "Projection", "Flying Shards": "Éclats volants", "Force Bolt": "Trait de force", "Gaze": "Regard", "Glaive": "Glaive", "Gore": "Coup de corne", "Grave Strike": "Frappe sépulcrale", "Grave-Dust Flight": "Envol de poussière tombale", "Greataxe": "Hache à deux mains", "Greatclub": "Massue", "Greatsword": "Épée à deux mains", "Guiding Light": "Lumière guide", "Gust": "Rafale", "Hail of Bark": "Grêle d'écorce", "Hail of Stone": "Grêle de pierres", "Hammer": "Marteau", "Hand Crossbow": "Arbalète de poing", "Harpoon": "Harpon", "Heart Sight": "Vision du cœur", "Heavy Crossbow": "Arbalète lourde", "Hellfire Orb": "Orbe de feu infernal", "Hook": "Crochet", "Hooked Net": "Filet à crochets", "Hooves": "Sabots", "Horrific Visage": "Visage terrifiant", "Horrify": "Épouvante", "Howl": "Hurlement", "Illusory Appearance": "Apparence illusoire", "Incite Rampage": "Frénésie", "Inject Toxin": "Injection de toxine", "Injecting Claw": "Griffe injectante", "Ink Cloud": "Nuage d'encre", "Insectile Rapier": "Rapière d'insecte", "Invisibility": "Invisibilité", "Javelin": "Javeline", "Jaws of Semuanya": "Mâchoires de Semuanya", "Lash": "Coup de fouet", "Leap": "Bond", "Life Drain": "Absorption de vie", "Life-Draining Tentacle": "Tentacule draineur de vie", "Light Crossbow": "Arbalète légère", "Light Hammer": "Marteau léger", "Light of Sekolah": "Lumière de Sekolah", "Lightning Breath": "Souffle de foudre", "Lightning Storm": "Tempête de foudre", "Lightning Strike": "Frappe de foudre", "Lightning Sword": "Épée de foudre", "Lob Acid": "Jet d'acide", "Longbow": "Arc long", "Longsword": "Épée longue", "Lunge": "Fente", "Luring Song": "Chant envoûtant", "Mace": "Masse d'armes", "Mind Invasion": "Invasion mentale", "Mind-Breaking Touch": "Toucher brise-esprit", "Misty Step": "Pas brumeux", "Misty Veil": "Voile de brume", "Morningstar": "Morgenstern", "Move": "Déplacement", "Mud Breath": "Souffle de boue", "Multiattack": "Attaques multiples", "Necrosis": "Nécrose", "Necrotic Bow": "Arc nécrotique", "Necrotic Burst": "Explosion nécrotique", "Necrotic Ink": "Encre nécrotique", "Necrotic Sword": "Épée nécrotique", "Needle Sword": "Épée-aiguille", "Needles": "Aiguilles", "Nightmare Haunting": "Hantise cauchemardesque", "Nimble Escape": "Fuite agile", "Noxious Miasma": "Miasme nocif", "One with the Storm": "Ne faire qu'un avec la tempête", "Pacifying Spores": "Spores apaisantes", "Pact Blade": "Lame de pacte", "Paralyzing Tentacles": "Tentacules paralysants", "Parry": "Parade", "Petrifying Breath": "Souffle pétrifiant", "Petrifying Gaze": "Regard pétrifiant", "Pincer": "Pince", "Pincer Staff": "Bâton-pince", "Pistol": "Pistolet", "Poison Breath": "Souffle empoisonné", "Poison Ray": "Rayon empoisonné", "Possession": "Possession", "Pounce": "Bond", "Proboscis": "Trompe", "Protection": "Protection", "Protective Magic": "Magie protectrice", "Pseudopod": "Pseudopode", "Psychic Drain": "Absorption psychique", "Pummel": "Martèlement", "Quarterstaff": "Bâton", "Radiant Flame": "Flamme radieuse", "Radiant Horn": "Corne radieuse", "Ram": "Coup de bélier", "Rampage": "Déchaînement", "Rapier": "Rapière", "Rapport Spores": "Spores de communion", "Redirect Attack": "Détourner l'attaque", "Reel": "Ramener", "Rend": "Lacération", "Rend the Field": "Déchirer le champ de bataille", "Repulsion Breath": "Souffle répulsif", "Reveal": "Révélation", "Riposte": "Riposte", "Ritual Sickle": "Faucille rituelle", "Royal Spear": "Lance royale", "Rusted Longsword": "Épée longue rouillée", "Scimitar": "Cimeterre", "Scratch": "Égratignure", "Second Wind": "Second souffle", "Shadow Stealth": "Discrétion des ombres", "Shape-Shift": "Métamorphose", "Shield Bash": "Coup de bouclier", "Shield Block": "Blocage au bouclier", "Shield of Faith": "Bouclier de la foi", "Shimmering Shield": "Bouclier miroitant", "Shock": "Décharge", "Shortbow": "Arc court", "Shortsword": "Épée courte", "Shred": "Déchiquetage", "Slam": "Coup", "Slash": "Taillade", "Sleep Gaze": "Regard soporifique", "Slow": "Lenteur", "Snake Hair": "Chevelure de serpents", "Spear": "Lance", "Spear the Helpless": "Embrocher les sans-défense", "Spectral Jaws": "Mâchoires spectrales", "Spellcasting": "Incantation", "Spiked Shield": "Bouclier à pointes", "Split": "Division", "Spores": "Spores", "Steam Breath": "Souffle de vapeur", "Sticky Net": "Filet collant", "Sticky Shield": "Bouclier collant", "Sting": "Dard", "Storm Bolt": "Trait de tempête", "Storm Sword": "Épée de tempête", "Stunning Screech": "Cri étourdissant", "Swallow": "Avaler", "Swoop": "Piqué", "Tail": "Queue", "Tail Spike": "Pointe caudale", "Talons": "Serres", "Talons Attack": "Attaque des serres", "Taunt": "Provocation", "Teleport": "Téléportation", "Tentacle": "Tentacule", "Tentacle Attack": "Attaque de tentacule", "Tentacles": "Tentacules", "Thorn Burst": "Explosion d'épines", "Thunderbolt": "Coup de foudre", "Thunderclap": "Coup de tonnerre", "Thunderous Slam": "Coup tonitruant", "Thunderous Touch": "Toucher tonitruant", "Tooth Dagger": "Dague en dent", "Toothsome Staff": "Bâton à dents", "Toxic Ink": "Encre toxique", "Trample": "Piétinement", "Tree Stride": "Voyage par les arbres", "Trident": "Trident", "Unarmed Strike": "Coup à mains nues", "Unicorn's Blessing": "Bénédiction de la licorne", "Vanish": "Disparition", "Verdant Wisp": "Feu follet verdoyant", "Vine Lash": "Fouet de liane", "Vine Staff": "Bâton de liane", "Visage of Desire": "Visage du désir", "Voice of the Kraken": "Voix du kraken", "Vortex": "Vortex", "Warhammer": "Marteau de guerre", "Warp Shadow": "Ombre déformante", "Water Jet": "Jet d'eau", "Wavecutter Blade": "Lame tranche-vague", "Web": "Toile", "Web Strand": "Fil de toile", "Whelm": "Submersion", "Whip": "Fouet", "Whirl": "Tournoiement", "Whirlpool": "Tourbillon", "Whirlwind": "Tourbillon", "Wind Javelin": "Javeline de vent", "Wind Swipe": "Coup de vent", "Withering Gaze": "Regard flétrissant", "Withering Touch": "Toucher flétrissant", "Sling": "Fronde", "Dart": "Fléchette", "Flail": "Fléau", "Handaxe": "Hachette", "Halberd": "Hallebarde", "Pike": "Pique", "Maul": "Maillet", "War Pick": "Pic de guerre", "Net": "Filet", "Blowgun": "Sarbacane", "Sickle": "Faucille", "Whip Attack": "Coup de fouet", "Horn": "Corne", "Horns": "Cornes", "Tusk": "Défense", "Tusks": "Défenses", "Hoof": "Sabot", "Wing": "Aile", "Wings": "Ailes", "Wing Attack": "Coup d'ailes", "Breath Weapon": "Souffle", "Frightful Presence": "Présence terrifiante", "Rock": "Rocher", "Glaaar-pat": "Glaaar-pat", "Rooooo-glog": "Rooooo-glog"},
  // Traits, capacités et armes courants des profils anglais (complète ATTAQUES_FR)
  TRAITS_FR: {"Magic Resistance": "Résistance à la magie", "Amphibious": "Amphibie", "Unusual Nature": "Nature inhabituelle", "Spider Climb": "Pattes d'araignée", "Sunlight Sensitivity": "Sensibilité au soleil", "Innate Spellcasting": "Incantation innée", "Spellcasting": "Incantation", "Pack Tactics": "Tactique de groupe", "Regeneration": "Régénération", "False Appearance": "Apparence trompeuse", "Siege Monster": "Démolisseur", "Immutable Form": "Forme immuable", "Flyby": "Vol rasant", "Incorporeal Movement": "Mouvement incorporel", "Attack": "Attaque", "Swarm": "Nuée", "Keen Smell": "Odorat aiguisé", "Fey Ancestry": "Ascendance féerique", "Amorphous": "Amorphe", "Undead Nature": "Nature de mort-vivant", "Hold Breath": "Apnée", "Magic Weapons": "Armes magiques", "Construct Nature": "Nature d'artificiel", "Tunneler": "Fouisseur", "Water Breathing": "Respiration aquatique", "Undead Fortitude": "Endurance de mort-vivant", "Illumination": "Illumination", "Standing Leap": "Saut sans élan", "Devil's Sight": "Vision du diable", "Charge": "Charge", "Web Walker": "Marche sur les toiles", "Evasion": "Esquive totale", "Cast a Spell": "Lancer un sort", "Death Burst": "Explosion mortelle", "Shapechanger": "Métamorphe", "Blood Frenzy": "Frénésie sanguinaire", "Reduced Threat": "Menace réduite", "Tail Attack": "Attaque de queue", "Wing Attack": "Attaque d'ailes", "Mimicry": "Imitation", "Stomp": "Piétinement", "Stinger": "Dard", "Antimagic Susceptibility": "Vulnérabilité à l'antimagie", "Turn Resistance": "Résistance au renvoi", "Aggressive": "Agressivité", "Mind Blast": "Explosion mentale", "Demonic Restoration": "Restauration démoniaque", "Darklord Restoration": "Restauration du seigneur des ténèbres", "Trident": "Trident", "Uncanny Dodge": "Esquive instinctive", "Cold Breath": "Souffle de froid", "Psychic Step": "Pas psychique", "Psionics": "Psionique", "Stench": "Puanteur", "Lightning Absorption": "Absorption de la foudre", "Sunlight Hypersensitivity": "Hypersensibilité au soleil", "Limited Amphibiousness": "Amphibie limité", "Special Equipment": "Équipement spécial", "Death Throes": "Agonie", "Disintegration": "Désintégration", "Web Sense": "Perception des toiles", "Sun Sickness": "Mal du soleil", "Unarmored Defense": "Défense sans armure", "Extract Brain": "Extraction de cerveau", "Dwarven Resilience": "Résistance naine", "Sneak Attack": "Attaque sournoise", "Brute": "Brutalité", "Berserk": "Berserk", "Reckless": "Téméraire", "Grappler": "Lutteur", "Rejuvenation": "Renaissance", "Keen Sight": "Vue aiguisée", "Keen Hearing and Sight": "Ouïe et vue aiguisées", "Adhesive": "Adhésif", "Glide": "Vol plané", "Keen Hearing and Smell": "Ouïe et odorat aiguisés", "Eye Rays": "Rayons oculaires", "Eye Ray": "Rayon oculaire", "Axiomatic Mind": "Esprit axiomatique", "Enlarge": "Agrandissement", "Heated Body": "Corps brûlant", "Breath Weapons": "Armes de souffle", "Ice Walk": "Marche sur la glace", "Fire Aura": "Aura de feu", "Brave": "Courageux", "Sure-Footed": "Pied sûr", "Keen Hearing": "Ouïe aiguisée", "Duergar Resilience": "Résistance duergar", "Shark Telepathy": "Télépathie avec les requins", "Crush": "Écrasement", "Elemental Nature": "Nature élémentaire", "Diabolical Restoration": "Restauration diabolique", "Glaive": "Coutille", "Corrosive Form": "Forme corrosive", "Swamp Camouflage": "Camouflage des marais", "Telepathic Bond": "Lien télépathique", "Ethereal Sight": "Vision éthérée", "Stake to the Heart": "Pieu dans le cœur", "Evil Eye": "Mauvais œil", "Flammable": "Inflammable", "Talon": "Serre", "Tongue": "Langue", "Tail Swipe": "Balayage de queue", "Keen Sight and Smell": "Vue et odorat aiguisés", "Spell Mimicry": "Imitation de sort", "Strike": "Frappe", "Sunlight Weakness": "Faiblesse au soleil", "Protection": "Protection", "Inscrutable": "Impénétrable", "Echolocation": "Écholocalisation", "Forbiddance": "Interdiction", "Plant Camouflage": "Camouflage végétal", "Stab": "Coup d'estoc", "Shield": "Bouclier", "Air Form": "Forme d'air", "Surprise Attack": "Attaque surprise", "Fiendish Restoration": "Restauration fiélone", "Staff": "Bâton", "Trampling Charge": "Charge écrasante", "Avoidance": "Évitement", "Labyrinthine Recall": "Mémoire des labyrinthes", "Hurl Flame": "Jet de flammes", "Earth Glide": "Glissement de terrain", "Tendril": "Vrille", "Peck": "Coup de bec", "Beast of Burden": "Bête de somme", "Speak with Beasts and Plants": "Communication avec les bêtes et les plantes", "Necrotic Weapons": "Armes nécrotiques", "Undead Restoration": "Restauration de mort-vivant", "Mental Fortitude": "Force mentale", "Curse": "Malédiction", "Counterspell": "Contresort", "Sleep Breath": "Souffle de sommeil", "Spike": "Pointe", "Aversion to Fire": "Aversion pour le feu", "Paralyzing Breath": "Souffle paralysant", "Snow Camouflage": "Camouflage des neiges", "Radiant Strike": "Frappe radieuse", "Fey Step": "Pas féerique", "Paralyzing Touch": "Contact paralysant", "Forest Camouflage": "Camouflage forestier", "Limited Telepathy": "Télépathie limitée", "Turning Defiance": "Défi au renvoi", "Misty Escape": "Fuite brumeuse", "Creature Sense": "Perception des créatures", "Elemental Breath": "Souffle élémentaire", "Healing Touch": "Toucher guérisseur", "Speak with Beasts": "Communication avec les bêtes", "Spell Immunity": "Immunité aux sorts", "Shadow Traveler": "Voyageur des ombres", "Multiple Heads": "Têtes multiples", "Reactive Heads": "Têtes vigilantes", "Psychic Crush": "Écrasement psychique", "Necrotic Bolt": "Trait nécrotique", "Extra Attack": "Attaque supplémentaire", "Boulder": "Rocher", "Astral Step": "Pas astral", "Magical Strike": "Frappe magique", "Limited Magic Immunity": "Immunité limitée à la magie", "Potent Cantrip": "Sort mineur puissant", "Vampire Weakness": "Faiblesses du vampire", "Vampire Weaknesses": "Faiblesses du vampire", "Sunlight": "Lumière du soleil", "Water Dependency": "Dépendance à l'eau", "Fear of Fire": "Peur du feu", "Chilling Gaze": "Regard glaçant", "Darkness Aura": "Aura de ténèbres", "Phase": "Phase", "Radiant Absorption": "Absorption radiante", "Fire Absorption": "Absorption du feu", "Two Heads": "Deux têtes", "Mandibles": "Mandibules", "Force Strike": "Frappe de force", "Radiant Ray": "Rayon radieux", "Smother": "Étouffement", "Smite": "Châtiment", "Assassinate": "Assassinat", "Leadership": "Commandement", "Touch": "Contact", "Unyielding": "Inflexible", "Fear Aura": "Aura de terreur", "Lance": "Lance d'arçon", "Shadow Step": "Pas de l'ombre", "Alien Mind": "Esprit étranger", "Stone Camouflage": "Camouflage minéral", "Arcane Spear": "Lance arcanique", "Blood Sense": "Perception du sang", "Tail Stinger": "Dard caudal", "Barbed Tail": "Queue barbelée", "Dreadful Glare": "Regard terrifiant", "Shriek": "Hurlement", "Sense Magic": "Perception de la magie", "Light Sensitivity": "Sensibilité à la lumière", "Ooze Nature": "Nature de vase", "Scythe": "Faux", "Combat Ready": "Prêt au combat", "Running Leap": "Saut avec élan", "Cantrip": "Sort mineur", "Displacement": "Déplacement illusoire", "Wakeful": "Vigilant", "Nimble Escape": "Fuite agile", "Martial Advantage": "Avantage martial", "Parry": "Parade", "Pounce": "Bond", "Rampage": "Saccage", "Cunning Action": "Ruse", "Gruumsh's Fury": "Fureur de Gruumsh", "Battle Cry": "Cri de guerre", "Keen Senses": "Sens aiguisés", "Fly": "Vol", "Shadow Stealth": "Discrétion dans l'ombre", "Frightful Presence": "Présence terrifiante", "Legendary Resistance": "Résistance légendaire", "Detect": "Détection", "Wing Attack (Costs 2 Actions)": "Attaque d'ailes (coûte 2 actions)", "Change Shape": "Changement de forme", "Read Thoughts": "Lecture des pensées", "Teleport": "Téléportation", "Invisibility": "Invisibilité", "Engulf": "Engloutissement", "Horrifying Visage": "Visage terrifiant", "Possession": "Possession", "Etherealness": "Forme éthérée", "Life Drain": "Absorption de vie", "Summon": "Invocation", "Heal": "Guérison", "Healing": "Guérison", "Shortbow": "Arc court", "Longbow": "Arc long", "Shortsword": "Épée courte", "Longsword": "Épée longue", "Greatsword": "Épée à deux mains", "Greataxe": "Hache à deux mains", "Greatclub": "Massue", "Handaxe": "Hachette", "Javelin": "Javeline", "Spear": "Lance", "Dagger": "Dague", "Scimitar": "Cimeterre", "Rapier": "Rapière", "Mace": "Masse d'armes", "Warhammer": "Marteau de guerre", "Maul": "Maillet d'armes", "Morningstar": "Morgenstern", "Pike": "Pique", "Halberd": "Hallebarde", "Light Crossbow": "Arbalète légère", "Heavy Crossbow": "Arbalète lourde", "Hand Crossbow": "Arbalète de poing", "Sling": "Fronde", "Club": "Gourdin", "Quarterstaff": "Bâton", "Flail": "Fléau d'armes", "Whip": "Fouet", "Unarmed Strike": "Attaque à mains nues", "Slam": "Coup", "Claw": "Griffe", "Claws": "Griffes", "Bite": "Morsure", "Tail": "Queue", "Gore": "Coup de corne", "Hooves": "Sabots", "Tentacle": "Tentacule", "Tentacles": "Tentacules", "Fist": "Poing", "Rend": "Déchirure", "Ram": "Coup de bélier", "Rock": "Rocher"},
  attaqueFr(nom) {
    if (!nom || /[àâçéèêëîïôûù]/i.test(nom)) return nom;
    if (!this.indexAtt) { this.indexAtt = new Map(); for (const [en, fr] of [...Object.entries(this.TRAITS_FR), ...Object.entries(this.ATTAQUES_FR)]) this.indexAtt.set(this.cle(en), fr); }
    const m = String(nom).match(/^(.*?)\s*((?:\([^)]*\)\s*)*)$/), base = m[1].trim(), suffixe = m[2] || "";
    const fr = this.indexAtt.get(this.cle(base));
    if (!fr) return nom;
    const suf = suffixe.replace(/\(Recharge ([^)]*)\)/gi, "(recharge $1)").replace(/\((\d+)\/Day\)/gi, "($1/jour)").replace(/\(Costs (\d+) Actions?\)/gi, "(coûte $1 actions)")
      .replace(/\(([^)]*?) Forms? Only\)/gi, (_, f) => `(forme ${f.replace(/Hybrid/i, "hybride").replace(/Humanoid/i, "humanoïde").replace(/Human/i, "humaine").replace(/Bat/i, "chauve-souris").replace(/Rat/i, "rat").replace(/Jackal/i, "chacal").replace(/Vampire/i, "vampire").replace(/ or /gi, " ou ")} seulement)`);
    return (fr + (suf ? " " + suf.trim() : "")).trim();
  },
  // Sorts des profils anglais : nom français pour l'affichage (et pour reconnaître le sort dit en français)
  SORTS_FR: {"Thaumaturgy": "Thaumaturgie", "Hold Person": "Immobilisation de personne", "Hold Monster": "Immobilisation de monstre", "Tongues": "Don des langues", "Command": "Injonction", "Create or Destroy Water": "Création ou destruction d'eau", "Control Water": "Contrôle de l'eau", "Darkness": "Ténèbres", "Water Breathing": "Respiration aquatique", "Water Walk": "Marche sur l'onde", "Evard's Black Tentacles": "Tentacules noirs d'Evard", "Black Tentacles": "Tentacules noirs", "Bless": "Bénédiction", "Healing Word": "Mot de guérison", "Mass Healing Word": "Mot de guérison de groupe", "Shield of Faith": "Bouclier de la foi", "Fireball": "Boule de feu", "Lightning Bolt": "Éclair", "Magic Missile": "Projectile magique", "Mage Hand": "Main du mage", "Light": "Lumière", "Detect Magic": "Détection de la magie", "Shield": "Bouclier", "Misty Step": "Foulée brumeuse", "Counterspell": "Contresort", "Fly": "Vol", "Invisibility": "Invisibilité", "Greater Invisibility": "Invisibilité suprême", "Cone of Cold": "Cône de froid", "Ice Storm": "Tempête de grêle", "Suggestion": "Suggestion", "Sleep": "Sommeil", "Charm Person": "Charme-personne", "Cure Wounds": "Soins", "Guiding Bolt": "Éclair traçant", "Sacred Flame": "Flamme sacrée", "Spiritual Weapon": "Arme spirituelle", "Spirit Guardians": "Gardiens spirituels", "Dispel Magic": "Dissipation de la magie", "Fog Cloud": "Nappe de brouillard", "Thunderwave": "Vague tonnante", "Entangle": "Enchevêtrement", "Animate Dead": "Animation des morts", "Blindness/Deafness": "Cécité/surdité", "Ray of Frost": "Rayon de givre", "Fire Bolt": "Trait de feu", "Minor Illusion": "Illusion mineure", "Prestidigitation": "Prestidigitation", "Mending": "Réparation", "Dancing Lights": "Lumières dansantes", "Druidcraft": "Druidisme", "Shillelagh": "Gourdin magique", "Thorn Whip": "Fouet épineux", "Plant Growth": "Croissance végétale", "Speak with Animals": "Communication avec les animaux", "Disguise Self": "Déguisement", "Dimension Door": "Porte dimensionnelle", "Banishment": "Bannissement", "Polymorph": "Métamorphose", "Scrying": "Scrutation", "Ray of Sickness": "Rayon empoisonné", "Hex": "Maléfice", "Eldritch Blast": "Décharge occulte", "Inflict Wounds": "Blessure", "Silence": "Silence", "Web": "Toile d'araignée", "Mirror Image": "Image miroir", "Gust of Wind": "Bourrasque", "Lesser Restoration": "Restauration partielle", "Greater Restoration": "Restauration supérieure", "Detect Thoughts": "Détection des pensées", "Major Image": "Image majeure", "Hypnotic Pattern": "Motif hypnotique", "Fear": "Terreur", "Confusion": "Confusion", "Dominate Person": "Domination de personne", "Dominate Monster": "Domination de monstre", "Mage Armor": "Armure du mage", "Burning Hands": "Mains brûlantes", "Witch Bolt": "Trait ensorcelé", "Chill Touch": "Contact glacial", "Poison Spray": "Bouffée de poison", "Vicious Mockery": "Moquerie cruelle", "Toll the Dead": "Glas", "Word of Radiance": "Mot de radiance", "Guidance": "Assistance", "Resistance": "Résistance", "Spare the Dying": "Stabilisation", "Detect Evil and Good": "Détection du mal et du bien", "Protection from Evil and Good": "Protection contre le mal et le bien", "Sanctuary": "Sanctuaire", "Faerie Fire": "Lueurs féeriques", "Pass without Trace": "Passage sans trace", "Moonbeam": "Rayon de lune", "Call Lightning": "Appel de la foudre", "Conjure Animals": "Invocation d'animaux", "Wall of Fire": "Mur de feu", "Wall of Force": "Mur de force", "Insect Plague": "Fléau d'insectes", "Plane Shift": "Changement de plan", "Teleport": "Téléportation", "Etherealness": "Forme éthérée", "Gaseous Form": "Forme gazeuse", "Speak with Dead": "Communication avec les morts", "Bestow Curse": "Malédiction", "Vampiric Touch": "Caresse du vampire", "Slow": "Lenteur", "Haste": "Hâte", "Stoneskin": "Peau de pierre", "Blight": "Flétrissement", "Contagion": "Contagion", "Geas": "Quête", "Modify Memory": "Modification de mémoire", "Locate Object": "Localisation d'objet", "Locate Creature": "Localisation de créature", "Comprehend Languages": "Compréhension des langues", "Identify": "Identification", "Alter Self": "Modification d'apparence", "Enlarge/Reduce": "Agrandissement/rapetissement", "Heat Metal": "Chauffer le métal", "Shatter": "Fracassement", "Scorching Ray": "Rayon ardent", "Find Familiar": "Appel de familier", "Feather Fall": "Feuille morte", "Expeditious Retreat": "Repli expéditif", "Jump": "Saut", "Longstrider": "Grande foulée", "Create Food and Water": "Création de nourriture et d'eau", "Wind Wall": "Mur de vent", "Whirlwind": "Tourbillon", "Control Weather": "Contrôle du climat", "Storm of Vengeance": "Tempête vengeresse"},
  sortFr(nom) {
    if (!this.indexSorts) { this.indexSorts = new Map(); for (const [en, fr] of Object.entries(this.SORTS_FR)) this.indexSorts.set(this.cle(en), fr); }
    return this.indexSorts.get(this.cle(nom)) || nom;
  },
  nomFrancais(nom) {
    if (!nom) return null;
    const k = this.cle(nom);
    if (!this.indexFr) { this.indexFr = new Map(); for (const [en, fr] of Object.entries(this.NOMS_FR)) this.indexFr.set(this.cle(en), fr); }
    const fr = this.indexFr.get(k);
    return fr && this.cle(fr) !== k ? fr : null;
  },
  cle(nom) { return (nom || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").replace(/\s+/g, " ").trim(); },
  trouver(nom) {
    let n = this.cle(nom).replace(/(?:\s*#?\d+|\s+[ivx]+)$/, "").trim();
    if (!n) return null;
    // Noms d'anciennes éditions → nom du profil actuel
    n = { "lizard queen": "lizardfolk sovereign", "lizard king": "lizardfolk sovereign", "reine lezard": "lizardfolk sovereign", "roi lezard": "lizardfolk sovereign", "lizardfolk shaman": "lizardfolk geomancer", "chaman saurial": "lizardfolk geomancer", "bullywug": "bullywug warrior", "jade statue": "vampiric jade statue", "statue de jade": "vampiric jade statue", "iron cobra": "clockwork iron cobra", "crystal minotaur": "minotaur living crystal statue", "living crystal statue": "minotaur living crystal statue", "chef de guerre orc": "orc war chief", "chef de guerre orque": "orc war chief", "sahuagin priestess": "sahuagin priest", "sahuagin warrior": this.index.has("sahuagin warrior") ? "sahuagin warrior" : "sahuagin" }[n] || n;
    const direct = this.index.get(n) || this.index.get(n.replace(/s$/, ""));
    if (direct) return direct.modele;
    // « Kobold Warriors », « the nothic »
    const sansArticle = n.replace(/^(the|le|la|les|un|une) /, "");
    return (this.index.get(sansArticle) || this.index.get(sansArticle.replace(/s$/, "")))?.modele || null;
  },
  ajouter(modele, priorite) {
    if (!modele?.nom || !(modele.pv > 0)) return false;
    const k = this.cle(modele.nom), deja = this.index.get(k);
    if (deja && deja.priorite > priorite) return false;
    this.index.set(k, { modele, priorite });
    return true;
  },
  vider() { this.index.clear(); this.compte = { livres: 0, importes: 0 }; },
  // Noms des profils cités dans un texte (récit, passage du livre) : pour les proposer au MJ
  citesDans(texte, max = 12) {
    const t = " " + this.cle(texte).replace(/[^a-z0-9' -]+/g, " ") + " ";
    const res = [];
    for (const [k, v] of this.index) {
      if (k.length < 4 || !t.includes(" " + k + " ") && !t.includes(" " + k + "s ")) continue;
      res.push(v.modele);
      if (res.length >= max) break;
    }
    return res;
  },

  // ---------- Conversion d'un profil anglais (CSV ou livre) vers le format du jeu ----------
  DEGATS: { acid: "acide", bludgeoning: "contondants", cold: "froid", fire: "feu", force: "force", lightning: "foudre", necrotic: "nécrotiques",
            piercing: "perforants", poison: "poison", psychic: "psychiques", radiant: "radiants", slashing: "tranchants", thunder: "tonnerre" },
  ETATS: { prone: "À terre", poisoned: "Empoisonné", paralyzed: "Paralysé", frightened: "Effrayé", charmed: "Charmé", blinded: "Aveuglé", stunned: "Étourdi",
           restrained: "Entravé", petrified: "Pétrifié", deafened: "Assourdi", grappled: "Agrippé", incapacitated: "Neutralisé", unconscious: "Inconscient",
           invisible: "Invisible", exhaustion: "Épuisement" },
  TYPES: { aberration: "aberration", beast: "bête", celestial: "céleste", construct: "artificiel", dragon: "dragon", elemental: "élémentaire", fey: "fée",
           fiend: "fiélon", giant: "géant", humanoid: "humanoïde", monstrosity: "créature monstrueuse", ooze: "vase", plant: "plante", undead: "mort-vivant", swarm: "nuée" },
  TAILLES: { tiny: "TP", small: "P", medium: "M", large: "G", huge: "TG", gargantuan: "Gig" },
  metres(pieds) { const m = Math.round(pieds * 0.3 * 100) / 100; return `${String(m).replace(".", ",")} m`; },
  // « reach 5 ft. » → « allonge 1,5 m », « range 80/320 ft. » → « portée 24/96 m », « 30 feet » → « 9 m »
  convertirDistances(t) {
    return (t || "")
      .replace(/reach (\d+) ?ft\.?/gi, (_, a) => `allonge ${this.metres(+a)}`)
      .replace(/range (\d+)\/(\d+) ?ft\.?/gi, (_, a, b) => `portée ${this.metres(+a).replace(" m", "")}/${this.metres(+b)}`)
      .replace(/range (\d+) ?ft\.?/gi, (_, a) => `portée ${this.metres(+a).replace(" m", "")}/${this.metres(+a)}`)
      .replace(/(\d+(?:\.\d+)?)[- ]?(?:ft\.?|feet|foot)(?![a-z])/gi, (_, a) => this.metres(+a));
  },
  traduireDegats(t) { return (t || "").replace(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/gi, m => this.DEGATS[m.toLowerCase()]).replace(/from nonmagical attacks/gi, "des attaques non magiques").replace(/\bthat aren't silvered\b/gi, "non argentées"); },
  traduireEtats(t) { return (t || "").replace(/\b(prone|poisoned|paralyzed|frightened|charmed|blinded|stunned|restrained|petrified|deafened|grappled|incapacitated|unconscious|invisible|exhaustion)\b/gi, m => this.ETATS[m.toLowerCase()]); },
  // Tournures fixes des profils anglais → mêmes formules que les monstres du SRD français.
  // Appliqué seulement au profil envoyé au MJ (Combat.profil), pas au chargement : le bestiaire reste rapide à charger.
  traduireTexte(t) {
    const D = this.DEGATS;
    return String(t || "")
      .replace(/Melee or Ranged Weapon Attack:/gi, "Attaque d’arme au corps à corps ou à distance :")
      .replace(/Melee Weapon Attack:/gi, "Attaque d’arme au corps à corps :").replace(/Ranged Weapon Attack:/gi, "Attaque d’arme à distance :")
      .replace(/Melee or Ranged Spell Attack:/gi, "Attaque de sort au corps à corps ou à distance :")
      .replace(/Melee Spell Attack:/gi, "Attaque de sort au corps à corps :").replace(/Ranged Spell Attack:/gi, "Attaque de sort à distance :")
      .replace(/Melee or Ranged Attack Roll:/gi, "Jet d’attaque au corps à corps ou à distance :")
      .replace(/Melee Attack Roll:/gi, "Jet d’attaque au corps à corps :").replace(/Ranged Attack Roll:/gi, "Jet d’attaque à distance :")
      .replace(/([+-]\s*\d+) to hit/gi, "$1 pour toucher")
      .replace(/\bone target\b/gi, "une cible").replace(/\bone creature\b/gi, "une créature")
      .replace(/(allonge [\d,]+ m) or (portée)/g, "$1 ou $2")
      .replace(/\bHit:/g, "Touché :").replace(/\bMiss:/g, "Raté :").replace(/\bFailure or Success:/g, "Échec ou réussite :")
      .replace(/\bFailure:/g, "Échec :").replace(/\bSuccess:/g, "Réussite :").replace(/\bTrigger:/g, "Déclencheur :").replace(/\bResponse:/g, "Réponse :")
      .replace(/(\d+\s*\([^)]*\)|\b\d+) (acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder) damage/gi,
        (_, n, ty) => `${n} dégâts ${["acid", "cold", "fire", "force", "lightning", "poison", "thunder"].includes(ty.toLowerCase()) ? "de " : ""}${D[ty.toLowerCase()]}`.replace("de acide", "d’acide"))
      .replace(/\bif used with two hands to make a melee attack\b/gi, "s’il est manié à deux mains au corps à corps")
      .replace(/\bHalf damage\b/g, "Moitié des dégâts").replace(/\bhalf as much damage\b/gi, "moitié moins de dégâts")
      .replace(/\b(?:is )?knocked prone\b/gi, "est jeté à terre")
      .replace(/\b(?:has the )?Grappled condition \(escape DC (\d+)\)/gi, "est agrippé (évasion DD $1)")
      .replace(/\bgrappled \(escape DC (\d+)\)/gi, "agrippé (évasion DD $1)")
      .replace(/\bescape DC (\d+)/gi, "évasion DD $1")
      .replace(/\bDC (\d+)\b/g, "DD $1")
      .replace(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw\b/gi, (_, c) => `jet de sauvegarde de ${{ strength: "Force", dexterity: "Dextérité", constitution: "Constitution", intelligence: "Intelligence", wisdom: "Sagesse", charisma: "Charisme" }[c.toLowerCase()]}`)
      .replace(/(^|\. )As a bonus action\b/g, "$1Par une action bonus").replace(/\bas a bonus action\b/gi, "par une action bonus")
      .replace(/, or (\d+ \()/g, ", ou $1")
      .replace(/\b(\d+)\/Day\b/gi, "$1/jour").replace(/\(Recharge (\d[–-]?\d?)\)/gi, "(recharge $1)").replace(/\(Recharges after a (Short|Long) (?:or Long )?Rest\)/gi, (_, r) => `(se recharge après un repos ${r.toLowerCase() === "short" ? "court" : "long"})`);
  },
  // Paragraphes « Nom. Texte » → [{ nom, texte }] ; les paragraphes sans nom complètent le précédent
  elements(texte) {
    const res = [];
    for (const p of (texte || "").split(/\n\s*\n|\n(?=\*\*\*)/).map(x => x.replace(/\*\*\*|\*\*/g, "").replace(/\s+/g, " ").trim()).filter(Boolean)) {
      const m = /^([A-Z][^.:]{0,70}?(?:\([^)]{0,40}\))?)\.\s+(.*)$/.exec(p);
      if (m && !/^(At will|\d+\/day|Cantrips|\d+(st|nd|rd|th) level)/i.test(m[1])) res.push({ nom: m[1].trim(), texte: m[2] });
      else if (res.length) res[res.length - 1].texte += " " + p;
      else res.push({ nom: "", texte: p });
    }
    return res.map(x => ({ nom: x.nom.replace(/^Legendary Resistance/i, "Résistance légendaire"), texte: this.resumeSauvegarde(this.convertirDistances(x.texte)) }));
  },
  // Effet à sauvegarde : ajoute en tête un résumé en français, que le moteur de combat sait lire
  // 2024 : « Constitution Saving Throw: DC 13 … Failure: 17 (5d6) Necrotic damage. Success: Half damage. »
  // 2014 : « must succeed on a DC 13 Constitution saving throw or take 17 (5d6) necrotic damage …, or half as much damage on a successful one »
  resumeSauvegarde(t) {
    const CAR = { strength: "Force", dexterity: "Dextérité", constitution: "Constitution", intelligence: "Intelligence", wisdom: "Sagesse", charisma: "Charisme" };
    const s = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:?\*?\s*DC (\d+)/i.exec(t) || (x => x && Object.assign([x[0], x[2], x[1]], { index: x.index }))(/DC (\d+) (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(t));
    if (!s) return t;
    const apres = t.slice(s.index, s.index + 700);
    const echec = (apres.match(/Failure:\*?\s*([^]*?)(?:\*?Success:|\*?Failure or Success:|$)/i) || [])[1] || apres;
    const deg = /(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\)\s*([A-Za-z]+) damage/i.exec(echec);
    const etats = { prone: "jeté à terre", poisoned: "empoisonné", paralyzed: "paralysé", frightened: "effrayé", charmed: "charmé", blinded: "aveuglé", stunned: "étourdi",
                    restrained: "entravé", petrified: "pétrifié", deafened: "assourdi" };
    const et = /(?:knocked )?\b(prone|poisoned|paralyzed|frightened|charmed|blinded|stunned|restrained|petrified|deafened)\b/i.exec(echec.slice(0, 300));
    const moitie = /half (?:as much )?damage/i.test(apres);
    let r = `[jet de sauvegarde de ${CAR[s[1].toLowerCase()]} DD ${s[2]}`;
    if (deg) r += ` : ${deg[1]} (${deg[2]}) dégâts ${this.DEGATS[deg[3].toLowerCase()] || deg[3]}${moitie ? ", moitié en cas de réussite" : ""}`;
    if (et) r += ` ; sous peine d'être ${etats[et[1].toLowerCase()]}`;
    return `${r}] ${t}`;
  },
  attaqueDe(texte) {
    const m = /(Melee or Ranged|Melee|Ranged)\s+(?:Weapon |Spell )?Attack(?: Roll)?:?\*?\s*\+?\s*(\d+)/i.exec(texte);
    if (!m) return null;
    const type = /or ranged/i.test(m[1]) ? "au corps à corps ou à distance" : /ranged/i.test(m[1]) ? "à distance" : "au corps à corps";
    const apres = texte.slice(texte.search(/Hit:/i) >= 0 ? texte.search(/Hit:/i) : m.index);
    // « 15 (1d12 + 4 plus 1d8) slashing damage » (anciens profils) : le dé en plus devient des dégâts du même type
    const re = /(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)(?:\s*plus\s*(\d+)d(\d+))?\)\s*([A-Za-z]+) damage/gi, degats = [];
    let x, fin = 0;
    while ((x = re.exec(apres))) {
      const entre = apres.slice(fin, x.index);
      // dégâts en plus (« plus 4 (1d8) necrotic ») oui ; alternative (« or 6 (1d10 + 3) if used with two hands ») non
      if (degats.length && (!/\b(plus|and)\b/i.test(entre) || /\bor\b/i.test(entre))) { fin = re.lastIndex; continue; }
      const type = this.DEGATS[x[5].toLowerCase()] || x[5].toLowerCase(), plus = x[3] ? Math.floor(+x[3] * (+x[4] + 1) / 2) : 0;
      degats.push({ moyenne: +x[1] - plus, des: x[2].replace(/\s/g, "").replace(/[−–]/g, "-"), type });
      if (plus) degats.push({ moyenne: plus, des: `${x[3]}d${x[4]}`, type });
      fin = re.lastIndex;
    }
    // Dégâts fixes : « Hit: 1 Piercing damage »
    const fixe = !degats.length && /Hit:\*?\s*(\d+) ([A-Za-z]+) damage/i.exec(apres);
    if (fixe) degats.push({ moyenne: +fixe[1], des: fixe[1], type: this.DEGATS[fixe[2].toLowerCase()] || fixe[2].toLowerCase() });
    return { type, bonus: +m[2], degats };
  },
  convertir(r, source) {
    const n = v => parseInt(String(v ?? "").replace(/[^\d-]/g, ""), 10);
    const caracs = { FOR: n(r.Strength) || 10, DEX: n(r.Dexterity) || 10, CON: n(r.Constitution) || 10, INT: n(r.Intelligence) || 10, SAG: n(r.Wisdom) || 10, CHA: n(r.Charisma) || 10 };
    const pv = n((String(r.HP || "").match(/\d+/) || [])[0]);
    const pvDes = (String(r.HP || "").match(/\(([^)]+)\)/) || [])[1]?.replace(/\s/g, "") || "";
    const ca = n((String(r.AC || "").match(/\d+/) || [])[0]);
    const caDetail = (String(r.AC || "").match(/\(([^)]+)\)/) || [])[1] || "";
    const crTxt = String(r.CR || "").trim(), fp = (crTxt.match(/^[\d/]+/) || ["0"])[0];
    const px = n((crTxt.match(/XP\s*([\d ,.  ]+)/i) || [])[1] || "0") || 0;
    const types = String(r.Type || "").replace(/\b([A-Za-z]+)\b/, m => this.TYPES[m.toLowerCase()] || m);
    const actions = this.elements(r.Actions), bonus = this.elements(r["Bonus Actions"]).map(x => ({ ...x, nom: `${x.nom} (action bonus)` }));
    // Attaques multiples : le jeu compte les attaques d'après « effectue N attaques »
    for (const a of actions) {
      if (!/^multiattack/i.test(a.nom)) continue;
      const mots = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
      const val = w => mots[String(w).toLowerCase()] || +w || 0;
      // « makes two attacks » : le nombre est donné ; « makes one Bite attack and one Tail attack » : on additionne
      const direct = a.texte.match(/makes (one|two|three|four|five|six|seven|eight|\d+) attacks?\b/i);
      const parties = [...a.texte.matchAll(/\b(one|two|three|four|five|six|seven|eight|\d+)\s+(?:[A-Za-z'’-]+\s+){0,3}attacks?\b/gi)].map(m => val(m[1]));
      const total = direct ? val(direct[1]) : parties.reduce((x, y) => x + y, 0);
      a.nom = "Attaques multiples";
      a.texte = `Effectue ${total || 2} attaques. ${a.texte}`;
    }
    const avecAttaque = l => l.map(x => { const at = this.attaqueDe(x.texte); return at ? { ...x, attaque: at } : x; });
    // Actions légendaires : « Peut entreprendre N actions légendaires » et « (coûte 2 actions) »
    let legendaires = this.elements(r["Legendary Actions"]);
    if (legendaires.length) {
      const brut = String(r["Legendary Actions"]);
      const nb = (brut.match(/can take (\d+) legendary actions/i) || brut.match(/Legendary Action Uses:?\s*(\d+)/i) || [])[1] || 3;
      legendaires = legendaires.map(x => ({ ...x, nom: x.nom.replace(/\(Costs (\d+) Actions?\)/i, "(coûte $1 actions)") }));
      if (legendaires[0].nom === "" || /legendary action/i.test(legendaires[0].texte)) legendaires[0] = { nom: "", texte: `Peut entreprendre ${nb} actions légendaires. ${legendaires[0].texte}` };
      else legendaires.unshift({ nom: "", texte: `Peut entreprendre ${nb} actions légendaires.` });
    }
    const m = {
      nom: String(r.Name || "").trim(),
      type: `${types} de taille ${this.TAILLES[String(r.Size || "").toLowerCase().split(/[ ,]/)[0]] || r.Size || "M"}, ${r.Alignment || ""}`.replace(/, $/, ""),
      caracs, ca, caDetail, pv, pvDes, fp, px,
      vitesse: this.convertirDistances(String(r.Speed || "30 ft.")).replace(/\bfly\b/gi, "vol").replace(/\bswim\b/gi, "nage").replace(/\bclimb\b/gi, "escalade").replace(/\bburrow\b/gi, "creusement").replace(/\(hover\)/gi, "(vol stationnaire)"),
      sens: this.convertirDistances(String(r.Senses || "")).replace(/darkvision/gi, "vision dans le noir").replace(/blindsight/gi, "vision aveugle").replace(/truesight/gi, "vision véritable").replace(/tremorsense/gi, "perception des vibrations").replace(/passive Perception/gi, "Perception passive"),
      langues: r.Languages || "—",
      source,
    };
    const opt = (cle, v) => { if (v && String(v).trim()) m[cle] = String(v).trim(); };
    opt("sauvegardes", String(r["Saving Throws"] || "").replace(/\bStr\b/g, "For").replace(/\bWis\b/g, "Sag"));
    opt("competences", r.Skills);
    opt("vulnerabilites", this.traduireDegats(r["Damage Vulnerabilities"]));
    opt("resistances", this.traduireDegats(r["Damage Resistances"]));
    opt("immunites", this.traduireDegats(r["Damage Immunities"]));
    opt("immunitesEtats", this.traduireEtats(r["Condition Immunities"]));
    const traits = this.elements(r.Traits);
    if (traits.length) m.traits = traits;
    const toutes = avecAttaque([...actions, ...bonus]);
    if (toutes.length) m.actions = toutes;
    const reactions = avecAttaque(this.elements(r.Reactions));
    if (reactions.length) m.reactions = reactions;
    if (legendaires.length) m.legendaires = avecAttaque(legendaires);
    return m;
  },

  // ---------- Fiches des livres d'aventure (Markdown) ----------
  // >## Nom / >*Medium Undead, Neutral Evil* / >- **Armor Class** 14 / tableau des caractéristiques / >### Actions / >***Nom.*** texte
  depuisMarkdown(md, titre) {
    const lignes = md.split(/\r?\n/), res = [];
    for (let i = 0; i < lignes.length; i++) {
      const debut = /^>\s*##\s+(.+?)\s*$/.exec(lignes[i]);
      if (!debut) continue;
      const bloc = [];
      for (let j = i + 1; j < lignes.length && /^>/.test(lignes[j]) && !/^>\s*##\s/.test(lignes[j]); j++) bloc.push(lignes[j].replace(/^>\s?/, ""));
      const texte = bloc.join("\n");
      if (!/\*\*Armor Class\*\*/.test(texte)) continue;
      const champ = nom => (texte.match(new RegExp(`\\*\\*${nom}\\*\\*\\s*(.+)`, "i")) || [])[1]?.trim() || "";
      const r = { Name: debut[1].replace(/\*/g, "") };
      const ligneType = (bloc.find(l => /^\*[^*].*\*\s*$/.test(l.trim())) || "").replace(/\*/g, "").trim();
      const tm = /^(Tiny|Small|Medium|Large|Huge|Gargantuan)(?: or \w+)?\s+(.+?),\s*(.+)$/i.exec(ligneType);
      if (tm) { r.Size = tm[1]; r.Type = tm[2]; r.Alignment = tm[3]; }
      r.AC = champ("Armor Class"); r.HP = champ("Hit Points"); r.Speed = champ("Speed");
      const table = bloc.filter(l => /^\|\s*\d+/.test(l.trim()));
      if (table.length) {
        const v = table[0].split("|").map(x => x.trim()).filter(Boolean).map(x => parseInt(x, 10));
        [r.Strength, r.Dexterity, r.Constitution, r.Intelligence, r.Wisdom, r.Charisma] = v;
      }
      r["Saving Throws"] = champ("Saving Throws"); r.Skills = champ("Skills"); r.Senses = champ("Senses"); r.Languages = champ("Languages");
      r["Damage Vulnerabilities"] = champ("Damage Vulnerabilities") || champ("Vulnerabilities");
      r["Damage Resistances"] = champ("Damage Resistances") || champ("Resistances");
      const imm = champ("Damage Immunities"), immMix = champ("Immunities");
      r["Damage Immunities"] = imm || (immMix.includes(";") ? immMix.split(";")[0] : (/poison|fire|cold|necrotic|psychic|acid|lightning|thunder|radiant|force|bludgeoning|piercing|slashing/i.test(immMix) ? immMix : ""));
      r["Condition Immunities"] = champ("Condition Immunities") || (immMix.includes(";") ? immMix.split(";")[1] : "");
      r.CR = champ("Challenge");
      // Sections : traits (avant « ### Actions »), puis actions, actions bonus, réactions, actions légendaires
      const corps = texte.split(/\n(?=### )/);
      const sous = { "": "Traits", actions: "Actions", "bonus actions": "Bonus Actions", reactions: "Reactions", "legendary actions": "Legendary Actions", "mythic actions": "Mythic Actions" };
      for (const partie of corps) {
        const h = /^### (.+)/.exec(partie), cle = h ? h[1].trim().toLowerCase() : "";
        const dest = sous[cle];
        if (!dest) continue;
        let contenu = h ? partie.slice(h[0].length) : partie;
        if (!h) { const k = contenu.lastIndexOf("___"); contenu = k >= 0 ? contenu.slice(k + 3) : ""; }   // traits : après la dernière ligne « ___ »
        r[dest] = contenu.replace(/^\s*-\s.*$/gm, "").replace(/^\|.*$/gm, "").trim();
      }
      res.push(r);
    }
    let n = 0;
    for (const r of res) if (this.ajouter(this.convertir(r, titre), 3)) n++;
    this.compte.livres += n;
    return n;
  },

  // ---------- Bestiaires importés (CSV avec les colonnes Name, Source, AC, HP, Strength…, Traits, Actions…) ----------
  SOURCES_AVENTURES: ["IDRotF", "PaBTSO", "CRCotN", "QftIS", "VEoR", "WBtW", "DSotDQ", "GoS", "DoSI", "SjA", "KftGV", "HotB", "DIP", "LoX", "LMoP", "VNotEE", "SatO"],
  prioriteSource(s) { return this.SOURCES_AVENTURES.includes(s) ? 2.5 : s === "MM'25" ? 2 : s === "MPMM" ? 1.5 : /'24|'25/.test(s) ? 1.4 : 1; },
  depuisLignes(lignes, titre) {
    let n = 0;
    for (const r of lignes) if (r && r.Name && this.ajouter(this.convertir(r, r.Source ? `${r.Source}${r.Page ? " p. " + r.Page : ""}` : titre), this.prioriteSource(r.Source))) n++;
    this.compte.importes += n;
    return n;
  },
  // CSV simple (guillemets, retours à la ligne dans les champs) → [{ colonne: valeur }]
  parserCSV(texte) {
    const lignes = [];
    let champ = "", ligne = [], guillemets = false;
    texte = texte.replace(/^﻿/, "");
    for (let i = 0; i < texte.length; i++) {
      const c = texte[i];
      if (guillemets) {
        if (c === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else guillemets = false; }
        else champ += c;
      } else if (c === '"') guillemets = true;
      else if (c === ",") { ligne.push(champ); champ = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && texte[i + 1] === "\n") i++; ligne.push(champ); champ = ""; if (ligne.some(x => x !== "")) lignes.push(ligne); ligne = []; }
      else champ += c;
    }
    if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
    const [entete, ...donnees] = lignes;
    return donnees.map(l => Object.fromEntries(entete.map((h, k) => [h.trim(), l[k] ?? ""])));
  },
};
