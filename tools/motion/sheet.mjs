/** Pictures laid out in rows on one sheet, each row with its title and each picture with its label, as the bytes of a PNG. */

import { crc32, deflateSync } from 'node:zlib';

const TITLE = 13; // pixels a row's title takes over its pictures
const [PAPER, INK, HOT, FAINT] = [[17, 17, 17], [255, 217, 122], [255, 110, 92], [150, 158, 168]];

/** Small letters of five by seven: a digit to a row, in base 32, its bits the pixels from the left. */
const LETTERS = {
  a: '00e1fhf', b: 'gguhhhu', c: '00fgggf', d: '11fhhhf', e: '00ehvgf', f: '68u8888', g: '00fhf1e', h: 'gguhhhh', i: '40c444e', j: '20622ic', k: 'ggikoki', l: 'c44444e', m: '00qllll',
  n: '00uhhhh', o: '00ehhhe', p: '00uhugg', q: '00fhf11', r: '00mpggg', s: '00fge1u', t: '88u8896', u: '00hhhjd', v: '00hhha4', w: '00hllla', x: '00ha4ah', y: '00hhf1e', z: '00v248v',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  _: '000000v', ':': '0400040', '@': 'eh1dlle', '/': '01248g0', '.': '00000cc', ',': '0000c48', '-': '000v000', '+': '044v440', '%': 'op248j3', '(': '2488842', ')': '8422248',
  '<': '248g842', '>': '8421248', '=': '00v0v00', '*': '04lel40', '?': 'eh12404', '!': '4444404', "'": '4480000', '|': '4444444', '°': 'ciic000',
};

function write(sheet, text, x, y, colour) {
  for (const [i, letter] of [...text.toLowerCase()].entries()) {
    const rows = LETTERS[letter];
    if (!rows) continue;
    for (let r = 0; r < 7; r++) {
      const bits = parseInt(rows[r], 32);
      for (let c = 0; c < 5; c++) {
        const [px, py] = [x + i * 6 + c, y + r];
        if ((bits >> (4 - c)) & 1 && px < sheet.w && py < sheet.h) sheet.rgb.set(colour, (py * sheet.w + px) * 3);
      }
    }
  }
}

function stamp(sheet, { w, h, rgb }, x, y) {
  for (let r = 0; r < h; r++) sheet.rgb.set(rgb.subarray(r * w * 3, (r + 1) * w * 3), ((y + r) * sheet.w + x) * 3);
}

function pngOf({ w, h, rgb }) {
  const raw = new Uint8Array((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const o = y * (w * 3 + 1);
    raw[o] = 1; // (each byte as what it differs by from the pixel before: it packs far better)
    for (let i = 0; i < w * 3; i++) raw[o + 1 + i] = rgb[y * w * 3 + i] - (i < 3 ? 0 : rgb[y * w * 3 + i - 3]);
  }
  const chunk = (name, data) => {
    const body = Buffer.concat([Buffer.from(name, 'latin1'), data]);
    const [head, tail] = [Buffer.alloc(4), Buffer.alloc(4)];
    head.writeUInt32BE(data.length);
    tail.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, tail]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header.set([8, 2, 0, 0, 0], 8); // eight bits a colour, red, green and blue
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 5 })), chunk('IEND', Buffer.alloc(0))]);
}

/** `rows`: `{ title, faint, shots: [{ picture, label, hot }] }`; `per` pictures across. */
export function sheetOf(rows, per) {
  const high = (row) => Math.max(0, ...row.shots.map((s) => s.picture.h));
  const w = Math.max(300, ...rows.map((r) => Math.min(per, r.shots.length) * Math.max(0, ...r.shots.map((s) => s.picture.w))));
  const h = rows.reduce((sum, r) => sum + TITLE + high(r) * Math.ceil(r.shots.length / per), 0);
  const sheet = { w, h, rgb: new Uint8Array(w * h * 3) };
  for (let o = 0; o < sheet.rgb.length; o++) sheet.rgb[o] = PAPER[o % 3];
  let y = 0;
  for (const row of rows) {
    write(sheet, row.title, 4, y + 3, row.faint ? FAINT : INK);
    y += TITLE;
    row.shots.forEach(({ picture, label, hot }, i) => {
      const [x, top] = [(i % per) * picture.w, y + Math.floor(i / per) * high(row)];
      stamp(sheet, picture, x, top);
      write(sheet, label, x + 4, top + 4, hot ? HOT : INK);
    });
    y += high(row) * Math.ceil(row.shots.length / per);
  }
  return pngOf(sheet);
}
