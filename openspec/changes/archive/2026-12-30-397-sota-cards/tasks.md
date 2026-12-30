## 1. SOTA Alerts

- [x] 1.1 `js/card-place.js`: `placeCard()` and `cardMaxSize()`, pure, with the Node tests "card place: …"
- [x] 1.2 `js/map.js`: one set of options for the cards of the markers and of the dots (`CARD`, no pan), and `positionCard()` at the level of the map, which measures the controls
- [x] 1.3 `js/format.js`: `cardTimePair()` beside `timeDisplayPair()`, on the same zone labels, with the Node test "card time: …"
- [x] 1.4 `js/view.js`: the new order of a card, the links on one line, the buttons without a break inside, the time of each alert with the other zone below
- [x] 1.5 `style.css`: the width of a card, the scroll inside, and the underlined links of the credits
- [x] 1.6 `js/app.js`: "share" closes on the operator's input on the map, not on `movestart`
- [x] 1.7 The README of the tool and the design of `sota-map`

## 2. Tests

- [x] 2.1 "Marker at the top edge", "Marker in a corner of a phone", "Below its marker": "cards: at the corners, the edges and the centre of the map, …" at 1400, 390 and 320 px, in all projects
- [x] 2.2 "Pointer at the edge": "cards: the pointer on a pin at the edge …"
- [x] 2.3 "Many alerts on a phone": the 320 px case of "cards: at the corners, …"
- [x] 2.4 The card of a dot: "cards: the card of a dot in a corner …"
- [x] 2.5 "Order", "The same alert in the two places", "Another day in the other zone", "Local time selected": "cards in Vienna › cards: the order of the parts; …" and "the card in German: …"
- [x] 2.6 "German buttons": "the card in German: …"
- [x] 2.7 "Dark theme" (links in the credits): axe-core with a card open and the credits, in light, dark and forced colours
- [x] 2.8 "The alerts come in": "groups: \"share\" stays open while the map frames the alerts that come in" (fails on the code before the change)
- [x] 2.9 "Zoom from the keyboard": "groups: \"share\" is a menu over the map; …"
- [x] 2.10 Reflow at 320 px and at 200 % with a card open, in English and German: "cards: reflow at … px with a card open, …"

## 3. Checks

- [x] 3.1 `just test`, `just stage`, `just vnu`
- [x] 3.2 `tests/e2e/sota-alerts.spec.mjs` and `tests/e2e/sota-i18n.spec.mjs` in the desktop and mobile projects, through the Playwright server
- [x] 3.3 `just spec-validate`, then archive the change
