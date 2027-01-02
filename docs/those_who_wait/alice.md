# Alice Keezar

`alice` · the university, the Commencement Theatre (`hub_theatre`) · sent by her son Wingate Peaslee (`peaslee`), from the first word with him on · quest `left_glove`, "The Left-Hand Glove" · data: `src/data/placePeople/alice.ts`

## 1. Who it is

*The Shadow out of Time* (text `sot`). “I married Alice Keezar of Haverhill in 1896” [sot], her husband says, and that they had three children. On a Thursday in May 1908 he fell down before his class, and at three the next morning his eyes opened. “From the moment of my strange waking my wife had regarded me with extreme horror and loathing, vowing that I was some utter alien usurping the body of her husband.” [sot] She was the only person in the tale who was right, and she was right on the first night.
“In 1910 she obtained a legal divorce, nor would she ever consent to see me even after my return to normalcy in 1913.” [sot] Two of the children went with her. The third, Wingate, eight years old, “held fast to a faith that my proper self would return” [sot], and when he was thirteen “the courts gave me his custody” [sot]. He sits on the quad of this game, reading.

**What she wants:** to be told whether the man who woke up in 1913 was her husband. He asked to see her, and she would not have it. She has never asked anybody. She asks everybody something else.

**The time.** 1928. She lives in Haverhill again, under her own name, and went to sleep there.

## 2. How it looks

The tale has not a word on her looks. What follows is ours, from the time and the town.

- Small, narrow and straight, about fifty-five. Her back does not touch the chair.
- A dark grey wool coat to the ankle, ten years out of fashion and well brushed; a small close hat with one steel pin; laced black shoes, side by side; grey gloves.
- Grey hair put up tight. A dry, narrow, attentive face with very clear eyes, which go to one's eyes, then to one's mouth, then to one's hands.
- **The handbag** on her knees, black, with a steel clasp, both hands on it. In it a man's left-hand glove, grey kid, the thumb mended.
- A plain folding chair of the college's, and an empty one beside it.

**One would draw:** a woman with her hat on, in a waiting room, where there is no room. One chair alone at the end of a great paved floor, and before it the half-ring of brick benches and the empty rostrum.
**The light:** a lantern at her foot; the two on the floor before her show her outline to whoever comes in from behind.

**As the body is made** (2026-12-29, `tools/people/bodies/alice.py`; the generator's body `alice_e`, its texture kept as it came): the coat ends below the knee, and under it is a black skirt to the ankle.
A coat to the ankle and one skirt under it were tried by length: once she sits, whatever is cut longer lies on the ground before her shoes, for the lap takes less of it than the hips did. So both shoes show,
side by side. Both hang from twelve columns of bones (`BODY_JOINTS.alice`), and she sits *in* them (`src/render/lapCloth.ts`): in front from the belt into the lap, along the thighs, over the knees and straight down;
behind, on the seat and over its edge. Her left eye had come brown with a white ring, and has the right one's now, mirrored. She has a round upturned felt hat and a grey tie. The chairs are 43 cm high (`waitingRoom.ts`, `CHAIR`), low enough for
somebody of her size to have both soles on the floor.

## 3. What it does

She waits as one waits for somebody else's train. An act of her own, about twenty seconds, sitting:

1. She looks at the rostrum. Her head is quite still.
2. The thumb of her right hand turns something on the ring finger of her left, through the glove. There is nothing there. She stops it.
3. She opens the clasp, looks in, and shuts it.
4. She draws both feet a little under the chair. (It is when a rat has run by. She does not look at it.)

**When somebody comes:** she turns the head first, then the shoulders, takes the handbag off the other chair, and looks at the hands.
**Spoken with:** her own hands lie flat on the bag and do not move. When she gives the glove, she smooths it out on the bag with two fingers before she lets it go.
**After the end:** with the glove gone, the clasp stays shut and the hands lie apart. If she has it back, one hand keeps the clasp.

**As it is made** (2026-12-29, `src/render/personActs/alice.ts`): the bag stands on the empty chair and keeps the place; somebody comes, and she takes it on her knees. After the end nobody's place is kept, and the bag stays with her: with the glove gone her hand lies a while on the empty seat, or smooths the coat over her knee; with the glove back her thumb goes over the clasp. All four standings are the same chair, so the change happens before one's eyes. The act brings the two folding chairs and the lantern itself (`waitingRoom.ts`, its group `site`): whoever builds the row of chairs in the theatre hides that group and puts theirs where it stood, the empty one 0.6 m to her left.

**Between those** (2027-01-02, `WAITS` in the same file): for ten and twenty seconds together she had sat like a picture of herself. Every seven or eight seconds now she looks somewhere for a while:
to the doorway by her right shoulder, at the chair beside her, at the bag; or her hand goes up and draws the collar together, for it is October and there is no roof. Her back, straight since
the lights went down, sinks in a third of a minute and is drawn up. Then the rostrum again, and quite still. The ring is turned over the bag too when that is on her knees, and she looks at her hand as it does it.

**Her son, two rows off** (2026-12-29, `src/data/sitsAway.ts`, `src/systems/sitsAway.ts`): once Wingate has the glove, he is found on a folding chair of the college's two rows before her and a little to one side, with his book and his back to
her: she has him before her eyes, and he need not know it. He stays until somebody has told her what the boy was asked for; from then on she says herself that he has been. It is one body, at one place: there while the investigator is within sixty
metres of that chair, on the quad for whoever goes to the quad, changed over only where neither chair can be seen, and not within a minute of his saying so. His own armchair, with its table, stands on the quad meanwhile, empty.
He is not to be spoken with in the theatre: he has no words written for it, and what he says on the quad is of having been there.

**What is heard:** the clasp. Her voice, small and clear in the open. The rats, below.

## 4. How it talks

Exact, tart, a schoolroom's English from an old mill town. She was called nervous by four doctors, and since then she weighs a word before she lets it out. She corrects by example. She does not say *amnesia*; she says *it* and *the other one*. She never says that she misses him. What gives her away is small and practical: a door that banged, a clean handkerchief in the brown suit, a scarf.
She is dry, never bitter about the boy.

## 5. What there is to do, and to decide

**To do:** ask her whether she is warm enough, and be asked something back: *Are you the same one who went to sleep?* Then carry a glove.

**To decide:** who sees it. The lodger never missed it, for he did not know that there was one; whoever went out that Thursday would.

| The glove goes | What happens | Afterwards |
|---|---|---|
| to **Nathaniel Peaslee**, in the camp at Pnakotus | he knows where he put it down, and what he called up the stairs | she hears it, and knows that he has been home for fifteen years. On the quad she has asked after him by his name |
| to **Wingate**, on the quad | he knows the right-hand one, and what the first thing was that his father asked him | she has it from her son, who had never told her. He goes over and sits two rows off |
| **back to her** | somebody says to her that she was right | she stops asking people. She will not know the rest |

No end of it is the Tall Man's.
**In the demo** Pnakotus is not there: the glove goes to Wingate or back to her, and nobody says her husband's first name.

## 6. What we filled in

- Everything of how she looks, and that she is here.
- The glove, the newel post, and what was called up the stairs.
- That the lodger could not manage a fork: the tale has “an odd amount of re-education in the use of my hands” [sot].
- That it asked the children for the day of the month, and wrote the answer down.
- That it was on the radio that she heard the saying. The rest is the tale's: a phrase of the stranger's, on its first night, which twenty years later “began to have an actual currency” [sot]. Twenty years later is this autumn.
- That he asked to see her. The tale only has that she would not consent to it.
- The brown suit, and the handkerchief.

## 7. What must not go wrong

- She is not mad and not a scold. She was right.
- Nobody may choose whether to *spare* her: the only question is whether a word goes from one to the other.
- Two ends out of three bring her something that hurts. No line says so.
- No foe of the place may see one who sits by her: she is eighteen metres from its guard.
- The demo must not hold the name of her husband, nor of the place where he is (`__DEMO__` in the data).
