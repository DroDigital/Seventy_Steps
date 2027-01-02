/**
 * Who has lines among the answers (speechLines.ts `askLines`) that still wait for their recording, or for a voice (2026-12-28; docs/VOICES.md).
 * An unrecorded line is never shown as speech in a finished game (docs/DECISIONS.md, "keep conversations entirely recorded"), so
 * tests/voiceCoverage.test.ts holds that every line somebody says has a recording, or that they stand here; and this is empty before the work
 * is handed over. Data only.
 */

export const UNHEARD: readonly string[] = ['operator', 'derby', 'assistant', 'willett', 'mamie', 'peaslee', 'nathaniel', 'curtis', 'mazurewicz', 'zadok', 'wilmarth', 'munroe', 'morgan', 'gilman', 'kuranes', 'carter', 'johansen', 'dyer', 'akeley', 'zamacona', 'nasht', 'herrero', 'comte', 'umr_at_tawil', 'surveyor', 'ammi', 'pth_thya', 'civil_man', 'fireman', 'merluzzo', 'czanek', 'nephew', 'malone', 'widow', 'robber', 'manton', 'elwood', 'derussy', 'atal', 'sculptor', 'ilarnek', 'general', 'sub_lieutenant', 'danforth', 'khephnes', 'nurse', 'barzai', 'parker', 'b67', 'de_marigny', 'zebulon', 'tall_man', 'edmund', 'sngac', 'corey', 'lillibridge'];
