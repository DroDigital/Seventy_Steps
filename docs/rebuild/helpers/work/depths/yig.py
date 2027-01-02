from plan import *
SOLID='solid'
G=132
def lobes():
    L=[];R=[]
    z=.5
    for i in range(9):
        n=1.35+.15*i; w=2.1+.27*i
        L+= [(-n,z),(-w,z+1),(-w,z+2.4)]; R+=[(n,z),(w,z+1),(w,z+2.4)]; z+=3.3
    L.append((-2.9,z)); R.append((2.9,z))
    return R+L[::-1]
ov=Polygon([(46+7.6*math.sin(2*math.pi*i/32),68+45.7*math.cos(2*math.pi*i/32)) for i in range(32)]).difference(box(44,65.6,60,70.4))
BACK=[(round(x,2),round(z,2)) for x,z in list(ov.exterior.coords)[:-1]]
PENS=[(-14.2,90.6),(-14.4,90.6),(-14.4,84.6),(-18.2,84.6),(-18.2,90.6),(-19.3,90.6),(-19.3,84.6),(-23.1,84.6),(-23.1,90.6),(-24.2,90.6),(-24.2,84.6),(-28,84.6),(-28,90.6),(-28.2,90.6),
      (-28.2,94.6),(-28,94.6),(-28,100.6),(-24.2,100.6),(-24.2,94.6),(-23.1,94.6),(-23.1,100.6),(-19.3,100.6),(-19.3,94.6),(-18.2,94.6),(-18.2,100.6),(-14.4,100.6),(-14.4,94.6),(-14.2,94.6)]
ch=[
 Ch('rattle','passage',(0,0,15),('poly',lobes()),3.4,('corbel',2)),
 Ch('tail','passage',(5,0,43),('poly',[(2.8,31.4),(3.2,36.5),(6,41.5),(12.6,45.6),(15.4,53.7),(9.8,53.7),(8,49.6),(2,46.2),(-2,40),(-2.8,31.4)]),4,('barrel',2)),
 Ch('cabin','hall',(-8.5,-4.4,45),('rect',8.4,7.4),7,('beams',),decks=[named(floor(rect(-12.7,41.3,-4.3,48.7),0,holes=[rect(-12.6,46.9,-10.6,48.6)]),'the stone slab that is the floor'),named(ladder((-11.5,47.7),-4.4,0),'holds in the broken edge of the slab, beside the hearth')]),
 Ch('burrow','cave',(-8,-12,70),('cave',[(-10.6,50),(-6.4,50),(-7,56),(-8.6,61),(-6.6,66),(-2,70),(-1.5,77),(-3.6,82),(-2.4,89.9),(-6,89.9),(-7.6,82),(-13.5,78),(-15,70),(-14,62),(-12.6,55)]),9.6,('cave',.6),decks=[
   floor([(-10.6,50),(-6.4,50),(-6.55,51.6),(-10.9,51.6)],-4.4,SOLID), flight((-8.6,51.5),(-11.2,60.7),-4.4,-8.1,3,True), named(floor([(-13.9,60.5),(-8.4,60.5),(-8.4,62),(-13.9,62)],-8.1,SOLID),'a shelf'), flight((-11.2,61.9),(-9.4,71.4),-8.1,-12,3,True)]),
 Ch('drums','court',(12.6,0,63),('round',8.2),9,('sky',)),
 Ch('flank','stair',(29.5,0,63),('rect',3.4,15.4),15,('sky',),turn=90,decks=[flight((22.2,63),(36.3,63),0,10.6,3.4),floor(rect(36.3,61.3,37.2,64.7),10.6,SOLID)]),
 Ch('back','court',(46,10.6,68),('poly',BACK),12,('sky',)),
 Ch('hole','stair',(51.4,2.6,68),('rect',2.6,12.6),11.4,('flat',),turn=90,decks=[floor(rect(45.1,66.7,45.7,69.3),10.6,SOLID),flight((45.7,68),(56.1,68),10.6,2.6,2.6)]),
 Ch('winding','stair',(50,-12,83),('poly',[(54.9,70.4),(57.9,70.4),(57.9,82.4),(46.6,82.4),(46.6,96),(43.6,96),(43.6,79.4),(54.9,79.4)]),20.9,('flat',),decks=[
   floor(rect(54.9,70.4,57.9,71),2.6,SOLID),flight((56.4,71),(56.4,79.4),2.6,-3.7,3),named(floor(rect(54.9,79.4,57.9,82.4),-3.7,SOLID),'the first bend'),
   flight((54.9,80.9),(46.6,80.9),-3.7,-9.9,3),named(floor(rect(43.6,79.4,46.6,82.4),-9.9,SOLID),'the second bend'),flight((45.1,82.4),(45.1,85.3),-9.9,-12,3)]),
 Ch('crypt','hall',(30,-12,92.6),('round',12),5,('dome',5.5)),
 Ch('between','passage',(2,-12,92.6),('poly',[(16.8,87.6),(16.8,97.6),(11,97.6),(11,93.8),(-13,93.8),(-13,91.4),(11,91.4),(11,87.6)]),5,('barrel',1.4)),
 Ch('pens','hall',(-21.2,-12,92.6),('poly',PENS),3.4,('flat',)),
 Ch('sloughs','shaft',(-40.4,-12,96),('oval',20,24),21,('sky',),decks=[named(ring(2.2,0),'the rim, under the beams'),named(ladder((-32.4,88.4),-12,0),'the skinners\' holds')]),
 Ch('beat','hall',(-30.5,-20,121.5),('oval',26,22),12,('corbel',5.4),decks=[named(ring(2.6,-12),'the gallery of days'),named(flight((-38.6,114.6),(-38.6,125.4),-12,-20,2.6,under='open'),'down to the drum')]),
 Ch('gullet','stair',(-14.6,-12,116.2),('rect',2.8,19),16,('flat',),decks=[named(flight((-14.6,107.9),(-14.6,123.9),-12,0,2.8),'the gullet'),floor(rect(-16,123.9,-13.2,125.7),0,SOLID)]),
 Ch('jaw_yard','court',(0,0,119),('poly',[(-11.6,108),(11,108),(14,118),(12,129.3),(-11.8,129.3)]),9,('sky',)),
]
ways=[
 Way('rattle',None,(0,0),0,2.4,3,'round',note='the last button of the rattle, gone, and its socket open'),
 Way('rattle','tail',(0,30.8),0,4.6,4.2,'round'),
 Way('tail','cabin',(-2.4,43),0,1.6,2.3,leaf='a plank door of the Oklahoma sort, in a wall of ribs',note='a short neck'),
 Way('cabin','burrow',(-8.5,49.3),-4.4,3,2.4,'broken',note='under the slab'),
 Way('tail','drums',(12.6,54.2),0,4.4,4.4,'round'),
 Way('drums','flank',(21.3,63),0,3,4,'slab'),
 Way('flank','back',(37.8,63),10.6,3,4,'broken',note='a cleft in the brush'),
 Way('back','hole',(44.55,68),10.6,1.4,2.2,'broken',note='the opening "at least three feet square"'),
 Way('hole','winding',(56.4,69.85),2.6,2.4,2.8,'slab'),
 Way('winding','crypt',(42.8,92.6),-12,3,3.6,'round',note='"an arched opening"'),
 Way('crypt','between',(17.4,92.6),-12,7,4.8,'round',note='the second arch, the two images either side within it'),
 Way('burrow','between',(-4.2,90.65),-12,2.2,2.3,'broken','shortcut',leaf="the garrison's packages, shoved into its mouth and shored with a plank",side='between'),
 Way('between','pens',(-13.6,92.6),-12,2.2,2.6,leaf='a grey door with a small panel at the height of a tall man\'s eyes, open'),
 Way('pens','sloughs',(-29.3,92.6),-12,3,3,'round'),
 Way('sloughs',None,(-30.6,90),0,2.4,3,'slab','shortcut',leaf='a hurdle of ribs, tied on the inside',side='sloughs',note='out on the meadow by the Elder Sign'),
 Way('sloughs','beat',(-37,109.4),-12,3,3.2,'round'),
 Way('beat','gullet',(-18.2,113.4),-12,2.4,3,'round'),
 Way('gullet','jaw_yard',(-12.5,124.6),0,2.2,3,'round'),
 Way('jaw_yard',None,(-.3,107.4),0,3,3.6,'broken','shortcut',leaf='two ribs grown across it, that spring apart from within',side='jaw_yard',note='14 m from the Elder Sign'),
 Way('jaw_yard',None,(0,129.9),0,8,6,note="the arena's own gate, the jaw"),
]
P=Plan('yig',ch,ways,limits=(-54,-1,74,133),keep=[('sign knyan_serpents',0,94,8)])
FOES=[
 ('tail','child_of_yig',9.5,46,0,"lies along the third rib like another rib"),
 ('cabin','child_of_yig',-6,46.6,0,"coiled on the bed, in the shape of whoever lay there"),
 ('burrow','child_of_yig',-10,73.5,-12,"the brood's guard, across the gap between the two boulders"),
 ('burrow','child_of_yig',-5.6,84,-12,"asleep, digesting; may be stepped past"),
 ('drums','ym_bhi',15.8,68,0,"beats a tom-tom with both hands, headless, exactly in time"),
 ('drums','ym_bhi',8,59,0,"beats another; when the first falls it does not stop"),
 ('back','ym_bhi',47,34,10.6,"the night sentinel: a woman's body without a head, a torch of blue light in one hand, pacing the whole length and back, as it was told"),
 ('back','kn_yan_dweller',45,102,10.6,"the day sentinel, squatting among the brush at the south end till its turn comes; it comes when the torch falls"),
 ('crypt','ym_bhi',22,99,-12,"one of the garrison, padding from the images to the stair's arch and back"),
 ('crypt','ym_bhi',34,84,-12,"another, sitting on a crate marked for Binger"),
 ('crypt','kn_yan_dweller',27,86,-12,"a freeman worn so thin by coming and going that the wall shows through him"),
 ('pens','serpent_man',-16.4,98.6,-12,"the third on the left; it was a man named on the page in the cabin's drawer, and lies on its belly, and has learned to stand again"),
 ('pens','serpent_man',-26,87,-12,"the last on the right, behind an open door"),
 ('sloughs','serpent_man',-43,101,-12,"among the hanging skins, wearing one"),
 ('beat','kn_yan_dweller',-24,121.5,-20,"the keeper of the count, laying one black bead on a cord at every beat"),
 ('beat','serpent_man',-31,113.2,-12,"on the gallery, going round against the way one comes"),
]
FINDS=[
 ('cabin',"the page The Settler's Warning",-10.6,43.4,0,"in the drawer of the table: a page of a feed-store ledger"),
 ('cabin','a box of cartridges',-5,42,0,"on the shelf over the bed, with the flour"),
 ('burrow','an Echo casket',-13.2,71.4,-12,'between the two boulders, under what lies there'),
 ('back','a box of cartridges',46,27,10.6,"in a rotted knapsack: the hill has had other diggers"),
 ('crypt','an Echo casket',21.4,84.6,-12,"among the heaps of packages, in one that has not faded"),
 ('sloughs','an Echo casket',-49,97,0,'on the west rim, across the pit from the ladder'),
 ('beat','an Echo casket',-31,129,-20,"behind the drum, among the offered corn"),
]
THINGS=[
 ('rattle','rattle_ring',0,9,0,'nine, one round each lobe, each a little larger, each loose upon the next'),
 ('tail','rib_vertebra_arch',4,43,0,'eleven, a pace and a half apart'),
 ('tail','wagon_davis',11.4,50.6,0,'on its side against the ribs: the tail closed on it'),
 ('cabin','hearth_davis',-8.5,48.2,0,'in the south wall'),
 ('cabin','bed_davis',-5.6,46.4,0,'in the far corner'),
 ('cabin','table_plank_a',-10.6,43.2,0,'under the one window, an alarm clock on it'),
 ('cabin','chair_ladderback_a',-9.4,44,0,'overturned'),
 ('cabin','axe_a',-7.4,44.6,0,"on the slab, where Audrey dropped it"),
 ('burrow','boulders_brood',-12,69.6,-12,'the pair with the gap between'),
 ('drums','tomtom_great',14.8,66.6,0,'six in a ring'),
 ('drums','medicine_pole',12.6,63,0,'in the middle, and four smaller round the wall'),
 ('drums','corn_stook',6.6,66,0,'seven: the first of the harvest, given'),
 ('back','shrub_knyan',42,50,10.6,'dense everywhere but on one trodden line down the middle'),
 ('hole','torch_williams',55,67.2,3.3,'on the lowest step but one'),
 ('winding','relief_yig_narrative',45.1,88,-12,'fourteen panels down both walls, from the first bend to the last'),
 ('crypt','heap_packages',34,101,-12,'nine heaps, against the wall all round but at the two arches'),
 ('crypt','tools_a',28,103.4,-12,'the pick and the shovel, side by side, "leaning neatly"'),
 ('crypt','lamp_garrison',30,92.6,-12,'in the middle, on the floor, alight, blue'),
 ('between','idol_yig_niche',14,88.6,-12,'in the north niche'),
 ('between','idol_tulu_niche',14,96.6,-12,'in the south niche, glaring at the other'),
 ('pens','straw_den',-16.3,87,-12,'one in each of the six'),
 ('pens','chains_a',-21.2,85,-12,''),
 ('sloughs','slough_great',-40,96,-12,'the oldest, down the middle, its end lying on the floor in folds'),
 ('sloughs','slough_a',-45,92,-12,'forty and more, hung in rows by age, the newest to the south'),
 ('sloughs','beam_rib',-40,86,0,'nine across the pit\'s mouth'),
 ('beat','yig_calendar',-30.5,129.4,-20,'enthroned against the south wall, 15 m high'),
 ('beat','drum_day',-30.5,121.5,-20,'under the tail, set in the floor'),
 ('beat','tripod_basin_gold',-22.6,117.6,-20,'four about the drum'),
 ('beat','altar_hollow_gold',-24,126,-20,'the pyramidal altar with the hollow top'),
 ('beat','corn_stook',-35,127.6,-20,'and the corn of every year heaped behind'),
 ('gullet','rib_vertebra_arch',-14.6,116,-6,'seven, closer and closer'),
 ('jaw_yard','fang_shed',7,121,0,'three, lying where they dropped; each year he sheds them too'),
 ('jaw_yard','bones_ribcage_a',9.6,113,0,''),
 ('jaw_yard','tomtom_great',-8,112,0,'one, its skin split. The last thing that was tried'),
]
if __name__=='__main__': report(P,targets=('crypt','beat','jaw_yard','sloughs'))
