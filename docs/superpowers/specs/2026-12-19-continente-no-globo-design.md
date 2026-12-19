# A continent picked on the first screen: design

Validated by the user on 2026-12-19, on the board "Next Country telas" (artboards 9 and 10, option
A). Option B, a fixed row of six continent icons over the draw button (artboard 11), was shown and
not chosen.

## Why

The user asked for a way to pick a continent on the first screen, "if I want to". Asked what the
pick should do, the answer was: only the globe. The draw keeps asking for its continent on its
own screen, as before.

## Goals

- One optional control on the first screen that turns the globe to a continent and makes it
  stand out.
- The same menu the list of countries already has, so there is one way to pick a continent.

## Non-goals

- The draw does not change: its button still opens "De onde vem o próximo país?", with nothing
  picked beforehand.
- The pick is not saved: the app opens on every continent.
- No zoom: the whole globe stays in view.

## What the user sees

A round globe button sits to the left of the list button, at the top right. It opens a menu:
"Todos os continentes" and the six continents, each with its silhouette, the current one checked.

Picking a continent closes the menu, turns the globe by the shorter way until the continent faces
the viewer, and dims every country outside it. Seen countries outside it stay amber, only darker.
The button turns amber while a continent is picked. Picking "Todos os continentes" brings the
other countries back; the globe stays turned where it is.

Everything else works as before with a continent picked: drag, zoom, touching any country (also
one outside the continent) and the draw. The dimming gives way while a country's card or the draw
is on the screen, and comes back with the first screen. On the way back the globe turns to the
picked continent again, so a country seen elsewhere does not leave only dimmed land in view.

When a continent is completed while another one is picked, the pick gives way: the globe turns to
the completed continent, which shines without being dimmed. Completing the picked continent keeps
the pick.

Tiny seen countries, drawn as dots, follow their continent: bright inside the picked one, dimmed
outside it.

A menu closes when an option is picked, when the screen is touched outside it, and on Android's
back.

## Approaches considered

1. **An overlay over the rest of the globe (chosen).** One more path per frame: the sphere's
   circle with the picked continent's countries cut out of it, filled with the sea's colour at
   partial opacity. The sea does not change, the land and the dots outside the continent fade,
   and only the picked continent's outlines are traced again.
2. Splitting the land and seen paths in two by continent: four fills in place of two and two more
   lists to keep in step with the reveal of the opening.
3. Zooming in on the continent: the user asked for the whole globe on this screen.

## Known limit

A country is one outline: French Guiana is drawn with France, so it stays lit with Europe and
dims with South America.
