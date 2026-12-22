/** The creatures in Spanish, deep_one to shoggoth: their names, sources, field notes, epithets and epitaphs. */

import type { StoryTable } from '..';

export const ES_CREATURES: StoryTable = {
  deep_one: {
    "Deep One": "Profundo",
    "The Shadow over Innsmouth": "La sombra sobre Innsmouth",
    "They come up from Devil Reef in packs and keep to the dark side of every street. The old men of Innsmouth say they will not cross a fire; fire is no more than a nuisance to them.": "Suben del Arrecife del Diablo en manadas y se mantienen en el lado oscuro de cada calle. Los viejos de Innsmouth dicen que no cruzan el fuego; el fuego no es para ellos más que una molestia.",
  },
  innsmouth_hybrid: {
    "Innsmouth Hybrid": "Híbrido de Innsmouth",
    "The Shadow over Innsmouth": "La sombra sobre Innsmouth",
    "A man to the waist and something else about the eyes: the Innsmouth look, the wide unblinking stare, the skin gone rough. Quicker than they seem, and they know the lanes better than you do.": "Un hombre hasta la cintura y otra cosa en los ojos: la pinta de Innsmouth, la mirada ancha que no parpadea, la piel vuelta áspera. Más rápidos de lo que parecen, y conocen los callejones mejor que tú.",
  },
  dagon_priest: {
    "Esoteric Order of Dagon Priest": "Sacerdote de la Orden Esotérica de Dagón",
    "The Shadow over Innsmouth": "La sombra sobre Innsmouth",
    "The Order's priests wear the tiara from the church on New Church Green and chant from behind a screen of others. Kill the singer and the song goes on.": "Los sacerdotes de la Orden llevan la tiara de la iglesia de New Church Green y salmodian tras una pantalla de otros fieles. Mata al cantor y el canto sigue.",
  },
  cthulhu_cultist: {
    "A worshipper from the ring that leaps about the swamp-fire: naked, caked grey with the morass's mud and blackened by the fire's soot, bare-fisted, with a chant he cannot pronounce. Brave in a crowd; the crowd is not usually far.": "Un adorador del corro que salta en torno al fuego del pantano: desnudo, cubierto del barro gris de la ciénaga y ennegrecido por el hollín del fuego, con los puños desnudos y un cántico que no sabe pronunciar. Valiente en la multitud; la multitud no suele andar lejos.",
    ...(__DEMO__
      ? { "Cultist": "Sectario", "A Tale of the Deep": "Un relato de las profundidades" }
      : {
          "Cthulhu Cultist": "Sectario de Cthulhu",
          "The Call of Cthulhu": "La llamada de Cthulhu",
        }),
  },
  ghoul: {
    "Ghoul": "Necrófago",
    ...(__DEMO__
      ? { "An Arkham Tale": "Un relato de Arkham", "Their own kind: rubbery, doglike, crouching, fond of graveyards and good paintings. They are not mindless. They simply do not share your opinion of the dead.": "Una ralea aparte: gomosos, perrunos, agazapados, aficionados a los cementerios y a la buena pintura. No carecen de mente. Simplemente no comparten tu opinión sobre los muertos." }
      : {
          "Pickman's Model": "El modelo de Pickman",
          "Pickman's friends: rubbery, doglike, crouching, fond of graveyards and good paintings. They are not mindless. They simply do not share your opinion of the dead.": "Los amigos de Pickman: gomosos, perrunos, agazapados, aficionados a los cementerios y a la buena pintura. No carecen de mente. Simplemente no comparten tu opinión sobre los muertos.",
        }),
  },
  ghast: {
    "Ghast": "Ghast",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "A ghast leaps on its hind legs like a kangaroo and dies in the light. It coughs as it comes. They eat one another.": "Un ghast salta sobre las patas traseras como un canguro y muere a la luz. Tose cuando se acerca. Se devoran unos a otros.",
  },
  zoog: {
    "Zoog": "Zoog",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "Small, brown and everywhere in the Enchanted Wood. Gentle if their mushrooms are left alone; quick, and many, if they are not.": "Pequeños, pardos y por todas partes en el Bosque Encantado. Mansos si se dejan en paz sus setas; rápidos, y muchos, si no.",
  },
  night_gaunt: {
    "Night-gaunt": "Descarnado nocturno",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "Faceless, horned, silent, with a barbed tail. They carry sleepers off through the dark, tickle them, and set them down in strange places. They do not speak. They never have.": "Sin rostro, con cuernos, silenciosos, con una cola de púas. Se llevan a los durmientes a través de la oscuridad, les hacen cosquillas y los dejan en lugares extraños. No hablan. Nunca lo han hecho.",
  },
  moon_beast: {
    "Moon-beast": "Bestia lunar",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "A greyish-white toad without eyes, a mass of pink feelers on its snout. It swells and shrinks at will, and it never makes a sound. Its slaves come from Leng.": "Un sapo blanco grisáceo sin ojos, con una masa de palpos rosados en el hocico. Se hincha y se encoge a voluntad, y nunca emite un sonido. Sus esclavos vienen de Leng.",
  },
  man_of_leng: {
    "Man of Leng": "Hombre de Leng",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "The Men of Leng trade in rubies and slaves, their turbans humped over two horns and their short shoes over hooves. Their mouths are too wide.": "Los hombres de Leng comercian con rubíes y esclavos, sus turbantes abultados sobre dos cuernos y sus zapatos cortos sobre pezuñas. Sus bocas son demasiado anchas.",
  },
  cat_from_saturn: {
    "Cat from Saturn": "Gato de Saturno",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "Larger than any cat of earth, out of Saturn, and leagued with the moon-beasts. It hunts with others of its kind, and the ring closes from behind.": "Más grande que cualquier gato de la Tierra, venido de Saturno y aliado con las bestias lunares. Caza con otros de su especie, y el círculo se cierra por detrás.",
  },
  wamp: {
    "Wamp": "Wamp",
    "The Dream-Quest of Unknown Kadath": "La búsqueda onírica de la desconocida Kadath",
    "Web-footed, spawned in dead cities. The ghouls of the waking world leave the graveyards of upper dreamland to the wamps. No one who describes one agrees on its shape.": "De pies palmeados, engendrados en ciudades muertas. Los necrófagos del mundo de la vigilia dejan a los wamps los cementerios de la alta tierra de los sueños. Nadie que describa uno se pone de acuerdo sobre su forma.",
  },
  gnorri: {
    "Gnorri": "Gnorri",
    "Through the Gates of the Silver Key": "A través de las puertas de la Llave de Plata",
    "The bearded and finny Gnorri build their singular labyrinths in the twilight sea under the glass cliffs of Ilek-Vad. The ones that wander ashore want something.": "Los gnorri, barbudos y con aletas, construyen sus singulares laberintos en el mar crepuscular, bajo los acantilados de cristal de Ilek-Vad. Los que vagan por la orilla quieren algo.",
  },
  serpent_man: {
    "Serpent Man of Valusia": "Hombre serpiente de Valusia",
    "The Haunter of the Dark": "El morador de las tinieblas",
    "The serpent people ruled the Earth before there were men. The ones that remain wear human faces badly, and rule from behind the eyes of the weak.": "El pueblo serpiente gobernó la Tierra antes de que hubiera hombres. Los que quedan llevan mal las caras humanas, y gobiernan desde detrás de los ojos de los débiles.",
  },
  kn_yan_dweller: {
    "K'n-yan Dweller": "Morador de K'n-yan",
    "The Mound": "El túmulo",
    "The people of blue-litten K'n-yan have no use for the surface and little for each other. They are scholars of sensation, and pain is one of the arts.": "El pueblo de K'n-yan, la de las luces azules, no tiene uso para la superficie y poco unos para otros. Son eruditos de la sensación, y el dolor es una de sus artes.",
  },
  ym_bhi: {
    "Y'm-bhi": "Y'm-bhi",
    "The Mound": "El túmulo",
    "Y'm-bhi: the dead of K'n-yan, brought back from their tombs with the fire in the flesh and none of the mind. They are made to labour and they do not tire.": "Los y'm-bhi: los muertos de K'n-yan, traídos de vuelta de sus tumbas con el fuego en la carne y nada de la mente. Se les hace trabajar, y no se cansan.",
  },
  gyaa_yothn: {
    "Gyaa-yothn": "Gyaa-yothn",
    "The Mound": "El túmulo",
    "Hulking things bred in Yoth to carry loads: blind, strong, and loyal to nobody in particular.": "Cosas corpulentas criadas en Yoth para cargar pesos: ciegas, fuertes y leales a nadie en particular.",
  },
  reanimated_corpse: {
    "Reanimated Corpse": "Cadáver reanimado",
    "Herbert West—Reanimator": "Herbert West, reanimador",
    "West's work: a dead man brought back when not quite fresh enough. White and stooped like a malformed ape, it is voiceless, savage, and sometimes hungry. Fire ends it.": "La obra de West: un muerto devuelto a la vida cuando ya no estaba lo bastante fresco. Blanco y encorvado como un simio deforme, es mudo, salvaje y a veces hambriento. El fuego acaba con él.",
  },
  martense_degenerate: {
    "Martense Degenerate": "Degenerado Martense",
    "The Lurking Fear": "El miedo que acecha",
    "The Martense line went under the mountain when the house fell and took on the habits of the place. They hunt on all fours in the dark, and thunder wakes them.": "El linaje de los Martense se metió bajo la montaña cuando cayó la casa y adoptó las costumbres del lugar. Cazan a cuatro patas en la oscuridad, y el trueno los despierta.",
  },
  exham_troglodyte: {
    "Exham Priory Troglodyte": "Troglodita del priorato de Exham",
    "The Rats in the Walls": "Las ratas de las paredes",
    "Beneath Exham Priory the cellars and the rats are one tale. These are what the rats were guarding: men gone on all fours, fattened in the pens, pale and fungous, grey-eyed, and long since unable to say what they descend from.": "Bajo el priorato de Exham, los sótanos y las ratas son un mismo cuento. Esto guardaban las ratas: hombres a cuatro patas, cebados en los corrales, pálidos y fungosos, de ojos grises, incapaces ya de decir de qué descienden.",
  },
  rat_swarm: {
    "Rat Swarm": "Enjambre de ratas",
    "The Rats in the Walls": "Las ratas de las paredes",
    "Gigantic rats, lean, filthy and ravenous, milling over one another and pouring at whatever stands. Their army devoured fowl, cats, dogs, hogs and sheep, and men besides.": "Ratas gigantescas, flacas, inmundas y voraces, que se arremolinan unas sobre otras y se abalanzan sobre todo lo que sigue en pie. Su ejército devoró aves, gatos, perros, cerdos y ovejas, y hombres además.",
  },
  winged_hybrid: {
    "Winged Hybrid": "Híbrido alado",
    "The Festival": "La fiesta",
    "At the Festival in Kingsport they come up out of the crypt on beaten wings in the shape of men, and nobody in the town will say why the old church bell is so slow.": "En la Fiesta de Kingsport suben de la cripta con alas batientes, con forma de hombres, y nadie en el pueblo quiere decir por qué la vieja campana de la iglesia suena tan despacio.",
  },
  moon_bog_wraith: {
    "Moon-Bog Wraith": "Espectro de la Ciénaga de la Luna",
    "The Moon-Bog": "La ciénaga de la luna",
    "The wraiths of the Moon-Bog: airy shapes in white, half-indeterminate, their translucent arms beckoning to the piping of unseen flutes; those who follow go down into the bog. They take the mind before the body.": "Los espectros de la Ciénaga de la Luna: formas aéreas vestidas de blanco, a medias indeterminadas, cuyos brazos translúcidos hacen señas al son de flautas invisibles; quien los sigue se hunde en la ciénaga. Se llevan la mente antes que el cuerpo.",
  },
  being_of_ib: {
    "Being of Ib": "Ser de Ib",
    "The Doom that Came to Sarnath": "La maldición que cayó sobre Sarnath",
    "Green as the lake of Ib, with bulging eyes, pouting flabby lips and curious ears, and without voice. They came down from the moon in a mist. Sarnath was built where they lived.": "Verdes como el lago de Ib, de ojos saltones, labios flácidos y abultados y orejas curiosas, y sin voz. Bajaron de la luna en una niebla. Sarnath se construyó donde ellos vivían.",
  },
  nameless_city_reptile: {
    "Nameless City Reptile": "Reptil de la Ciudad sin Nombre",
    "The Nameless City": "La ciudad sin nombre",
    "A crawling thing of the Nameless City, scaly, patient, as old as the desert. It lies in the low passages and moves only when you have gone in too far to turn.": "Una cosa reptante de la Ciudad sin Nombre, escamosa, paciente, tan vieja como el desierto. Yace en los pasadizos bajos y solo se mueve cuando has entrado demasiado para dar la vuelta.",
  },
  hybrid_mummy: {
    "Hybrid Mummy": "Momia híbrida",
    "Under the Pyramids": "Bajo las pirámides",
    "Under the pyramid, in the black chambers: a man's body and a beast's head, wrapped, rising from a niche. Not dead, not alive, and not stopped by a door.": "Bajo la pirámide, en las cámaras negras: un cuerpo de hombre y una cabeza de bestia, vendados, alzándose de un nicho. Ni muerto ni vivo, y no lo detiene ninguna puerta.",
  },
  venusian_man_lizard: {
    "Venusian Man-Lizard": "Hombre lagarto venusiano",
    "In the Walls of Eryx": "En los muros de Eryx",
    "A man-lizard of Venus: a flat head, green skin like a frog's, stumps that end in suckers. They build, they pray to crystals, and they fight with swords and poison darts. When the tentacles on its breast sway, it is laughing.": "Un hombre lagarto de Venus: la cabeza plana, la piel verde como la de una rana, muñones que acaban en ventosas. Construyen, rezan a los cristales y pelean con espadas y dardos envenenados. Cuando se mecen los tentáculos de su pecho, es que se ríe.",
  },
  beast_in_the_cave: {
    "The Beast in the Cave": "La bestia en la cueva",
    "What a guide led a boy toward in the dark of the great cave: white, blind, human in its gait. It is, in its way, still a man.": "Aquello hacia lo que un guía llevó a un muchacho en la oscuridad de la gran cueva: blanca, ciega, humana en su andar. Es, a su manera, todavía un hombre.",
  },
  child_of_yig: {
    "Child of Yig": "Hijo de Yig",
    "The Curse of Yig": "La maldición de Yig",
    "Yig's children are many, and small, and they follow the scent of anyone who has hurt a snake. They are far better than you at finding you.": "Los hijos de Yig son muchos, y pequeños, y siguen el rastro de cualquiera que haya hecho daño a una serpiente. Se les da mucho mejor encontrarte que a ti esconderte.",
  },
  albino_penguin: {
    "Blind Albino Penguin": "Pingüino albino ciego",
    "At the Mountains of Madness": "En las montañas de la locura",
    "A blind white bird that wanders the dark galleries beneath the ice, going toward the sound of its own feet. Miserable things. Their ancestors were bred.": "Un ave blanca y ciega que vaga por las galerías oscuras bajo el hielo, hacia el sonido de sus propios pasos. Criaturas miserables. A sus antepasados los criaron.",
  },
  gnoph_keh: {
    "Gnoph-keh": "Gnoph-keh",
    "Polaris": "Polaris",
    "The hairy, many-limbed horror of the northern ice. It came down with the glaciers and hunted men, and it has not left off.": "El horror peludo de muchos miembros de los hielos del norte. Bajó con los glaciares y cazó hombres, y no ha dejado de hacerlo.",
  },
  mi_go: {
    "Mi-Go": "Mi-Go",
    "The Whisperer in Darkness": "El que susurraba en la oscuridad",
    "The Fungi from Yuggoth: pinkish, crustaceous, winged, with a cluster of waving feelers where a head should be. Careful, quiet and unhurried. They take brains out and never quite finish.": "Los Hongos de Yuggoth: rosados, crustáceos, alados, con un racimo de antenas ondulantes donde debería haber una cabeza. Cuidadosos, silenciosos y sin prisa. Sacan cerebros y nunca acaban del todo.",
  },
  elder_thing: {
    "Elder Thing": "Antiguo",
    "At the Mountains of Madness": "En las montañas de la locura",
    "Barrel-bodied, star-headed, with membranous wings and tubular feelers. Not our enemy by temperament: they built a world and were undone by their own servants. Sometimes they are gentle.": "Con cuerpo de tonel, cabeza de estrella, alas membranosas y antenas tubulares. No son enemigos nuestros por temperamento: construyeron un mundo y fueron deshechos por sus propios siervos. A veces son amables.",
  },
  shoggoth: {
    "Shoggoth": "Shoggoth",
    "Elder Shoggoth": "Shoggoth Antiguo",
    "At the Mountains of Madness": "En las montañas de la locura",
    "A protoplasmic mass that makes eyes and mouths at will. They obeyed once. They remember obeying. They say one thing, over and over, and it is not a word you want to hear near.": "Una masa protoplásmica que se hace ojos y bocas a voluntad. Una vez obedecieron. Recuerdan haber obedecido. Dicen una sola cosa, una y otra vez, y no es una palabra que quieras oír de cerca.",
  },
};
