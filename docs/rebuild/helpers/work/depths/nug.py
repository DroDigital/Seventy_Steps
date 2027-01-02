from plan import *
SOLID='solid'
CX,CN,CY=62,-32,32
def N(pts): return [(CX+x,CN+z) for x,z in pts]
def U(o,i,g): # a square ring about the heart, open for the spine of stairs on the road's side
    if i>g: return [(-o,-o),(o,-o),(o,o),(g,o),(g,i),(i,i),(i,-i),(-i,-i),(-i,i),(-g,i),(-g,o),(-o,o)]
    return [(-o,-o),(o,-o),(o,o),(g,o),(g,-g),(-g,-g),(-g,o),(-o,o)]
trench=rect(59.8,10,64.2,25.4)
def sq(h): return rect(CX-h,CY-h,CX+h,CY+h)
def ledge(o,y,name): return named(floor(sq(o).difference(sq(o-3.6)).difference(trench),y,SOLID),name)
ch=[
 Ch('litany_way','court',(17,0,0),('poly',[(.5,-6.5),(20,-8),(34,-9.4),(34,9.4),(20,8),(.5,6.5)]),12,('sky',)),
 Ch('mounts','court',(18,0,-22),('poly',[(6,-11),(18,-10.5),(31,-12),(33,-22),(27,-33),(12,-35),(4,-26)]),8,('sky',)),
 Ch('causeway','court',(61.6,0,0),('rect',18.8,52.8),16,('sky',),turn=90),
 Ch('nug_foot','hall',(CX,0,CN),('poly',N(U(17,7,4.9))),5.4,('corbel',1.6)),
 Ch('stair_first','stair',(CX+2.6,0,CN+10.3),('rect',2.4,13.8),11.4,('flat',),decks=[flight((CX+2.6,CN+15.6),(CX+2.6,CN+4.6),0,8.4,2.4),floor(rect(CX+1.4,CN+3.4,CX+3.8,CN+4.6),8.4,SOLID)]),
 Ch('nug_waist','hall',(CX,8.4,CN),('poly',N(U(11.8,4.9,4.9))),2.8,('corbel',.8)),
 Ch('stair_second','stair',(CX-2.6,8.4,CN+7.8),('rect',2.4,8.8),7.4,('flat',),decks=[flight((CX-2.6,CN+10.6),(CX-2.6,CN+4.6),8.4,13,2.4),floor(rect(CX-3.8,CN+3.4,CX-1.4,CN+4.6),13,SOLID)]),
 Ch('nug_head','hall',(CX,13,CN),('poly',N(U(8.6,4.9,4.9))),3.4,('corbel',2.4)),
 Ch('heart','shaft',(CX,-21,CN),('round',2.4),45,('flat',),decks=[named(lift((CX,CN),1.7,(-21,13,21)),'the heart'),ring(.68,13),ring(.68,21)]),
 Ch('nug_crown','court',(CX,21,CN),('poly',N([(-6.6,-6.6),(-3.5,-6.6),(-3.5,3.5),(3.5,3.5),(3.5,-6.6),(6.6,-6.6),(6.6,6.6),(-6.6,6.6)])),10,('sky',)),
 Ch('channel','passage',(CX,-21,-19.7),('rect',5.2,17.4),4.2,('barrel',1.2)),
 Ch('font','hall',(CX,-21,0),('oval',22,17),6,('dome',5.6)),
 Ch('yeb','court',(CX,-21,CY),('rect',42,42),28,('sky',),decks=[
   ledge(21,-4.2,'the fourth ledge'),ledge(17.4,-8.4,'the third ledge'),ledge(13.8,-12.6,'the second ledge'),ledge(10.2,-16.8,'the first ledge'),
   flight((56.3,34),(56.3,28.4),-21,-16.8,1.8),floor(rect(55.4,26.8,57.2,28.4),-16.8,SOLID),
   flight((59.6,41.3),(65.2,41.3),-16.8,-12.6,1.8),floor(rect(65.2,40.4,66.8,42.2),-12.6,SOLID),
   flight((74.9,36),(74.9,30.4),-12.6,-8.4,1.8),floor(rect(74,28.8,75.8,30.4),-8.4,SOLID),
   flight((78.5,26.4),(78.5,20.8),-8.4,-4.2,1.8),floor(rect(77.6,19.2,79.4,20.8),-4.2,SOLID),
   flight((82.1,30),(82.1,24.4),-4.2,0,1.8),floor(rect(81.2,21,83,24.4),0,SOLID)]),
 Ch('robing','hall',(32.8,-4.2,32),('rect',13.6,24),3,('flat',)),
 Ch('forecourt','court',(106,0,0),('poly',[(90.4,-10),(118,-14),(125.3,-10),(125.3,10),(116,16),(104,26),(84.4,26),(84.4,19),(90.4,14)]),12,('sky',)),
]
ways=[
 Way('litany_way',None,(0,0),0,6,8,'trapezoid',note='two pylons that lean until they touch'),
 Way('litany_way','mounts',(18,-9.1),0,3.6,4,'trapezoid'),
 Way('litany_way','causeway',(34.6,0),0,9,10,'trapezoid',note='the grove gives out; the road goes on between the two'),
 Way('causeway','yeb',(50,10.2),.9,12,5,'broken','balcony',note='a parapet at the edge of the pit'),
 Way('causeway','yeb',(74,10.2),.9,12,5,'broken','balcony',note='the same, east of the slot'),
 Way('causeway','nug_foot',(54,-12.2),0,2,4.4,'trapezoid',note="beside the foot of the rib"),
 Way('nug_foot','stair_first',(CX+4.35,CN+16.3),0,1.4,2.6,'trapezoid'),
 Way('stair_first','nug_waist',(CX+4.35,CN+4),8.4,1.1,2.4,'trapezoid'),
 Way('nug_waist','stair_second',(CX-4.35,CN+11.3),8.4,1.2,2.4,'trapezoid'),
 Way('stair_second','nug_head',(CX-4.35,CN+4),13,1.1,2.4,'trapezoid'),
 Way('nug_head','heart',(CX,CN-3.7),13,1.8,2.6,'trapezoid'),
 Way('nug_head','causeway',(CX,CN+8.6),13,1.1,1.1,kind='window') if False else Way('nug_head',None,(CX+8.9,CN-2),14.2,.5,2.2,kind='window',note='a slit through the last tier, east: the gate'),
 Way('heart','nug_crown',(CX,CN+2.95),21,1.8,2.6,'trapezoid'),
 Way('heart','channel',(CX,-29),-21,2.6,3,'round'),
 Way('channel','font',(CX,-9.7),-21,4,4,'round'),
 Way('font','yeb',(CX,9.7),-21,4.2,5.4,'trapezoid',note='out into the slot, its walls 21 m high'),
 Way('yeb','robing',(40.3,32),-4.2,2.4,2.4,'trapezoid'),
 Way('yeb','forecourt',(83.7,22.7),0,2.4,4,'trapezoid'),
 Way('causeway','forecourt',(89.2,0),0,8,8,'trapezoid','shortcut',leaf='two leaves of black stone that meet in one slit, and are drawn from the farther side',side='forecourt'),
 Way('forecourt',None,(126,0),0,8,8,note="the arena's own gate"),
]
P=Plan('nug',ch,ways,limits=(-1,-130,127,54))
FOES=[
 ('litany_way','kn_yan_dweller',26,4.6,0,"reads the next line of the litany with a finger, and when it has come to the end goes back"),
 ('mounts','gyaa_yothn',14,-27,0,"tethered by the horn"),
 ('mounts','gyaa_yothn',26,-20,0,"tethered; lies down and gets up"),
 ('mounts','ym_bhi',19,-31,0,"the groom, sweeping what is swept"),
 ('nug_foot','kn_yan_dweller',49,-46,0,"stands with its face to the inner wall, one of a row that is no longer there"),
 ('nug_foot','ym_bhi',62,-44,0,"holds up a censer; it has held it up a long time"),
 ('nug_foot','kn_yan_dweller',74.6,-24,0,"by the stair's foot, unmasked, and turns away its face before it comes"),
 ('nug_waist','kn_yan_dweller',70,-38,8.4,"in the ring of worn places, in its own"),
 ('nug_waist','kn_yan_dweller',53,-40,8.4,"opposite, in its own"),
 ('nug_crown','kn_yan_dweller',57.4,-28,21,"the keeper of the fire, looking across into the pit"),
 ('channel','formless_spawn',61,-20,-21,"lies in the western gutter like what runs there"),
 ('font','formless_spawn',68,-1.5,-21,"in the font's overflow, where it is neither the one's nor the other's"),
 ('font','ym_bhi',56,3,-21,"ladles from the one stream into the other"),
 ('yeb','ym_bhi',63,33,-21,"in the mist at the bottom, on its knees; only the shoulders show"),
 ('yeb','kn_yan_dweller',72,44,-12.6,"on the second ledge, going round, masked"),
 ('yeb','kn_yan_dweller',46.4,28,-8.4,"on the third, across the pit: it begins to walk round toward one when one is seen"),
 ('robing','kn_yan_dweller',30,38,-4.2,"folds what is folded"),
]
FINDS=[
 ('litany_way',"the page A Priest's Reckoning of the Pit",30.6,-6.6,0,"at the foot of the last stele, under a stone"),
 ('mounts','a box of cartridges',7.4,-26,0,"in a saddle-cloth of outer-world make"),
 ('nug_foot','an Echo casket',47.4,-17.4,0,"in the west arm's far corner, behind the last pair of columns, where one passes it on the way in"),
 ('nug_crown','an Echo casket',67.4,-37.4,21,"behind the fire-house, on the narrow side"),
 ('font','a box of cartridges',52.6,-1,-21,"on the ledge behind the font"),
 ('robing','an Echo casket',27.6,42.6,-4.2,"under the last pile of the last row, which is not a pile of fifty"),
 ('yeb','an Echo casket',57.4,37.4,-21,"at the bottom, in the mist: one finds it by treading on it"),
]
THINGS=[
 ('litany_way','pylon_leaning',2.6,-5,0,'and its twin'),
 ('litany_way','stele_litany',9,-5.6,0,'five a side, eleven words to each'),
 ('litany_way','tree_knyan_evergreen',24,-7.6,0,'the grove, behind the steles on both sides'),
 ('mounts','post_tether',14,-25,0,'nine in a double row'),
 ('mounts','rack_caparison',25,-29,0,'three'),
 ('causeway','stele_litany',40,-8,0,'the last pair, blank'),
 ('causeway','lamp_slit',46,7.6,0,'red along the pit, six; blue along the pyramid, six'),
 ('nug_foot','column_twins',62,-43,0,'eleven, a row down the middle of the ring'),
 ('nug_foot','relief_effaced',46.2,-32,0,'eighteen, all round the outer wall'),
 ('nug_foot','censer_great',62,-46,0,"in the dead one's hands, its chain to the vault"),
 ('nug_waist','relief_effaced',73,-30,8.4,'nine'),
 ('nug_waist','lamp_slit',62,-42.6,8.4,'one in the middle of each side'),
 ('nug_head','instrument_voice',69.6,-30,13,'four: what the voices were given to help them'),
 ('heart','platform_heart',62,-32,-21,'the platform itself'),
 ('nug_crown','bowl_fire_slit',62,-26.6,21,"at the south edge over the rib's head"),
 ('channel','gutter_mouth',60.2,-26.6,-21,'where the runnels of the temple come together'),
 ('font','font_twins',62,0,-21,'in the middle'),
 ('font','image_twins',62,-6.6,-21,'over the way in, so that one has passed beneath it before one sees it'),
 ('yeb','bracket_ledge',55.6,44,-12.6,'under every ledge, forty-four'),
 ('yeb','lamp_slit',46,40,-8.4,'red, on the corners of the ledges, the lowest four drowned in mist'),
 ('yeb','gutter_mouth',59.9,24.4,-21,'in the slot'),
 ('robing','garments_fifty',30,24,-4.2,'eight rows, each of fifty'),
 ('robing','rack_masks',38.6,30,-4.2,'four along the walls, half the pegs bare'),
 ('robing','cross_scratched',26.6,40,-4.2,'low on the wall behind the last row'),
 ('forecourt','lamp_slit',122,-7,0,'one blue on the north of the gate, one red on the south'),
 ('forecourt','statue_mounted_absent',110,14,0,'a mounting block, its steps worn, nobody to mount'),
]
if __name__=='__main__': report(P,targets=('nug_crown','font','forecourt','robing'))
