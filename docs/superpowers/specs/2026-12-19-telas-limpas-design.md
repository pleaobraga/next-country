# Cleaner screens: design

Validated by the user on 2026-12-19, on the board "Next Country telas" (artboards 1 and 5 to 8).
Changed the same day, after the user saw it on the emulator: the whole globe fits on the first
screen instead of passing its sides.

## Why

The first screen had too much on it: the app name, the count of seen countries, a legend, the
progress by continent and a tab bar all competed with the globe. The user asked for something
cleaner, then for icons with menus in place of rows of text controls on the list.

## Goals

- The first screen is the globe and nothing else that is not an action.
- One list screen in place of the Países and Vistos tabs.
- The progress (total and six continents) lives only where the seen countries are listed.

## Non-goals

- The country card, the continent picker of the draw and the draw's result do not change.
- No new data, no schema change.

## Anti-goals

- Text controls coming back as rows over the list (a segmented switch, a row of continent chips).
- Any permanent text on the first screen besides the app name (the user asked for the name back
  after seeing the screen without it).

## What the user sees

**First screen.** The whole globe, almost as wide as the screen, centred
in the room above the draw button. A round list button at the top right. "Sortear próximo país"
at the bottom. The app name at the top left, on the line of the list button. No magnifier, no count, no legend, no continents, no tab bar. Touch,
drag, double tap and the draw work as before. Both buttons fade out while a card or the draw is
on the screen. The notice of a completed continent still shows at the top for a few seconds.

**List.** Opened by the list button; Android's back closes it. One row at the top: a back arrow,
the search field, and two square icon buttons.

- The filter button opens a menu: "Todos os países" (list icon) and "Só os vistos" (checked
  circle icon). The button turns amber while "Só os vistos" is on.
- The globe button opens a menu: "Todos os continentes" (globe icon) and the six continents, each
  with its silhouette. The button turns amber while a continent is chosen.
- A menu closes when an option is chosen, when the screen is touched outside it, and on back.

With "Todos os países": "195 PAÍSES · ORDEM ALFABÉTICA" and the countries in alphabetical order;
a seen one has an amber check and a calendar icon with the short date ("20 set").

With "Só os vistos": the total in large figures with its bar, "POR CONTINENTE" with one line per
continent (silhouette, name, bar, "3 de 54"), then "MAIS RECENTES PRIMEIRO" and the seen
countries, the latest first. All of it scrolls with the list. While something is typed in the
search the progress gives way to the results.

Touching a country closes the list and flies the globe to it.

## Approaches considered

1. **A plain stack (chosen).** The tabs go; three routes are stacked (globe, list, continent
   picker). The list of countries absorbs the list of seen ones, and the globe works out its room
   from the screen instead of measuring a layout.
2. A list as a sheet over the globe: a search with a keyboard inside a draggable sheet fights the
   globe's gestures.
3. Keeping the tabs and hiding the bar: dead code and a route with no way in.

## Left to the builder

- Menus are an overlay inside the list screen, not a system dialog.
- The continent silhouettes are generated from the same outlines the globe uses.
