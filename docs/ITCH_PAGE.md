# The itch.io page

https://digitaldro.itch.io/seventy-steps. itch.io has no way to edit a page but its own forms, so the page is kept here and pasted there.
The screenshots, the cover and the logo are not part of this: they are `tools/itch_art.mjs`'s (docs/RELEASE.md).

## To change it

1. Change what stands in `packaging/itch-page/` (the table below).
2. `node tools/itch_page.mjs`, then open `store/itch/page/index.html`: a preview, a Copy button on every field in the order itch.io's forms
   ask for them, and the trailer and the pictures to save. The description takes four pictures, whose addresses only itch.io can give: the
   page says how to get them and puts them in.
3. `npx vitest run tests/itchPage.test.ts`: every number the page gives is held to the game's data, and the page to what itch.io lets through.
   When it fails after new content, the page is what is out of date.

| In `packaging/itch-page/` | What it is |
| --- | --- |
| `description.html`, `install.html` | the two texts, as itch.io's `<>` view takes them |
| `page.json` | tagline, tags, the uploads' names, metadata, theme, the trailer's words for YouTube, and where each picture goes |
| `fight.gif`, `mind.gif`, `world.gif`, `coop.gif` | the description's pictures, filmed in the game |
| `background.png` | the theme's background: the border of the title screen |
| `style.css`, `css-request.txt` | finer touches, for an account itch.io has let write CSS, and the request to be let |
| `kit.html`, `preview.html` | the templates of the page to paste from and of its preview |

## What itch.io lets through (its docs and staff, read 2026-12-25)

- The tagline: 120 characters. Tags: ten, its suggested ones first, no two that mean the same, none for what the metadata says already.
- The description: classes that begin with `custom-` and no others, no ids and so no links within the page, no scripts. Pictures: about 3 MB.
- A page once pasted as HTML is edited as HTML: the plain editor may drop what it does not know.
- Generated work is to be stated in the description as well as in the disclosure. The page names each tool and what it made, as the game's
  credits and `docs/STORE_PAGE.md` do: keep them the same.
- No picture may flash more than three times in a second (WCAG 2.3.1).

## The pictures and the trailer

`tools/itch_film.mjs` (its header has the commands) plays each shot in the real game with a small bot at the controller, which rolls out of
what is about to land and strikes back (and a second one at a companion's, for co-op), and cuts the GIFs. Whoever it plays neither tires nor
dies. A horror may be told which blow to strike and when (`cues`), so that it lands in the picture. The clock is the tool's, so the pictures
are smooth whatever draws them. The fights show no sanity distortion, as the screenshots do not; `mind.gif` is of nothing else.

`tools/itch_trailer.mjs` cuts the same shots into a trailer, `store/itch/page/trailer.mp4` with its thumbnail beside it (neither kept in
git), to Cthulhu's theme: its quiet opening, then its last climax, joined under a blow, with the shots changing on its beats and the
title's sign lit on its last one. The beats were measured, not heard. itch.io takes a trailer only as a YouTube or Vimeo link.
