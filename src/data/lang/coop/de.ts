/** Die Worte des gemeinsamen Spiels, auf Deutsch (coop/en.ts). */

import type { CoopKey } from './en';

export const DE_COOP: Readonly<Record<CoopKey, string>> = {
  'pause.coop': 'Gefährte',
  'coop.title': 'GEFÄHRTE',
  'coop.note': 'Ein zweiter Träumer an diesem Bildschirm, mit eigenem Controller. Er teilt eure Stufen, eure Waffen und eure Echos; die Waffe in seiner Hand, sein Revolver, sein Reagenz und sein Ziel sind seine eigenen. Die Kamera, die Karte, die Zeichen und die Menschen gehören euch. Niedergestreckt verblutet er, wenn ihr nicht neben ihm kniet und {interact} haltet.',
  'coop.call': 'Einen Gefährten rufen',
  'coop.waiting': 'Drückt A oder Start auf dem zweiten Controller …',
  'coop.noPad': 'Noch ist kein zweiter Controller zu hören: schließt einen an und drückt eine Taste darauf. Spielt ihr selbst mit einem Controller, braucht der Gefährte einen weiteren.',
  'coop.dismiss': 'Den Gefährten heimschicken',
  'coop.holds': 'Der Gefährte hält {pad}.',
  'coop.lost': 'Der Controller des Gefährten ist nicht zu hören. Schließt ihn wieder an oder schickt ihn heim.',
  'coop.controls': 'SEIN CONTROLLER',
  'coop.controlsLine': 'RB, RT schlagen · LB Deckung · LT parieren · B rollen, halten zum Laufen · X Revolver · Steuerkreuz ← nachladen · Y Reagenz · R3 anvisieren, rechter Stick zum Wechseln · Steuerkreuz → nächste Waffe · Start Pause',
  'coop.harder': 'Steht ein Gefährte bei euch, hat jeder Feind und jeder Schrecken doppelte Lebenskraft.',
  'coop.n.joined': 'EIN GEFÄHRTE BETRITT DEN TRAUM',
  'coop.n.left': 'DER GEFÄHRTE ERWACHT UND IST FORT',
  'coop.n.downed': 'EUER GEFÄHRTE IST NIEDERGESTRECKT · KNIET NEBEN IHM',
  'coop.n.raised': 'EUER GEFÄHRTE ERHEBT SICH',
  'coop.n.bledOut': 'EUER GEFÄHRTE SINKT IN DEN TRAUM',
  'coop.n.returned': 'EUER GEFÄHRTE KEHRT ZURÜCK',
  'coop.n.lost': 'DER CONTROLLER DES GEFÄHRTEN IST VERLOREN',
  'coop.n.found': 'DER CONTROLLER DES GEFÄHRTEN IST WIEDER DA',
  'coop.raise': '{key} · HALTEN · DEN GEFÄHRTEN AUFRICHTEN',
  'coop.tag': 'II',
  'coop.bleeding': 'BLUTET · {n}',
  'coop.away': 'KEHRT ZURÜCK IN {n}',
  'coop.aboard': 'AN BORD',
};
