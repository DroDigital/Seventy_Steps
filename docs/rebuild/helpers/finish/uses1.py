import glob, json
S='$S/wt/finish/tools/props/sources/'
EARTH=['hub','arkham','dunwich','innsmouth','providence','vermont','black_wood']
SET={
 # built
 'column_doric_a': dict(uses=['pillar:round@hub,providence,innsmouth,dreamlands,pale_lattice,cloud_summit'], realms=None),
 'column_doric_broken_a': dict(uses=['pillar:round@earth,dreamlands,pale_lattice,cloud_summit,mountains','pillar:drums@earth,cloud_summit,mountains','ruin:column@earth,dreamlands,pale_lattice,cloud_summit','set:pd_pillar_broken']),
 'column_ionic_a': dict(uses=['pillar:round@dreamlands','set:hs_col_mid','porticoes'], realms=None),
 'column_serpent_a': dict(uses=['pillar:round@kn_yan','pillar:square@kn_yan','pillar:drums@kn_yan','ruin:colonnade@kn_yan','ruin:column@kn_yan']),
 'column_cyclopean_a': dict(uses=['pillar:drums@rlyeh,piping_dark,pnakotus','pillar:round@piping_dark,rlyeh','ruin:colonnade@rlyeh','ruin:column@rlyeh']),
 'column_basalt_a': dict(uses=['pillar:square','ruin:colonnade@pnakotus,yuggoth,beyond,piping_dark,court_centre,slumber_stairs','ruin:column@pnakotus,yuggoth,beyond,piping_dark,court_centre,slumber_stairs']),
 'column_onyx_a': dict(uses=['pillar:round@spheres,dreamlands,court_centre','pillar:drums@slumber_stairs','ruin:colonnade@spheres','ruin:column@spheres']),
 'ruin_wall_a': dict(uses=['ruin:wall@earth,dreamlands','ruin:gable','set:rn_wall_broken']),
 'ruin_gable_a': dict(what='the open frame of a small burnt wooden house: charred studs, a few clapboards, a board roof, the attic window', uses=['place:burnt_house']),
 'ruin_arch_gothic_a': dict(uses=['ruin:arch@earth,dreamlands','set:rn_arch_goth']),
 'ruin_arch_round_a': dict(uses=['ruin:arch@dreamlands,kn_yan,pale_lattice,cloud_summit'], what='a free-standing round arch of pale stone, a carved face on one springer, its voussoirs slipping'),
 'ruin_colonnade_a': dict(uses=['ruin:colonnade@earth,dreamlands,pale_lattice,cloud_summit'], what='two columns left standing under one length of entablature'),
 'ruin_slabs_a': dict(uses=['ruin:slabs@!rlyeh']),
 'ruin_slabs_rlyeh_a': dict(uses=['ruin:slabs@rlyeh']),
 'column_drums_a': dict(uses=['ruin:drums@earth,dreamlands,pale_lattice,cloud_summit','set:pd_pillar_fallen']),
 'lamppost_dream_a': dict(uses=['lamp@dreamlands','set:lightpost']),
 'statue_robed_a': dict(uses=['set:statue_column']),
 'bench_stone_a': dict(uses=['set:bench']),
 # dead
 'grave_obelisk_a': dict(uses=['obelisk@earth,dreamlands','set:statue_obelisk']),
 'obelisk_basalt_a': dict(uses=['obelisk@!earth,dreamlands','set:px_obelisk_s','set:px_obelisk']),
 'cross_wood_a': dict(uses=['cross','set:cross_wood']),
 'cross_celtic_a': dict(uses=['cross']),
 'menhir_granite_a': dict(uses=['monolith:menhir','monolith:slab@mountains,cloud_summit,dunwich,black_wood','set:nt_menhir_a','set:nt_menhir_c']),
 'menhir_granite_b': dict(uses=['monolith:slab@earth,mountains,cloud_summit,pnakotus','set:nt_menhir_b','set:nt_menhir_d']),
 'trilith_a': dict(uses=['set:trilith','ruin:arch@rlyeh,pnakotus']),
 'monolith_black_a': dict(uses=['monolith:slab@yuggoth,beyond,spheres,court_centre,piping_dark,kn_yan,pnakotus,slumber_stairs'], realms=None),
 'monolith_black_b': dict(uses=['monolith:skew@!rlyeh','monolith:slab@yuggoth,beyond,spheres'], realms=None),
 'monolith_rlyeh_a': dict(uses=['monolith:skew','monolith:slab','set:rly_monolith'], realms=['rlyeh','innsmouth']),
 'monolith_pale_a': dict(uses=['monolith:slab'], realms=['dreamlands','pale_lattice']),
 'gate_iron_a': dict(uses=['set:iron_gate']),
 # land
 'rock_granite_fang_a': dict(realms=EARTH+['cloud_summit']),
 'rock_slate_shard_a': dict(realms=['mountains','cloud_summit']),
 'rock_slate_ledge_a': dict(realms=['mountains','cloud_summit']),
 'rock_basalt_shard_a': dict(realms=['yuggoth','beyond','court_centre','piping_dark','slumber_stairs']),
 'rock_basalt_columns_a': dict(realms=['yuggoth','piping_dark','rlyeh','kn_yan','court_centre','slumber_stairs']),
 'rock_pale_prisms_a': dict(uses=['rock:crystal','rock:columns@pale_lattice']),
 'rock_sandstone_worn_a': dict(uses=['rock:boulder','rock:cluster']),
 'rock_clinker_a': dict(uses=['rock:porous','rock:cluster']),
 'rock_sphere_a': dict(uses=['rock:orb','rock:cluster@spheres'], realms=['spheres','beyond','court_centre']),
 'rock_cavern_a': dict(realms=['kn_yan','slumber_stairs']),
 # yard
 'wall_slab_a': dict(uses=['wall:slab','ruin:wall@!earth,dreamlands','ruin:broken@!earth,dreamlands']),
 'wall_mortared_a': dict(uses=['wall:mortared','ruin:broken@earth,dreamlands']),
 'wall_tumbled_a': dict(uses=['wall:tumbled','ruin:broken@earth,dreamlands']),
 'rubble_fieldstone_a': dict(uses=['ruin:rubble@earth,dreamlands','set:tp_rubble_1','set:tp_rubble_2']),
 'rubble_ashlar_a': dict(uses=['ruin:rubble@!earth,dreamlands','ruin:drums@!earth,dreamlands,pale_lattice,cloud_summit','set:pd_debris']),
 # store
 'lamp_oil_a': dict(uses=['house:lamp','study:lamp']),
 'chandelier_iron_a': dict(uses=['hall:chandelier','set:pd_chandelier']),
 'candles_a': dict(uses=['set:candles']),
}
left=set(SET)
for f in sorted(glob.glob(S+'*.json')):
    d=json.load(open(f)); hit=False
    for m in d.get('models',[]):
        w=SET.get(m['id'])
        if not w: continue
        left.discard(m['id']); hit=True
        for k,v in w.items():
            if v is None: m.pop(k,None)
            else: m[k]=v
    if hit: open(f,'w',encoding='utf8').write(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
print('left',left)
