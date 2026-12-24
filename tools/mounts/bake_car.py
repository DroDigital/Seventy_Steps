"""
Bakes the Brassbound Motor Car (docs/MOUNTS.md): the Studio's sculpt of a brass-era roadster (sources.json) for its coachwork, cut free of
its wheels, axles and steering wheel, which are forged true here (forge.py) so that they turn, steer and spring; one skin on the bones the
game moves it by, on one page, at three levels of detail, into public/mounts/car.s7m. `python -I tools/mounts/bake_car.py [--quick]`.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import BUILD, Sculpt, checked  # noqa: E402
import forge as F  # noqa: E402
import mesh_ops as mo  # noqa: E402
from forge import BRASS, DARKWOOD, ENAMEL, IRON, LEATHER, PALE, WOOD, Forge, Page, write  # noqa: E402
from horse_shape import ramp, smooth  # noqa: E402
from horse_tack import unit  # noqa: E402
from materials import painter  # noqa: E402

DEST = Path(__file__).resolve().parents[2] / 'public' / 'mounts' / 'car.s7m'
SIZE = 1024
SCALE = 3.5  # metres: the seat then stands as high over the floor as the driver sits
BODY = (26000, 10500, 3800)
FRONT, REAR, RADIUS = np.array([.713, .457, 1.254]), np.array([.713, .457, -1.148]), .457  # its wheels
WHEEL, COLUMN = np.array([.30, 1.585, .165]), unit([0, .56, -.83])  # the steering wheel's hub, and the way it faces
SEAT = np.array([.30, .885, -.40])

BONES = [
    ('body', None, (0, .80, 0)), ('bonnet', 'body', (0, .85, .95)), ('screen', 'body', (0, 1.38, .43)), ('hood', 'body', (0, 1.42, -.75)), ('wings', 'body', (0, .80, 0)),
    ('axleF', None, FRONT * [0, 1, 1]), ('axleR', None, REAR * [0, 1, 1]),
    ('kingFL', 'axleF', FRONT * [.90, 1, 1]), ('kingFR', 'axleF', FRONT * [-.90, 1, 1]), ('wheelFL', 'kingFL', FRONT), ('wheelFR', 'kingFR', FRONT * [-1, 1, 1]),
    ('wheelRL', 'axleR', REAR), ('wheelRR', 'axleR', REAR * [-1, 1, 1]), ('tie', 'axleF', (0, .425, 1.095)), ('steering', 'body', WHEEL), ('shifter', 'body', (0, .92, .27)),
]


def coachwork(p, t):
    """The sculpt's faces that are kept: not its wheels and hubs, its axles, its steering wheel, nor the box on its floor."""
    c = p[t].mean(1)
    x, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]
    gone = np.zeros(len(t), bool)
    for w in (FRONT, REAR):
        r = np.hypot(y - w[1], z - w[2])
        gone |= (x > .60) & (r < RADIUS + .012) & (x < .80)
        gone |= (x > .56) & (r < .13)
        gone |= (x < .70) & (y < .60) & (np.abs(z - w[2]) < .20)
    gone |= (c[:, 0] > .20) & (c[:, 0] < .60) & (y > 1.325) & (z > .06) & (z < .392)
    gone |= (x < .52) & (y > .895) & (y < 1.05) & (z > -.165) & (z < .165)
    t = t[~gone]
    # what the cuts left hanging in the air
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    a, b = t.ravel(), np.roll(t, 1, 1).ravel()
    _, label = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(p),) * 2), directed=False)
    size = np.bincount(label[t[:, 0]], minlength=label.max() + 1)
    t = t[size[label[t[:, 0]]] > 220]
    used, inverse = np.unique(t, return_inverse=True)
    return p[used], inverse.reshape(-1, 3)


def weights(p, t, names):
    ix = {n: i for i, n in enumerate(names)}
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    w = np.zeros((len(p), len(names)))
    share = {
        'bonnet': ramp(.52, .70, z) * ramp(.74, .86, y) * ramp(.62, .52, x) * np.maximum(.6, ramp(1.2, 1.35, z)),
        'screen': ramp(1.40, 2.0, y) * ramp(.30, .38, z) * ramp(.60, .52, z),
        'hood': ramp(1.42, 1.80, y) * ramp(-.35, -.95, z),
        'wings': ramp(.56, .80, x) * ramp(1.10, .98, y) * ramp(.42, .5, y),
        'shifter': ramp(.945, .99, y) * (x < .10) * (z > .17) * (z < .40),
    }
    for n, s in share.items():
        w[:, ix[n]] = smooth(p, t, s, 0 if n == 'shifter' else 3)
    w[:, ix['body']] = np.clip(1 - w.sum(1), 0, 1)
    return w / w.sum(1, keepdims=True)


def forge():
    f = Forge([b[0] for b in BONES])
    left, up, ahead = np.eye(3)
    B = 'body'
    # -- wheels: hickory spokes in a steel rim, a beaded tyre, a brass cap; drums behind the hind ones
    m = f.mark()
    f.wheel('wheelFL', FRONT, RADIUS, .098, 12, rubber=True, sides=44)
    f.wheel('wheelRL', REAR, RADIUS, .098, 12, rubber=True, sides=44)
    f.lathe(REAR, -left, [(.045, .06), (.045, .150), (.055, .158), (.095, .158), (.102, .150), (.102, .05)], IRON, 'wheelRL', sides=24, hard=(1, 4))
    # -- before: a dropped beam on king pins, a cross spring over it, the arms and the tie rod that steer
    for n, w in (('axleF', FRONT), ('axleR', REAR)):
        for k, share_ in enumerate((1.0, .76, .52, .30)):  # the spring's leaves, their ends on the axle and their middle under the frame
            q = np.linspace(0, 1, 9) * share_
            y = .715 - k * .011 - .165 * q ** 1.7
            f.bar(np.stack([q * .53, y, np.full(9, w[2])], 1), .050, .0095, up, IRON, [((B, 1 - s), (n, s)) for s in np.clip(q, 0, 1) for _ in range(9)])
        f.bar([(.53, .555, w[2]), (.545, .52, w[2]), (.545, .475, w[2])], .040, .014, left, IRON, n)
    f.sweep([(0, .425, 1.254), (.30, .425, 1.254), (.50, .435, 1.254), (.62, .457, 1.254)], [up] * 4, [(-.022, -.030), (-.022, -.020), (-.007, -.014), (-.007, .014), (-.022, .020), (-.022, .030), (.022, .030), (.022, .020), (.007, .014), (.007, -.014), (.022, -.020), (.022, -.030), (-.022, -.030)], IRON, False, 'axleF')
    f.lathe((.642, .375, 1.254), up, [(0, .012), (0, .022), (.165, .022), (.165, .012)], IRON, 'axleF', sides=12)
    f.rod([(.63, .457, 1.254), (.72, .457, 1.254)], .030, IRON, 'kingFL', sides=12)
    f.bar([(.640, .425, 1.25), (.625, .425, 1.16), (.600, .425, 1.095)], .026, .012, up, IRON, 'kingFL')
    # -- behind: the axle's tubes flared to the wheels
    f.lathe((.08, .457, REAR[2]), left, [(0, .085), (.03, .072), (.10, .044), (.42, .036), (.52, .040), (.56, .060), (.575, .060)], IRON, 'axleR', sides=16)
    # -- the frame's own dress below: running-board irons, the exhaust is on one side alone
    for z in (.42, -.30):
        f.bar([(.36, .70, z), (.44, .56, z), (.62, .515, z), (.80, .512, z)], .030, .010, [[1, .4, 0], [.6, 1, 0], up, up], IRON, B)
    f.mirror(m)
    f.rod([(-.605, .425, 1.095), (.605, .425, 1.095)], .0105, IRON, 'tie')
    for s in (-1, 1):
        f.ball((s * .602, .425, 1.095), .021, IRON, 'tie', rings=5, sides=8)
    f.ball((0, .457, REAR[2]), .135, IRON, 'axleR', rings=10, sides=16, squash=(.80, 1, 1))
    f.ring((0, .457, REAR[2]), left, .134, .010, IRON, 'axleR', around=20, sides=5)
    f.rod([(0, .47, REAR[2] + .10), (0, .55, -.45), (0, .64, .28)], .030, IRON, B, sides=10, scale=[1.4, 1, 1])
    f.rod([(-.20, .60, .85), (-.24, .565, .55), (-.25, .56, -.10), (-.25, .56, -.30)], .020, IRON, B, sides=10)
    f.lathe((-.25, .56, -.30), -ahead, [(0, .020), (.02, .052), (.06, .060), (.46, .060), (.50, .052), (.52, .020)], IRON, B, sides=16)
    f.rod([(-.25, .56, -.80), (-.27, .60, -1.02), (-.30, .60, -1.24), (-.31, .53, -1.42)], .018, IRON, B, sides=10)
    f.lathe((0, .70, .58), ahead, [(0, .05), (.02, .12), (.22, .15), (.36, .15), (.40, .10), (.42, 0)], IRON, B, sides=14)  # the crankcase under the bonnet
    f.rod([(0, .60, 1.30), (0, .60, 1.50), (0, .52, 1.51), (0, .52, 1.60)], .012, IRON, B)  # the starting handle

    # -- where the driver's feet are: boards, and three brass pedals
    for i in range(5):
        f.box((-.40 + i * .20, .872, .13), (.196, .022, .72), DARKWOOD, B, bevel=.004)
    for x in (.20, .32, .44):
        f.rod([(x, .88, .50), (x, .97, .455), (x, 1.035, .40)], .008, IRON, B)
        f.box((x, 1.045, .392), (.062, .085, .014), BRASS, B, turn=_turn([0, .55, -.83]), bevel=.005)
    # -- the steering wheel, its column, the spark and throttle levers under it
    f.ring(WHEEL, COLUMN, .185, .0135, WOOD, 'steering', around=32, sides=8)
    a, b = left, np.cross(COLUMN, left)
    for k in range(4):
        q = np.pi / 4 + k * np.pi / 2
        d = np.cos(q) * a + np.sin(q) * b
        f.rod([WHEEL - COLUMN * .035 + d * .02, WHEEL - COLUMN * .022 + d * .09, WHEEL + d * .180], .0085, BRASS, 'steering', scale=[1.3, 1, .9])
    f.lathe(WHEEL - COLUMN * .055, COLUMN, [(0, .020), (.0, .032), (.030, .034), (.040, .024), (.046, 0)], BRASS, 'steering', sides=14, hard=(1,))
    f.rod([WHEEL - COLUMN * .05, WHEEL - COLUMN * .46], .0165, BRASS, B, sides=12)
    for s in (-1, 1):
        q = WHEEL - COLUMN * .085
        f.rod([q, q + left * s * .07 - b * .02, q + left * s * .135 - b * .035], .0048, BRASS, B)
        f.ball(q + left * s * .135 - b * .035, .0105, DARKWOOD, B, rings=5, sides=8)
    # -- glass behind: a ruby lamp's brass on each side
    m = f.mark()
    f.lathe((.27, .957, -1.345), -ahead, [(0, .020), (.01, .036), (.045, .040), (.052, .046), (.060, .046), (.060, .036)], BRASS, B, sides=16, hard=(3, 4))
    f.mirror(m)
    return f


def _turn(normal):
    n = unit(np.asarray(normal, float))
    x = np.array([1.0, 0, 0])
    return np.stack([x, np.cross(n, x), n], 1)


def coat(sculpt):
    """The sculpt's colours as the car's own: enamel black with a breath of blue, brass a truer brass, the leather oxblood; and their shine."""
    def paint(pos, nrm):
        rgb = sculpt.colour(pos)
        most, least = rgb.max(1), rgb.min(1)
        sat = most - least
        brass = ramp(.20, .34, sat) * ramp(.36, .52, rgb[:, 1])
        red = ramp(.10, .18, rgb[:, 0] - rgb[:, 1]) * (1 - brass)
        dark = ramp(.36, .24, most) * (1 - red) * (1 - brass)
        light = rgb @ [.3, .55, .15]
        canvas = ramp(1.40, 1.52, pos[:, 1]) * ramp(-.55, -.80, pos[:, 2]) + ramp(1.30, 1.42, pos[:, 1]) * ramp(.66, .74, np.abs(pos[:, 0]))
        canvas = np.clip(canvas, 0, 1) * dark
        out = rgb.copy()
        for share, colour in ((dark, light[:, None] * np.array([.80, .86, 1.0]) * 1.02), (brass, rgb * [1.04, .90, .62]), (red, rgb * [.88, .86, .80]), (canvas, light[:, None] * np.array([1.12, 1.02, .90]) * 1.15)):
            out = out * (1 - share[:, None]) + colour * share[:, None]
        gloss = np.maximum.reduce([brass, .78 * dark * (1 - canvas), .34 * red, .10 * np.ones(len(rgb))])
        gloss *= np.where(pos[:, 1] < .62, .5, 1)
        dirt = ramp(.62, .30, pos[:, 1]) * .35
        out = out * (1 - dirt[:, None]) + np.array([.165, .128, .092]) * dirt[:, None]
        return out, gloss * (1 - dirt)
    return paint


def main(argv):
    names = [b[0] for b in BONES]
    sculpt = Sculpt(checked('car'), SCALE)
    cache = BUILD / 'car_shape.npz'
    if '--quick' in argv and cache.exists():
        d = np.load(cache)
        p, t, cuv = d['p'], d['t'], d['cuv']
    else:
        p, t = coachwork(*sculpt.welded())
        print('kept', len(t), 'faces of the sculpt', flush=True)
        spare = np.maximum.reduce([.7 * (p[:, 1] > 1.33) * (p[:, 2] > .3), .5 * (p[:, 2] > 1.25), np.full(len(p), .1)])
        p, t = mo.decimate(p, t, BODY[0], spare=spare, first=2.0, factor=.4)
        p, t, cuv = mo.unwrap(p, t, gutter=2 / SIZE)
        np.savez(cache, p=p, t=t, cuv=cuv)
    f = forge()
    print('forged', f.tris, 'triangles in', f.pieces, 'pieces', flush=True)
    page = Page(f, SIZE, names, dict(p=p, t=t, cuv=cuv, w=weights(p, t, names), rgb=coat(sculpt), crease=42, boost=1.0))
    first, K, U = page.level(rays=12)
    pal, idx = page.paint(first, K, U, painter(mud=.62, colours={WOOD: (.36, .205, .125), DARKWOOD: (.20, .125, .085), IRON: (.105, .108, .120)}))
    print('stretch', page.surf.stretch(), flush=True)
    lods = [first] + [page.level(s, n, rays=r)[0] for s, n, r in ((.40, BODY[1], 8), (.13, BODY[2], 6))]
    m = np.array([-1, 1, 1])
    marks = [('seat', 'body', SEAT), ('mate', 'body', SEAT * [-1, 1, 1]), ('hub', 'steering', WHEEL), ('column', 'body', WHEEL + COLUMN), ('headL', 'bonnet', (.363, 1.026, 1.512)), ('headR', 'bonnet', (-.363, 1.026, 1.512)),
             ('cowlL', 'body', (.540, 1.449, .650)), ('cowlR', 'body', (-.537, 1.445, .650)), ('tail', 'body', (.27, .957, -1.403)), ('tailR', 'body', np.array((.27, .957, -1.403)) * m), ('pipe', 'body', (-.31, .53, -1.43))]
    write(DEST, 'car', names, [b[1] for b in BONES], [b[2] for b in BONES], lods, .0, pal, idx, marks)
    np.savez(BUILD / 'car_baked.npz', **{k: first[k] for k in ('pos', 'tris', 'uv', 'nrm', 'ao', 'bi', 'bw')}, page=pal[idx][..., :3], gloss=pal[idx][..., 3])


if __name__ == '__main__':
    main(sys.argv[1:])
