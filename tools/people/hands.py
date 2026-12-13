"""Weight the wrist, forearm and digits after the final collapse, including the distant levels."""
import numpy as np
import s7m

# Thumb recesses measured on the near meshes, in wrist-local millimetres. See npcContacts.ts.
GRIPS = {
    'peaslee': ((11,-52,61),(-3,-54,67)),
    'gilman': ((17,-61,62),(-19,-74,46)),
    'morgan': ((5,-60,67),(-14,-69,63)),
    'kuranes': ((7,-58,51),(-11,-62,53)),
    'zadok': ((24,-44,83),(-20,-47,55)),
    'wilmarth': ((13,-66,61),(-14,-63,60)),
    'willett': ((-5,-67,73),(-9,-56,63)),
    'curtis': ((23,-59,71),(-24,-66,36)),
    'dyer': ((-1,-62,78),(-14,-50,70)),
    'nathaniel': ((12,-64,59),(-11,-61,45)),
    'zamacona': ((15,-62,58),(-17,-60,57)),
    'johansen': ((-4,-64,55),(0,-75,59)),
    'akeley': ((-19,-60,54),(5,-55,47)),
    'carter': ((6,-74,54),(8,-72,75)),
}


def ramp(a, b, d):
    t = np.clip((d-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def rig_hands(meta, blob, rig):
    """Add the same 17 joints per hand to both kinds of source.
    The investigator already has weighted open fingers from gloves.py. The others have
    curled knuckles with the fingertips touching the palm. Never move a bind vertex.
    """
    player = meta['id'] == 'investigator'
    old = meta['bones']
    base = len(rig['joints'])
    joints = old[:base]
    by_name = {b['name']: i for i,b in enumerate(joints)}
    existing = {b['name']: b for b in old[base:]}
    def add(name, parent, at):
        by_name[name] = len(joints)
        joints.append(dict(name=name, parent=by_name[parent], at=np.asarray(at).tolist()))

    for hand, side in enumerate('RL'):
        wrist = np.array(joints[by_name['hand'+side]]['at'])
        add('forearmRoll'+side, 'elbow'+side, wrist+[0,.125,0])
        add('palm'+side, 'hand'+side, wrist)
        sign = 1 if side == 'L' else -1
        if not player:
            center = np.array(GRIPS[meta['id']][hand])*.001
        add('thumbBase'+side, 'palm'+side, wrist+[-sign*.009,-.023,.026])
        for k, digit in enumerate(('index','middle','ring','little','thumb')):
            parent = ('thumbBase' if k==4 else 'palm') + side
            for i in range(2 if k==4 else 3):
                name = digit+side+str(i)
                if player:
                    at = existing[name]['at']
                elif k==4:
                    at = wrist + center + [[-.017*sign,.029,-.016],[-.016*sign,.018,.009]][i]
                else:
                    # Spread across the back of the fist. The knuckles curve under the thumb.
                    at = wrist + center + [sign*(.019-.015*i),[-.01,-.036,-.039][i],.014-.019*k+.009*i]
                add(name,parent,at)
                parent = name

    if player:
        # Helpers follow the original tracks. The waist and shoulder sockets never move.
        hip = joints[by_name['body']]['at'][1]
        add('spine', 'torso', [0, hip, 0])
        for i, side in enumerate('RL'):
            sign = 2*i - 1
            add('clavicle'+side, 'torso', [sign*.065, hip+.51, 0])
            for face, z in [('Front', .128), ('Back', -.128)]:
                chain = 'coat'+face+side
                add(chain, 'skirt'+str(i), [sign*.114, hip-.07, z])
                add(chain+'Hem', chain, [sign*.114, hip-.235, z])

    # Start with exactly the same bytes as the shipped material and geometry. Remap the
    # virtual shoulder slots as well as the real joints when inserting the new chains.
    data = bytearray(blob.bytes())
    for level, layout in enumerate(meta['lods']):
        lod = s7m.lod(meta,data,level)
        pos, bi, bw = lod['pos'], lod['bi'], lod['bw']
        weights = np.zeros((len(pos),len(joints)+rig['steps']*2))
        lookup = np.array([by_name[b['name']] for b in old]+list(range(len(joints),weights.shape[1])))
        np.add.at(weights,(np.arange(len(pos))[:,None],lookup[bi]),bw)
        for hand, side in enumerate('RL'):
            get = lambda word: weights[:,by_name[word+side]]
            delta = pos - joints[by_name['hand'+side]]['at']
            x,y,z = delta.T
            sleeve = get('elbow') * ramp(.22,.038,y)
            weights[:,by_name['elbow'+side]] -= sleeve
            weights[:,by_name['forearmRoll'+side]] += sleeve
            cuff = get('hand')*ramp(.035,-.013,y)
            weights[:,by_name['hand'+side]] -= cuff
            weights[:,by_name['palm'+side]] += cuff
            if player:
                thumb = weights[:,by_name['thumb'+side+'0']]
                share = thumb*ramp(-.063,-.018,y)*.66
                thumb -= share
                get('thumbBase')[:] += share
                continue
            sign = 1 if side == 'L' else -1
            dx,dy,dz = (delta - np.array(GRIPS[meta['id']][hand])*.001).T
            thumb = ramp(-.024,.018,dy)*ramp(-.035,.001,dz)
            # Blend between neighbouring rays on the connected surface of each curled fist.
            ray = np.clip((.026-dz)/.022,0,3)
            knuckle = cuff * ramp(-.008,-.049,y)
            for k, digit in enumerate(('index','middle','ring','little','thumb')):
                owner = knuckle * (thumb if k==4 else (1-thumb)*np.maximum(0,1-abs(ray-k)))
                if k==4:
                    depth = dz-.32*dy
                    stages = [(-.069,'thumbBase'+side),(-.019,'thumb'+side+'0'),(-.004,'thumb'+side+'1')]
                else:
                    depth = -.64*dy-.83*sign*dx
                    stages = [(-.035,digit+side+'0'),(.008,digit+side+'1'),(.043,digit+side+'2')]
                parent = by_name['palm'+side]
                for split,name in stages:
                    part = owner*ramp(split-.019,split+.019,depth)
                    weights[:,parent] -= part
                    parent = by_name[name]
                    weights[:,parent] += part
        if player:
            x,y,z = pos.T
            def transfer(parent, child, portion):
                source = weights[:,by_name[parent]]
                moved = source * portion
                source -= moved
                weights[:,by_name[child]] += moved
            transfer('torso', 'spine', ramp(hip+.49, hip+.06, y))
            for i, side in enumerate('RL'):
                transfer('torso', 'clavicle'+side,
                         ramp(.055,.185,x*(2*i-1))*ramp(hip+.39,hip+.56,y))
                # Partition the existing cloth influence. No skin from the legs
                # or accessories is transferred into the simulated chains.
                skirt = 'skirt'+str(i)
                for face, half in [('Front', z>=0), ('Back', z<0)]:
                    chain = 'coat'+face+side
                    transfer(skirt, chain, half*ramp(hip-.07,hip-.16,y))
                    transfer(chain, chain+'Hem', ramp(hip-.19,hip-.36,y))
        assert np.min(weights)>-1e-6 and np.allclose(weights.sum(1),1)
        bi = np.argsort(-weights,axis=1)[:,:4]
        bw = np.take_along_axis(weights,bi,axis=1)
        bw /= bw.sum(1,keepdims=True)
        for key, array in [('bi',bi),('bw',s7m.quantise_weights(bw)),('part',bi[:,0])]:
            start = layout[key]
            data[start:start+array.size] = array.astype(np.uint8).tobytes()
    meta['bones'] = joints
    if not player:
        meta['palms'] = GRIPS[meta['id']]
    out = s7m.Blob()
    out.add(np.frombuffer(data,np.uint8))
    return s7m.pack(meta,out)
