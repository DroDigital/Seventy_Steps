import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/ui/hud.ts', [("import { DYING_MS } from './journeys';","import { UNMADE_MS } from './journeys';")])

sub('src/render/shaders/passage.ts', [
("""  float lid = abs(e.y) * 2.1 + e.x * e.x * 0.8 + abs(e.x) * 0.24; // the sky opens as an eye does: a slit, then a lens
""","""  float brow = pow(abs(e.y), 0.74), lid = (brow + sqrt(brow * brow + 2.44 * e.x * e.x)) / 1.48; // the sky opens as an eye does: a slit, then an almond, round over its middle and drawn out to a point at either side
"""),
("""    m = uOrder.y * sqrt(clamp((lid + (ink(vec3(way * 5.0)) - 0.5) * 0.26 * min(1.0, 0.15 + lid * 2.0)) / 1.35, 0.0, 1.0));""",
 """    m = uOrder.y * sqrt(clamp((lid + (ink(vec3(way * 5.0)) - 0.5) * 0.15 * min(1.0, 0.1 + lid * 2.0)) / 1.35, 0.0, 1.0));"""),
])

sub('src/data/uiMood.ts', [
("""  lingers: 0.7, // seconds a line that stayed on to be read takes to go
""","""  lingers: 0.7, // seconds a line that stayed on to be read takes to go
  stays: { at: 0.845, takes: 1.1 }, // where such a line goes, out of the investigator's way (its middle: a share of the height), and seconds it takes to get there
"""),
])

sub('src/ui/veilWords.ts', [
("""import { nextLore } from './loreLine';
import { reducedMotion } from './menuFx';
import { HALO_SMALL } from './softShade';
import { PICTURE_LAYER } from './uiScale';
""","""import { nameUnderVeil, nextLore } from './loreLine';
import { reducedMotion } from './menuFx';
import { HALO_SMALL } from './softShade';
import { PICTURE_LAYER, uiScale } from './uiScale';
"""),
(""" * bone; the line a moment after it. Nothing that is said is snatched away: a line that could not be read in so short a dark stays where it is, over the
 * world that comes, for as long as it wants to be read in, and in a long wait another comes in its place.""",
""" * bone; the line a moment after it. Nothing that is said is snatched away: a line that could not be read in so short a dark stays on over the world
 * that comes, for as long as it wants to be read in, sinking out of the investigator's way; and in a long wait another comes in its place."""),
("""      Object.assign(root.style, { display: 'block', visibility: 'visible' });
      placed();
""","""      Object.assign(root.style, { display: 'block', visibility: 'visible' });
      nameUnderVeil(name);
      placed();
"""),
("""        fades(under, VEIL.out);
        later(VEIL.out + 0.05, gone);
        return;
      }
      later(left, () => {""","""        fades(under, VEIL.out);
        later(VEIL.out + 0.05, gone);
        return;
      }
      const [whole, stands] = [root.getBoundingClientRect(), read.getBoundingClientRect()];
      const down = Math.max(0, whole.top + whole.height * VEIL.stays.at - (stands.top + stands.height / 2)) / uiScale();
      if (reducedMotion()) { // (it is not to move: it goes, and is there)
        moving.push(under.animate([{ opacity: 0.9 }, { opacity: 0, offset: 0.4 }, { opacity: 0, transform: `translateY(${down}px)`, offset: 0.401 }, { opacity: 0.9, transform: `translateY(${down}px)` }], { duration: VEIL.stays.takes * 1000, fill: 'both' }));
      } else moving.push(under.animate([{ transform: 'none' }, { transform: `translateY(${down}px)` }], { duration: VEIL.stays.takes * 1000, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'both', composite: 'replace' }));
      later(left, () => {"""),
])

sub('src/ui/loreLine.ts', [
("""/** Whether the veil has just said this realm's epigraph (and forgets it: the next time the card may say it). */
""","""let named = ''; // the place's name that was last seen under the veil
export const nameUnderVeil = (name: string): void => void (named = name);
/** Whether that was this one, and is not to be said again as one arrives (and forgets it). */
export const namedUnderVeil = (name: string): boolean => {
  const was = named;
  named = '';
  return !!name && was === name;
};

/** Whether the veil has just said this realm's epigraph (and forgets it: the next time the card may say it). */
"""),
])

sub('src/ui/realmCards.ts', [
("""import { saidUnderVeil } from './loreLine';
""","""import { namedUnderVeil, saidUnderVeil } from './loreLine';
"""),
(""" * A realm met again, a place reached by fast travel and a gate's far side get the same ink in a smaller card, with no epigraph. It is the
 * event""",""" * A realm met again, a place reached by fast travel and a gate's far side get the same ink in a smaller card, with no epigraph; and none where
 * the dark on the way there has just said that very name (2026-12-28: ui/veilWords.ts) and there is nothing more to say. It is the
 * event"""),
("""      if (w.region) g.overworld?.told.add(SEEN + w.region);
      banner.show(...w.args);
""","""      if (w.region) g.overworld?.told.add(SEEN + w.region);
      const [name, size, warning, epigraph] = w.args;
      const known = namedUnderVeil(name);
      if (known && size === 'place' && !warning && !epigraph) return;
      banner.show(...w.args);
"""),
])
