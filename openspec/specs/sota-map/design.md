# sota-map: decisions

## Context

The map is the main view. Operators use it on the desktop with a mouse and on a phone. Many markers can be near each other, and the map below has many colours.

## Decisions

### Four solid colours for the markers

A glow and an outline in addition to the colour were tried two times. Nobody saw them. Now each kind has its own solid colour, and the rare kinds are larger. The order is reference, pinned, own, other: there is one reference, but there can be many pins and own alerts, so the rare state wins.

The colours are from a checked palette, not chosen by eye. A check with simulated colour vision deficiencies compared all pairs, because each two markers can be side by side:

| Kind | Colour | Light theme | Dark theme | CSS |
| --- | --- | --- | --- | --- |
| other | blue | `#2a78d6` | `#3987e5` | `--pin-default` |
| own | green | `#008300` | `#008300` | `--own` |
| reference | yellow | `#eda100` | `#c98500` | `--route` |
| pinned | magenta | `#e87ba4` | `#d55181` | `--candidate` |

- The first pair, violet and blue, failed in the dark theme (ΔE 1.9 with protanopia and 9.8 with normal vision, and the limits are 6 and 15).
- Violet, aqua, orange and red each fail against blue, green or yellow in at least one theme. So this set is the only one of the palette with eight colours that passes.
- Yellow is the reference, because it is easier to see than magenta, and there is only one.
- Two warnings stay. Yellow and magenta have little contrast to a flat light ground. The white outline of the marker helps. Green and yellow are near each other for some operators in the dark theme. The size of the reference and the popup help.
- `--pin-default` is not `--accent`: a change of the markers must not change the buttons.

### The popup opens with the pointer, a click keeps it

To compare many summits, a click for each one is too slow. The popup waits 0.2 s before it closes, so that the pointer can go into it. It does not move the map, because the map would jump while the pointer only passes over markers at the edge. A click says that the operator wants to read, so the popup stays.

### The card moves, the map stays

The cards were cut off at the edges of the map, and on a phone they were under its buttons (#403). Leaflet's answer is to pan the map until the card fits. A card also opens with the pointer, so the map would jump while the pointer only passes over the markers at the edge. The tool moves the card instead: above its marker, else below it, else beside it, and always inside the map. The card of a dot follows the same rule.

The tool measures the controls each time. Their size changes with touch (44 px), the layer (the logo of Maptoolkit) and the language (the credits wrap). Fixed areas for the controls, as in the prototype of #397, were wrong on touch. The rule is a pure function, so a test without a browser checks it.

Alternative: a card of our own, or a Bootstrap popover. Rejected: Leaflet's popup already has the pointer, click, keyboard and focus behaviour that this spec describes.

### The line has a white edge

One line in the colour of the reference disappears in the browns and greens of OpenTopoMap. A wider white line below it makes it visible on each layer.

### OpenTopoMap first, basemap.at for Austria

OpenTopoMap has contour lines and paths, which say more about a summit than a map of streets, and needs no key. basemap.at is the official map of Austria. It is free, needs no key and permits requests from other pages, but has only Austria. So it is a choice and not the default, and the tool does not ask it for tiles outside of Austria.

Alternative: MapTiler, which sotl.as used. Rejected: it needs a key in the public page, with a quota to look after.

### The hiking map of Maptoolkit as a fourth layer

The owner decided on 2026-12-26 (#345): the hiking map of Maptoolkit, the style of sotl.as, is a fourth layer, and OpenTopoMap stays the default. It needs no key and has no quota for a page like this one. Its tiles are vector tiles, which Leaflet cannot draw, so MapLibre GL draws this one layer inside Leaflet (`@maplibre/maplibre-gl-leaflet`). Markers, popups and the line stay as they are. The library (about 1.5 MB) is in the bundle under `tools/sota-alerts/vendor/maplibre-gl/`, because its worker follows the policy of its own address. The tool loads the library only when the layer is shown.

WebGL 1 is not sufficient: a shader of the style does not compile there. Without WebGL 2, or when the library or the style does not load, the map shows OpenTopoMap and a warning. The kept choice stays, so the next visit tries again. The free licence is for non-commercial projects with an OSI licence, has no promise of availability and can end with 90 days notice. Under this licence the logo and the credits must always be visible, and the map must not be printed or stored. The decisions and the trial are in `openspec/changes/archive/2026-12-26-345-sota-hiking-map/`.

Alternative: MapLibre GL for the whole map. Rejected: all of `map.js` would be new, and without WebGL 2 there would be no map at all.

### "All summits" from the bundled list, with limits

A wide view has tens of thousands of summits, too many for the browser from any source. So the dots stop at 10,000, and a note says what to do. Nothing would look like an error. There is no minimum zoom level (#397): the prototype measured the longest blocking task while the map moves at about 0.33 s at level 7 on a desktop, and at about 0.38 s at level 6 on a phone with a CPU slowed four times. The dots are smaller when zoomed out or when many are shown, so the density stays readable.

The dots have the colours that sotl.as uses for the points, because SOTA operators know them.

### The filters of the dots run before the limit

The filters for points, activations and this year (#344) act in the same step that selects the dots in view, before the limit of 10,000. A summit that a filter removes costs nothing to draw, so a strict filter shows dots where without it only the note is. The filters act only on the dots. Alerts, pins and the reference are not in the dots, and a filter for planning must not hide them.

The counts and dates come from the bundled list and are as old as its build. The panel shows the newest date in the list. A list from a build before #344 has no counts at all, and each summit would look like "never". So when no record has a count, the tool disables the filters for activations and this year, and they do not act.

### The last view wins

A fit to the alerts and the own location are for a visitor about whom the tool knows nothing. They must not replace a view that the operator chose. A shared link asks for a certain view, so it wins.

The map frames the markers only at a start without a kept view or with a shared link. Before, each action framed the map again, also a new pin or a filter, and the operator lost the place. A change of the dates keeps the view since #397, as "refresh alerts" does, because an operator who watches one region lost it at each date change.

### The location only after a click

Browsers advise against a question that nobody asked for, and Safari remembers a fast "no". So only the button asks. At the start the tool uses the location only if it is allowed already, and it does not wait for it.

### A link to sotl.as, not a copy of it

sotl.as has more data on summits. The button opens the same area there. The address `/map/coordinates/{lat},{lon}/{zoom}` is from its source code.

## Consequences

- There is no grouping of near markers. With tens to some hundreds of summits this works. With many more it must be looked at again.
- A change of the palette needs the check of all pairs again.
