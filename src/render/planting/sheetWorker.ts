/** A thread that paints one planted realm's sheet of leaves (render/planting/sheets.ts asks for it as one nears the realm), so that nothing waits for it but the veil of a journey there. */
import type { Copy } from './brush';
import { FAMILIES } from './family';
import { paintOf } from './paintOf';

const port = self as unknown as { onmessage: ((e: MessageEvent<string>) => void) | null; postMessage(m: Copy[], transfer?: Transferable[]): void };

port.onmessage = ({ data }) => {
  const copies = paintOf(FAMILIES[data]!);
  port.postMessage(copies, copies.map((c) => c.data.buffer as ArrayBuffer));
};
