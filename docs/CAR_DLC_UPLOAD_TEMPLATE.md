# Seventy Steps — The Brassbound Motor Car (DLC Upload Template)

Copy-paste-ready store listing, asset manifest, and Steamworks / itch.io upload guide for the **Brassbound Motor Car** optional cosmetic mount DLC.

To regenerate all 1920 × 1080 screenshots and composited covers/capsules locally (into git-ignored `store/dlc-car/`):

```bash
npm run dev
node tools/dlc_car_art.mjs
```

---

## 1. Store Identity & Metadata

| Field | Value |
| --- | --- |
| **DLC Title (Steam)** | `Seventy Steps — The Brassbound Motor Car` |
| **DLC Title (itch.io)** | `The Brassbound Motor Car (Cosmetic Mount DLC)` |
| **Short Tagline (itch.io / Subtitle)** | `Drive a circa-1914 brass-era touring motorcar across Arkham and the dreaming lands. Cosmetic only.` |
| **Type / Classification** | Downloadable Content (Cosmetic Mount Appearance) |
| **Base Game Required** | `Seventy Steps` |
| **Suggested Price** | Set in Steamworks / itch.io only (no price is displayed inside the game UI) |
| **Gameplay Impact** | **None (100% cosmetic)** — the same speed, acceleration, braking and stamina as the included horse-drawn Chariot (`MOUNT_TRAVERSAL`). It steers like a car and takes the room a car takes; it is no faster. Unlocked by the same early quest (*The Borrowed Reins*). |
| **Tags (Steam / itch.io)** | `Cosmetic`, `Lovecraftian`, `Retro`, `Low Poly`, `Atmospheric`, `Open World`, `Souls-like`, `Horror`, `Singleplayer`, `1920s` |

---

## 2. Short Description (Steam: max 300 characters)

> Trade the reins for a circa-1914 touring motorcar in black enamel and aged brass, with glowing acetylene headlamps, wooden artillery wheels, working springs and steering, and the sound of a real vintage engine. Purely cosmetic: the same speed and stamina as the included chariot.

*(279 characters — fits comfortably inside Steam's 300-character limit.)*

---

## 3. Full Description — "About This Content" (Steam & itch.io)

### Markdown (itch.io / Docs)

**The Brassbound Motor Car** adds an optional circa-1914 brass-era touring automobile appearance for your mount in **Seventy Steps** — built in the game's retro-3D aesthetic to look, move, and sound like a period machine out of Arkham's foggy back roads.

#### What's Included
- **Circa-1914 touring coachwork:** black enamel over a tall brass radiator and louvred bonnet, sweeping wings and brass running boards, a brass-framed windscreen, buttoned oxblood-leather seats, a folded canvas hood, a brass bulb horn, a four-spoke steering wheel with its spark and throttle levers, and wooden artillery wheels in rubber tyres.
- **It moves like a machine:** each axle rides its own leaf springs over the ground you cross, the front wheels steer on their king pins, the wheels turn by the road they cover, and the body squats, dives, leans and shivers at idle. The driver's hands stay on the wheel. In local co-op (included in the base game) your companion sits beside you.
- **It lights and marks the world:** two acetylene headlamps throw their light down the road, small flames burn in the side lamps, and the ruby tail lamps brighten under braking. The tyres leave their pattern in snow, sand, mud and grass, and throw up whatever they cross.
- **A real vintage engine:** recordings of old motor cars for the engine, the gears, the brakes, the starting handle and the backfires, following your speed and throttle.

#### Purely Cosmetic — No Advantage, No Shortcut
- **The same journey:** The Brassbound Motor Car has the same speed, acceleration, braking and stamina use as the horse-drawn Chariot included in the base game. It steers like a car, and it is no faster.
- **Earned the same way:** Complete the early errand *The Borrowed Reins* to unlock mounts, then switch between the included Chariot and the Brassbound Motor Car at any Elder Sign's **Mounts** tab.
- **Itch.io installation:** Requires the full [Seventy Steps itch.io desktop game](https://digitaldro.itch.io/seventy-steps), v1.4.4 or later. Extract `Brassbound-Motor-Car.zip`, rest at any Elder Sign, open **Mounts → Import DLC** and select `brassbound-motor-car.seventysteps-dlc`. You can import offline. The archive includes a personal-use license.

---

### Steam BBCode Version (Ready to Paste into Steamworks)

```bbcode
[b]The Brassbound Motor Car[/b] adds an optional circa-1914 brass-era touring automobile appearance for your mount in [b]Seventy Steps[/b] — built in the game's retro-3D aesthetic to look, move, and sound like a period machine out of Arkham's foggy back roads.

[h2]What's Included[/h2]
[list]
[*][b]Circa-1914 touring coachwork:[/b] Black enamel over a tall brass radiator and louvred bonnet, sweeping wings and brass running boards, a brass-framed windscreen, buttoned oxblood-leather seats, a folded canvas hood, a brass bulb horn, a four-spoke steering wheel, and wooden artillery wheels in rubber tyres.
[*][b]It moves like a machine:[/b] Leaf springs that ride the ground you cross, front wheels that steer, a body that squats, dives and leans, and a driver whose hands stay on the wheel. In local co-op (included in the base game) your companion sits beside you.
[*][b]It lights and marks the world:[/b] Acetylene headlamps that light the road, flames in the side lamps, ruby tail lamps that brighten under braking, and tyre tracks in snow, sand, mud and grass.
[*][b]A real vintage engine:[/b] Recordings of old motor cars for the engine, gears, brakes, starting handle and backfires, following your speed and throttle.
[/list]

[h2]Purely Cosmetic — No Gameplay Advantage[/h2]
[list]
[*][b]The same journey:[/b] The same speed, acceleration, braking and stamina use as the horse-drawn Chariot included in the base game. It steers like a car, and it is no faster.
[*][b]Same early unlock:[/b] Complete [i]The Borrowed Reins[/i] to unlock mounts, then switch freely between the Chariot and the Brassbound Motor Car at any Elder Sign's [b]Mounts[/b] tab.
[*][b]No extra download:[/b] The appearance ships inside the base game; enabling this DLC unlocks it immediately through Steam.
[/list]
```

---

## 4. Languages, Content Notes & AI Disclosure

- **Languages:** Interface in English, German, French, and Spanish (matches base game; the DLC introduces no new spoken dialogue).
- **Content Notes:** Same rating/advisories as the base game (`Seventy Steps`). No additional violence, gore, or flashing effects beyond base-game settings (FX intensity cap remains respected).
- **AI-Generated Content Disclosure (Steam & itch.io)** (changed on 2026-12-23: the listing said "zero AI-generated assets", which is no longer true):
  - **The car's body began as an AI-generated model:** its coachwork and the picture it wears were generated with Tripo Studio, then cut and given its bones for the game (2026-12-27: no longer recoloured). Its wheels, axles, springs, steering and lamps, and all of its animation, are made in code written with the help of Claude (Anthropic).
  - **Its sounds are not AI-generated:** they are CC0 recordings of real vehicles, cut for the game (`public/audio/CREDITS.md`).
  - **Base game disclosure:** Keep aligned with `docs/STORE_PAGE.md`.

---

## 5. Store Asset Manifest (Generated into `store/dlc-car/`)

### Covers & Capsules (`store/dlc-car/covers/`)

| File | Dimensions | Target Slot |
| --- | --- | --- |
| `itch-cover-630x500.png` | 630 × 500 | itch.io Cover Image |
| `itch-social-1200x630.png` | 1200 × 630 | itch.io Social / Open Graph preview |
| `itch-wide-banner-2100x900.png` | 2100 × 900 | itch.io Page Header / Promo Banner (21:9) |
| `steam-header-460x215.png` | 460 × 215 | Steam DLC Header Capsule |
| `steam-main-616x353.png` | 616 × 353 | Steam DLC Main Capsule |
| `steam-small-231x87.png` | 231 × 87 | Steam DLC Small Capsule |
| `steam-vertical-374x448.png` | 374 × 448 | Steam DLC Vertical Capsule |
| `steam-library-600x900.png` | 600 × 900 | Steam DLC Library Capsule |

### 1920 × 1080 Screenshots (`store/dlc-car/screenshots/`)

All three are of the coach house (`?mounts`) with no one at the wheel (2026-12-23, as asked: the investigator's figure is being made anew).

| File | Dimensions | Recommended Store Caption |
| --- | --- | --- |
| `01-front-three-quarter.png` | 1920 × 1080 | *Black enamel and aged brass, wooden artillery wheels, and acetylene headlamps that light the road.* |
| `02-rear-three-quarter.png` | 1920 × 1080 | *The folded canvas hood, sweeping wings, and two ruby tail lamps that brighten under braking.* |
| `03-side-profile.png` | 1920 × 1080 | *A circa-1914 tourer in profile: buttoned oxblood seats, brass running board, and wheels that steer and ride on real springs.* |

---

## 6. Steamworks & Release Checklist

1. Create the DLC App under the `Seventy Steps` base App in Steamworks.
2. Upload the 5 Steam capsules (`460×215`, `616×353`, `231×87`, `374×448`, `600×900`) and the `1920×1080` screenshots above (Steam asks for at least five on a store page: two more are needed there).
3. Paste the **Short Description** and **BBCode About This Content** above, select languages & tags, and set regional pricing in Steamworks.
4. Configure the DLC as entitlement-only (no separate depot required; the assets ship in the base build and unlock when `apps.isSubscribedApp(id) && apps.isDlcInstalled(id)` both return `true`).
5. Record the live DLC App ID in `package.json` under `steam.automobileDlcAppId` (distinct from `steam.appId`), pack a Steam test build, and verify owned, unowned, disabled, offline, and refunded states via the Elder Sign **Mounts** tab.

## 7. itch.io Release Checklist

Use the [itch release checklist](RELEASE.md#brassbound-motor-car-for-itchio) to update the base game, upload the
buyer ZIP to the standalone paid listing, and test the download while the listing is in draft.
