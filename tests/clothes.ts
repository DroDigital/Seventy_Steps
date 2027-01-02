/** All that hangs on him, worked as the game works it (render/actorViews.ts): the lantern at his belt first, from the way he has just gone, and then his clothes, laid about it. */
import type { Figure } from '../src/render/figures';
import { newSwing, swingLantern } from '../src/render/lanternSwing';
import { createPlayerCloth } from '../src/render/playerCloth';

type Cloth = NonNullable<ReturnType<typeof createPlayerCloth>>;

/** As `createPlayerCloth`, with the lantern swung before it. He stands on the ground at his root's height, or sits on `cushion` over none. */
export function clothes(f: Figure): Cloth {
  const cloth = createPlayerCloth(f)!, swing = newSwing();
  return (time, halted, sheltered, cushion, ...more) => {
    swingLantern(f, swing, time, halted, cushion === undefined ? f.root.position.y : undefined);
    cloth(time, halted, sheltered, cushion, ...more);
  };
}
