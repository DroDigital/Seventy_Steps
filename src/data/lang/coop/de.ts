/** Die Worte des gemeinsamen Spiels, auf Deutsch (coop/en.ts). */

import type { CoopKey } from './en';

export const DE_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Gefährte',
  'coop.title': 'GEFÄHRTE',
  'coop.note': 'Euer Gefährte spielt am selben Bildschirm und teilt eure Stufen, Waffen und Echos. Er hat eine eigene ausgerüstete Waffe, einen eigenen Revolver, eigenes Reagenz und eine eigene Zielerfassung. Ihr steuert Kamera, Karte, Älteste Zeichen und Gespräche. Fällt der Gefährte, haltet neben ihm {interact} gedrückt, bevor er verblutet.',
  'coop.call': 'Einen Gefährten rufen',
  'coop.waiting': 'Drückt {interact} oder {pause} am Controller eures Gefährten…',
  'coop.noPad': 'Schließt einen Controller für euren Gefährten an und drückt eine Taste daran. Wer mit Controller spielt, braucht einen eigenen.',
  'coop.dismiss': 'Den Gefährten heimschicken',
  'coop.holds': 'Der Gefährte hält {pad}.',
  'coop.lost': 'Der Controller des Gefährten ist nicht zu hören. Schließt ihn wieder an oder schickt ihn heim.',
  'coop.controls': 'SEIN CONTROLLER',
  'coop.controlsLine': '{light} leichter Angriff · {heavy} schwerer Angriff · {block} blocken · {parry} parieren · {dodge} rollen, halten zum Rennen · {shoot} schießen · Steuerkreuz ← nachladen · {heal} Reagenz · {lock} anvisieren, rechten Stick zum Wechsel bewegen · Steuerkreuz → nächste Waffe · {pause} Pause',
  'coop.harder': 'Steht ein Gefährte bei euch, hat jeder Feind und jeder Schrecken doppelte Lebenskraft.',
  'coop.n.joined': "Ein Gefährte betritt den Traum",
  'coop.n.left': "Der Gefährte erwacht und ist fort",
  'coop.n.downed': "Gefährte gefallen · Geht zu ihm und helft ihm auf",
  'coop.n.raised': "Euer Gefährte erhebt sich",
  'coop.n.bledOut': "Euer Gefährte sinkt in den Traum",
  'coop.n.returned': "Euer Gefährte kehrt zurück",
  'coop.n.lost': "Der Controller des Gefährten ist verloren",
  'coop.n.found': "Der Controller des Gefährten ist wieder da",
  'coop.raise': "{interact} halten, um dem Gefährten aufzuhelfen",
  'coop.tag': 'II',
  'coop.bleeding': "Verblutet · {n}",
  'coop.away': "Kehrt zurück in {n}",
  'coop.aboard': "An Bord",
};
