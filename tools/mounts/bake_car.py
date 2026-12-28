"""
Bakes the Brassbound Motor Car (docs/MOUNTS.md): the Studio's sculpt of a brass-era roadster (sources.json) for its coachwork, in its own picture
as it came (car_coat.py), cut free of its wheels, axles and steering wheel, which are forged true here (forge.py) so that they turn, steer and
spring, and painted from the same picture (swatches.py, wear.py); one skin on the bones the game moves it by, on one page of two sheets, at three
levels of detail, into public/mounts/car.s7m. `python -I tools/mounts/bake_car.py [--quick]`.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import BUILD, Sculpt, checked  # noqa: E402  (it also finds tools/creatures)
import mesh_ops as mo  # noqa: E402
import car_coat  # noqa: E402
import relief  # noqa: E402
import wear  # noqa: E402
from forge import BRASS, DARKWOOD, IRON, RUBBER, WOOD, Forge, Page, write  # noqa: E402
from horse_shape import ramp, smooth  # noqa: E402
from horse_tack import unit  # noqa: E402
from swatches import Swatches  # noqa: E402

DEST = Path(__file__).resolve().parents[2] / 'public' / 'mounts' / 'car.s7m'
PACKED, SIZE = 1024, 2048  # the page its forged islands' gaps are cut for, and the size of each sheet: the Studio's picture is one
MATTER = {WOOD: wear.HICKORY, DARKWOOD: wear.DARK, IRON: wear.IRON, BRASS: wear.BRASS, RUBBER: wear.RUBBER}
BLACKED = np.array([.60, .62, .60])  # its ironwork is blacked, as the frame it hangs from is
SCALE = 3.5  # metres: the seat then stands as high over the floor as the driver sits
BODY = (44000, 18000, 7000)  # triangles of its coachwork at each level of detail
FRONT, REAR, RADIUS = np.array([.713, .457, 1.254]), np.array([.713, .457, -1.148]), .457  # its wheels
WHEEL, COLUMN = np.array([.30, 1.585, .165]), unit([0, .56, -.83])  # the steering wheel's hub, and the way it faces
SEAT = np.array([.30, .885, -.40])

BONES = [
    ('body', None, (0, .80, 0)), ('bonnet', 'body', (0, .85, .95)), ('screen', 'body', (0, 1.38, .43)), ('hood', 'body', (0, 1.42, -.75)), ('wings', 'body', (0, .80, 0)),
    ('axleF', None, FRONT * [0, 1, 1]), ('axleR', None, REAR * [0, 1, 1]),
    ('kingFL', 'axleF', FRONT * [.90, 1, 1]), ('kingFR', 'axleF', FRONT * [-.90, 1, 1]), ('wheelFL', 'kingFL', FRONT), ('wheelFR', 'kingFR', FRONT * [-1, 1, 1]),
    ('wheelRL', 'axleR', REAR), ('wheelRR', 'axleR', REAR * [-1, 1, 1]), ('tie', 'axleF', (0, .425, 1.095)), ('steering', 'body', WHEEL), ('shifter', 'body', (0, .92, .27)),
]


def coachwork(p, t, uv):
    """The sculpt's faces that are kept, each corner in its place on the picture: not its wheels and hubs, its axles, its steering wheel, nor the box on its floor."""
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
    t, uv = t[~gone], uv[~gone]
    # what the cuts left hanging in the air
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    a, b = t.ravel(), np.roll(t, 1, 1).ravel()
    _, label = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(p),) * 2), directed=False)
    size = np.bincount(label[t[:, 0]], minlength=label.max() + 1)
    whole = size[label[t[:, 0]]] > 220
    used, inverse = np.unique(t[whole], return_inverse=True)
    return p[used], inverse.reshape(-1, 3), uv[whole]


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


def painter(swatches, brass):
    """`brass`: the coachwork's, which the forged is brought to."""
    def paint(kind, u, edge, piece, pos, nrm, open_, texel):
        matter = np.select([kind == k for k in MATTER], list(MATTER.values()), wear.GLASS)
        rgb, gloss, height = wear.painted(swatches, matter, u, edge, piece, pos, nrm, open_, texel)
        of = matter == wear.BRASS
        rgb[of] = np.clip(rgb[of] * brass / np.median(rgb[of], axis=0), 0, 1)
        rgb[matter == wear.IRON] *= BLACKED
        return wear.muddied(rgb, gloss, height, pos, nrm, .40)
    return paint


def main(argv):
    names = [b[0] for b in BONES]
    sculpt = Sculpt(checked('car'), SCALE)
    cache = BUILD / 'car_shape.npz'
    if '--quick' in argv and cache.exists():
        d = np.load(cache)
        p, t, uv = d['p'], d['t'], d['uv']
    else:
        p, t, uv = coachwork(*sculpt.welded(), sculpt.UV)
        print('kept', len(t), 'faces of the sculpt', flush=True)
        p, t, uv = mo.lighter(p, t, uv, BODY[0])
        np.savez(cache, p=p, t=t, uv=uv)
    f = forge()
    print('coachwork', len(t), 'triangles; forged', f.tris, 'in', f.pieces, 'pieces', flush=True)
    page = Page(f, PACKED, names, dict(p=p, t=t, uv=uv, w=weights(p, t, names), crease=42))
    first, K, U = page.level(rays=12)
    body = page.worn(first, SIZE)
    form, gloss = car_coat.coat(body, sculpt.tex, sculpt, body.opened([(first['pos'], first['tris'])], .05))
    sheets = [(body, sculpt.tex, form, gloss)]
    r, rgb, gloss, form = page.dress(first, K, U, painter(Swatches(), car_coat.brass(body, sculpt.tex)), SIZE)
    sheets.append((r, relief.picture(r, rgb), form, gloss))
    print('stretch', r.surf.stretch(), flush=True)
    lods = [first] + [page.level(s, n, rays=r_)[0] for s, n, r_ in ((.40, BODY[1], 8), (.13, BODY[2], 6))]
    m = np.array([-1, 1, 1])
    marks = [('seat', 'body', SEAT), ('mate', 'body', SEAT * [-1, 1, 1]), ('hub', 'steering', WHEEL), ('column', 'body', WHEEL + COLUMN), ('headL', 'bonnet', (.363, 1.026, 1.512)), ('headR', 'bonnet', (-.363, 1.026, 1.512)),
             ('cowlL', 'body', (.540, 1.449, .650)), ('cowlR', 'body', (-.537, 1.445, .650)), ('tail', 'body', (.27, .957, -1.403)), ('tailR', 'body', np.array((.27, .957, -1.403)) * m), ('pipe', 'body', (-.31, .53, -1.43))]
    write(DEST, 'car', names, [b[1] for b in BONES], [b[2] for b in BONES], lods, sheets, marks)
    np.savez(BUILD / 'car_baked.npz', **{k: first[k] for k in ('pos', 'tris', 'uv', 'nrm', 'ao', 'bi', 'bw')}, page=np.concatenate([picture for _, picture, _, _ in sheets], 1))


if __name__ == '__main__':
    main(sys.argv[1:])
