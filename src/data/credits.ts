/**
 * The credits (playtest round 12: there were none, nor any third-party notices), shown after an
 * ending and from the title and pause menus (ui/credits.ts). The recorded sounds are credited in
 * full, file by file, in public/audio/CREDITS.md; here, by the recordists. The voices of the people and
 * the horrors are synthetic, and said to be (public/voice/CREDITS.md), in a quiet block of tools at the foot. Data only.
 */

export interface CreditBlock {
  heading: string;
  lines: readonly string[];
  quiet?: boolean; // set small and dim, below the names (the tools and technologies)
  title?: boolean; // the first line is set large, as a name on a title card is (the studio's)
}

export const CREDITS: readonly CreditBlock[] = [
  { heading: 'A GAME BY', lines: ['Digital Dro Studios'], title: true },
  { heading: 'DESIGNED, WRITTEN AND DIRECTED BY', lines: ['Alessandro A. Foddis', '© 2026 Alessandro A. Foddis (DigitalDro) · All rights reserved'] },
  { heading: 'AFTER THE STORIES OF', lines: ['H. P. Lovecraft', 'and the tales he revised and wrote with Zealia Bishop, Hazel Heald, Sonia Greene, Harry Houdini, E. Hoffmann Price, Kenneth Sterling, and the authors of "The Challenge from Beyond"'] },
  { heading: 'RECORDED SOUNDS', lines: ['from Freesound, dedicated to the public domain (CC0 1.0), cut and treated for the game:', 'Craig Smith (craigsmith)', 'Breviceps', 'EvaMusik', 'fonografico', 'corkob', 'Lsoundaccount', 'TheKingOfGeeks360', 'waterboy920', 'xkeril · Vrymaa · SpliceSound · BillyPalmer · itinerantmonk108 · PhilllChabbb · DylanTheFish · kyles · AppleCorey · DeqstersLab · ImAFoley · roisin.gleeson · SlowMoManVL · Aegersum · topklang'] },
  {
    heading: 'MODELS, FLAMES AND SURFACES',
    lines: [
      'free models, animations and particle sprites, reduced, coloured and set for the game:',
      'licensed CC BY 4.0: FlukierJupiter · andrewriddle · KRei · Mad_Lobster_Workshop · Jochon · rkuhlf · INGSOC1984 · carismah',
      'Heliona · Özlem Çandır · KIFIR · vertexgrocer · davdadams',
      'Samuel Francis Johnson (Oneironauticus) · TheoClarke · Goblinatron (PSX Dungeon) · BlenderVoyage · bobjh · Marin PETTE · 3D Vault',
      'Bruno Macchioni · Bl4ckGh0st · mynameismary · Animex · zacharykozak',
      'dedicated to the public domain (CC0 1.0): Kenney · Quaternius · Kay Lousberg · chilly_durango · Elegant Crow · SigilsVault · RotoPoly',
      'Kyle Fuji · Poly Haven · MilkAndBanana · rubberduck · Fertile Soil Productions · pistachio · Paul Wortmann · Goth Scarecrow · ZomBCool · Mesh2Motion · ambientCG',
      'the ground of the open land, from photographs of real ground (CC0 1.0): Poly Haven · ambientCG',
    ],
  },
  { heading: 'TITLE THEME', lines: ['"Subterranean Pulse"'] },
  { heading: '', lines: ['Thank you for dreaming.'] },
  {
    heading: 'TOOLS',
    quiet: true,
    lines: [
      'the voices of the people and the horrors are synthesised voices, made with ElevenLabs (Eleven v4 and its Voice Design)',
      'many of the sounds of the creatures, most of those of the dungeons and of the horrors\' halls, and most of the smaller sounds, were made with ElevenLabs (its sound effects)',
      'the fifteen tracks of the realms and the forty-eight boss themes were made with Suno',
      'the code was written with the help of Claude Code, from Anthropic; the text and dialogue with the help of Claude',
      'the pictures of the creatures were made with image-generation tools (ChatGPT, ElevenLabs), with frames the author drew afterwards',
      'the bodies of most of the creatures, of the investigator and of the people, the draft horse, the motor car, and the ships and the greatest of what stands at the horizon were generated with Tripo Studio, then cut, rigged and animated for the game',
      'the effects and most of the textures are made in code, and the ground of the open land from photographs; the other models are free ones, baked for the game and credited above, or built in code',
    ],
  },
  {
    heading: 'SOFTWARE',
    quiet: true,
    lines: ['three.js · MIT License · © 2010–2026 three.js authors', 'Electron · MIT License · © Electron contributors, with Chromium under its own licences', 'Vollkorn · © 2018 The Vollkorn Project Authors · SIL Open Font License 1.1', 'Seventy Titling · after IM FELL Double Pica SC, © Igino Marini · SIL Open Font License 1.1', 'IM Fell English · © Igino Marini · SIL Open Font License 1.1', 'EB Garamond · © 2017 The EB Garamond Project Authors · SIL Open Font License 1.1', 'Special Elite · © 2010 Brian J. Bonislawsky DBA Astigmatic · Apache License 2.0', 'the stars · from d3-celestial, © 2015 Olaf Frohn · BSD 3-Clause License · after the Extended Hipparcos Compilation (E. Anderson and C. Francis)', 'built with TypeScript and Vite'],
  },
];
