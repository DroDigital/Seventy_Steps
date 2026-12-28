/**
 * Who has lines among the answers (speechLines.ts `askLines`) that still wait for their recording, or for a voice (2026-12-28; docs/VOICES.md).
 * An unrecorded line is never shown as speech in a finished game (docs/DECISIONS.md, "keep conversations entirely recorded"), so
 * tests/voiceCoverage.test.ts holds that every line somebody says has a recording, or that they stand here; and this is empty before the work
 * is handed over. Data only.
 */

export const UNHEARD: readonly string[] = ['operator', 'derby', 'clapham_lee', 'assistant', 'ward', 'willett', 'lavinia', 'mamie', 'alice', 'peaslee', 'nathaniel', 'eliza', 'weeden', 'old_whateley', 'curtis', 'iwanicki', 'mazurewicz', 'barnabas', 'mrs_marsh', 'zadok', 'noyes', 'wilmarth', 'jan_martense', 'munroe', 'pth_thya'];
