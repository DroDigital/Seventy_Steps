"""Fit an unrigged T-pose to the exported figure without moving a single game pivot."""
import numpy as np
import gloves


def ramp(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def middle(points):
    return np.percentile(points, [2,98], axis=0).mean(0)


class Fit:
    def __init__(self, rig, p, grip, player):
        self.joints = gloves.joints(rig) if player else rig["joints"]
        self.player = player
        self.rig = rig
        self.j = {b['name']: np.array(b['at']) for b in self.joints}
        self.names = list(self.j)
        for side in 'RL':
            self.names += [f'arm{side}~{i+1}' for i in range(rig['steps'])]
        x,y,z = p.T
        self.center = middle(x[(y > .54) & (y < .65)])
        self.arm = {}
        for side, sign in [('L',1), ('R',-1)]:
            distance = (x-self.center)*sign
            end = distance.max()
            wrist = end-grip
            sections = np.linspace(.15, wrist, 10)
            axis = np.array([middle(p[(abs(distance-d) < .012) & (y>.665) & (y<.93),1:]) for d in sections])
            if not np.isfinite(axis).all() or abs(axis[0,0] - .8) > .11 or end < .34:
                raise ValueError(f'Check {side} arm orientation and rest pose')
            self.arm[side] = (sections, axis)
        self.shoulder = np.mean([axis[0,0] for _,axis in self.arm.values()])
        self.back = middle(z[(y>.55) & (y<.65)])
        self.ankle = middle(abs(x[(y>.07) & (y<.13)]-self.center))
        self.heel = middle(z[(y>.07) & (y<.13)])

    def place(self, p, panel=None):
        x,y,z = p.T
        j = self.j
        x = x - self.center
        d = abs(x)
        h = j['body'][1]
        shoulder = j['armL'][1]
        neck = j['head'][1]
        top, bottom = self.rig['top'], self.rig['sole']
        sy = np.interp(y,[0,.25,.49,self.shoulder,1],[bottom,j['kneeL'][1],h,shoulder,top])
        width = 1.86
        feet = 1-ramp(.13,.41,y)
        sx = x*width + np.clip(x/.035,-1,1)*feet*(j['footL'][0]-self.ankle*width)
        sz = (z - self.back - feet*(self.heel-self.back))*1.78
        out = np.stack([sx,sy,sz],1)
        w = np.zeros((len(p),len(self.names)))
        def put(name, v):
            w[:,self.names.index(name)] += v
        upper = ramp(h-.07,h+.08,sy)
        skull = ramp(neck-.015,neck+.085,sy)
        if 'hat' in j:
            hat = ramp(neck+.195,neck+.255,sy)
            put('hat',hat)
            skull -= hat
        put('head', skull)
        put('torso',upper*(1-ramp(neck-.015,neck+.085,sy)))
        hip = ramp(h-.15,h+.005,sy)
        put('body',(1-upper)*hip)
        for side, sign in [('L',1), ('R',-1)]:
            share = ramp(-.038,.038,sign*sx)
            if panel is not None:
                share += (1-ramp(.399,.455,y))*((panel==sign)-share)
            leg = (1-hip)*(1-upper)*share
            knee = 1-ramp(-.075,.075,sy-j['knee'+side][1])
            boot = 1-ramp(-.005,.06,sy-j['foot'+side][1])
            tail = 'skirt1' if side=='L' else 'skirt0'
            cloth = np.zeros_like(y)
            if tail in j:
                cloth = ramp(.42,.55,sy)*ramp(.085,.14,abs(sz))*.6
                put(tail,leg*cloth)
            put('leg'+side,leg*(1-knee)*(1-cloth))
            put('knee'+side,leg*(knee-boot)*(1-cloth))
            put('foot'+side,leg*boot)
        # Loose clothing retains the existing animation pivots.
        for name, mask in [('scarf',ramp(.09,.13,sz)*(1-ramp(.02,.07,abs(sx-.065)))),
                           ('shawl',ramp(-.07,-.13,sz)*(1-ramp(.15,.23,d*width)))]:
            if name in j:
                take = mask*w[:,1]*ramp(h+.13,h+.30,sy)*(1-ramp(neck-.12,neck,sy))
                w[:,1] -= take
                put(name,take)

        for side, sign in [('L',1),('R',-1)]:
            sections, axis = self.arm[side]
            ay, az = [np.interp(d,sections,col) for col in axis.T]
            ax = abs(j['arm'+side][0])
            # Bend the outstretched sleeve down in the rest pose. Keep each fist rigid past the cuff.
            radial = np.hypot(y-ay,z-az)
            arm = ramp(.094,.151,sign*x)*(1-ramp(.062,.098,radial)*(1-ramp(.145,.168,d)))*ramp(.57,.68,y)
            wrist = sections[-1]
            pitch = np.clip((d-.126)/(wrist-.126),0,1)
            length = shoulder-j['hand'+side][1]
            along = pitch*length + 1.68*np.maximum(d-wrist,0)
            hand = ramp(length-.045,length+.002,along)
            elbow = ramp(-.063,.063,along-(shoulder-j['elbow'+side][1]))
            arm_pos = np.stack([sign*(ax+(y-ay)*1.68),shoulder-along,(z-az)*1.68+.012*hand],1)
            out += arm[:,None]*(arm_pos-out)
            # Swing-only helper joints unwind the yoke before the upper arm receives roll.
            swing = np.clip(arm*1.35,0,1)*self.rig['steps']
            mask = arm>0
            w[mask] = 0
            put('torso',np.maximum(1-swing,0)*mask)
            for i in range(1,self.rig['steps']+1):
                put(f'arm{side}~{i}',np.maximum(1-abs(swing-i),0)*(1-ramp(.74,1,arm)))
            put('arm'+side,ramp(.74,1,arm)*(1-elbow))
            put('elbow'+side,arm*(elbow-hand))
            put('hand'+side,arm*hand)
        if self.player:
            for side in "RL":
                gloves.place(side, p, out, w, self, ramp)
        # Correct the small loss at the soles and crown during voxelisation and collapse.
        out[:,1] += (bottom-out[:,1].min())*(1-ramp(.04,.14,y))
        out[:,1] += (top-out[:,1].max())*ramp(.87,.97,y)
        idx = np.argsort(-w,1)[:,:4]
        weight = np.take_along_axis(w,idx,1)
        assert np.isfinite(out).all() and (weight[:,0]>0).all() and weight.min()>=-1e-8
        weight /= weight.sum(1,keepdims=True)
        return out, idx, weight


def fit_investigator(pos, bi, bw, fit):
    """Relax the Studio T-pose in bind space, keeping the animation sockets fixed."""
    x, y, z = pos.T
    side = np.sign(x)
    # The source soles already splay by 22 and 18 degrees. Align them with the
    # ankle frames so the stance, toe roll and idle turn come from the pose.
    # Only the boots and shins turn, each about its own ankle: a coat's hem or
    # anything hung low near the middle is left where it is.
    for leg, toe in (('R', 22), ('L', -18)):
        bones = [fit.names.index('foot' + leg), fit.names.index('knee' + leg)]
        share = (np.isin(bi, bones) * bw).sum(1)
        mine = (share > .5) & (y < .30)
        ax, _, az = fit.j['foot' + leg]
        angle = np.deg2rad(toe) * ramp(.30, .11, y[mine])
        c, s = np.cos(angle), np.sin(angle)
        dx, dz = x[mine] - ax, z[mine] - az
        x[mine], z[mine] = ax + c*dx + s*dz, az + c*dz - s*dx

    # Lower the ridge beside the collar, round the sleeve cap and bring the
    # upper sleeve in. Fade out above the elbow so the cuff and glove still fit.
    width = abs(x)
    sleeve = ramp(.15, .26, width) * ramp(1.19, 1.43, y) * ramp(1.64, 1.54, y)
    ridge = ramp(.09, .16, width) * ramp(.28, .20, width) * ramp(1.43, 1.62, y) * ramp(1.72, 1.64, y)
    x -= side * .017 * sleeve
    y += .011 * sleeve * ramp(1.36, 1.53, y) - .032 * ridge
