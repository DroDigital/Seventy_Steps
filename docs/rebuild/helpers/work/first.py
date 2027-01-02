import json, sys
transcript, out = sys.argv[1:3]
calls, res = {}, {}
for line in open(transcript, encoding='utf8'):
    try: o = json.loads(line)
    except Exception: continue
    c = (o.get('message') or {}).get('content')
    if not isinstance(c, list): continue
    for b in c:
        if b.get('type') == 'tool_use' and b.get('name', '').endswith('text_to_model'):
            calls[b['input']['idempotency_key']] = b['input']
NE = ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont', 'black_wood']
M = [
 ('crate_harbour_a', 's7-prop-crate-a1', '01a2ce2c-a141-7d4a-ae11-61aacbae36f5', '01a2ce2e-228b-7adb-af49-0e0690787f37', 'an old pine shipping crate', [.9, .8, .8], 'width', ['set:crate', 'set:fh_crate'], None, True, None, '16649080d57ec89d7740f7078289eb6f8b2bade070a0dc49ddeda39b7fb53047', 'f20a661f990b4d0553a64e5a39a11ded41b951a87c7a558c3a936bd85a1e0517', '58 real parts; whole 187,536 triangles, foot at 0'),
 ('barrel_oak_a', 's7-prop-barrel-a1', '01a2ce37-99e6-753a-9f65-5dd23f45a65d', None, 'an old oak barrel, standing', [.68, .95, .68], 'height', ['set:barrel', 'set:ms_barrel', 'set:rn_barrel'], None, True, None, None, None, 'parts still to be made'),
 ('trunk_steamer_a', 's7-prop-trunk-a1', '01a2ce37-8e7f-7380-bdd5-4d74ef9261f0', None, 'an old steamer trunk of 1890', [1.0, .68, .58], 'width', ['set:fh_trunk'], None, True, {'lid': 'the low domed lid, hinged at the back'}, None, None, 'parts still to be made'),
 ('grave_slate_skull_a', 's7-prop-headstone-slate-a1', '01a2ce37-53e4-7a20-aa45-2ec1015c31bd', None, "a slate headstone of 1720 with a winged death's head", [.7, 1.1, .09], 'height', ['grave:round', 'set:gy_stone_4'], NE, False, None, None, None, ''),
 ('rock_granite_split_a', 's7-prop-boulder-granite-a1', '01a2ce37-beba-7d9b-ada8-942c07ebb5d0', None, 'a glacial boulder of grey granite, split by frost', [1.7, 1.5, 1.6], 'height', ['rock:boulder', 'rock:split', 'set:st_rock_3'], NE, False, None, None, None, ''),
 ('bookcase_walnut_a', 's7-prop-bookcase-a1', '01a2ce37-ca22-7611-b0d7-1072b8fa58e7', None, 'a tall walnut library bookcase, crowded', [1.1, 2.4, .42], 'height', ['hall:library'], None, False, None, None, None, ''),
 ('coffin_pine_a', 's7-prop-coffin-wood-a1', '01a2ce37-9113-780e-aa15-192339c495ef', None, 'an old six-sided pine coffin, closed', [.75, .5, 2.0], 'depth', ['set:coffin', 'set:gy_coffin_lid'], None, True, {'lid': 'the lid of two boards'}, None, None, 'parts still to be made'),
 ('column_gothic_a', 's7-prop-column-gothic-a1', '01a2ce37-790a-7581-9b46-34433bc852ea', None, 'a Gothic pier with four engaged shafts', [.9, 5.6, .9], 'height', ['hall:castle', 'hall:church'], None, False, None, None, None, ''),
 ('lamppost_gas_a', 's7-prop-lamppost-a1', '01a2ce37-71db-7c81-bd4a-219a68ed726a', None, 'a cast-iron gas street lamp of the 1890s', [.45, 3.4, .45], 'height', ['lamp'], NE, False, None, None, None, ''),
]
models = []
for i, key, model, parts, what, size, fit, uses, realms, breaks, moves, sha, psha, notes in M:
    c = calls[key]
    m = {'id': i, 'what': what, 'size': size, 'fit': fit, 'turn': 0, 'page': 1024, 'uses': uses}
    if realms: m['realms'] = realms
    m.update({'breaks': breaks, 'moves': moves, 'words': c['prompt_text'], 'not': c['negative_prompt'], 'model': model, 'parts': parts, 'takes': 1, 'made': '2026-12-31', 'sha256': sha, 'partsSha256': psha, 'notes': notes})
    models.append(m)
json.dump({'family': 'first', 'models': models}, open(out, 'w'), indent=2, ensure_ascii=False)
open(out, 'a').write('\n')
print(len(models))
