# The improvements of the test round: design

Validated by the user on 2026-12-25, on the page "Melhorias" of the board "Next Country telas", with
option A for the next country (item 1) and for the colour of the land (item 7).

## What the user sees

1. **The next country stays.** The country drawn is kept until it is marked or another one is drawn,
   also after the app closes. On the first screen it is a strip over the draw button (flag, "SEU
   PRÓXIMO PAÍS", name) and it is white on the globe. Touching the strip opens the result card
   again; its check marks the country.
2. **Marks in the list, and an undo.** The circle of a row marks or unmarks; the rest of the row
   opens the country. Every mark and unmark, anywhere, shows a notice with "Desfazer" for six
   seconds.
3. **Search by other names and by the capital.** "Holanda" finds Países Baixos, and the row says
   why ("também: Holanda", "capital: Honiara"). An X clears the search.
4. **The date can change.** Marking is still one touch, with today's date. The tag on the card has a
   pencil and opens a calendar without future days. The card says which year the population is from.
5. **The draw remembers the continent.** The last one picked comes picked, with "sua última
   escolha" under its name. The button reads "Sortear neste continente".
6. **First use.** While nothing is marked, a hint under the globe tells what to touch.
7. **Lighter land**, `#4A6187`: 2.5:1 over the sea, and the amber keeps 3.4:1 over it.
8. **Android's bars.** The button bar is dark, and a shade under the clock keeps it readable over
   amber countries.
9. **The list reopens where it was left**: search, filters and scroll. No screen changes.

## Decisions

- The next country and the last continent live in a new table, `preferencias` (key and text), through
  a new migration. The list's place lives in memory only: a new start of the app opens it clean.
- Marking the next country forgets it; undoing that mark brings it back. A draw that is closed while
  it spins keeps the previous next country.
- The last continent is remembered when the draw is asked for, not when a continent is touched.
- A draw asked for from the first screen does not land on the country the strip already shows.
- The globe starts facing the next country when there is one.
- A continent completed from the list is celebrated when the globe is back on the screen.
- "Desfazer" waits half a second, and the same country ignores a second mark or unmark for one second:
  see "Double taps" in `AGENTS.md`.
- The date picked is saved as noon of that day, or as now when it is today: the list of the seen
  sorts by it.

## Not included

The populations themselves stay the ones of Natural Earth.

## Added after the first use on the phone (2026-12-25)

The user missed a way to have the globe alone while a next country waits. Validated on the page
"Tirar o próximo país" of the same board, option A:

- The strip follows a finger that drags it sideways and leaves past 90 dp, or when thrown; a shorter
  drag brings it back. An X on the strip does the same, for who does not find the gesture.
- The country is not marked: it loses the white, goes back to the draw and can come out again. The
  notice says "Madagascar voltou para o sorteio", with "Desfazer".
- The strip's buttons wait half a second when it comes up: it takes the place of "Desfazer", and the
  second touch of a double tap would put it aside again.
