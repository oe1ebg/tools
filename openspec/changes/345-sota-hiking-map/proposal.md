## Why

An operator who plans an activation wants to see marked hiking routes, paths and contour lines. sotl.as has the hiking map of Maptoolkit for this; SOTA Alerts has OpenTopoMap. Issue #345.

## What Changes

- **Fourth layer** "Hiking (Maptoolkit)" / "Wandern (Maptoolkit)". OpenTopoMap stays the default.
- The library for vector tiles is part of the bundle, and a browser loads it only when this layer is used.
- If the layer cannot be shown, the map shows OpenTopoMap and a warning.
- The logo of Maptoolkit and its credits are always visible with this layer.
- The two examples for servers permit the hosts of this layer, only for `sota-alerts/`.

Fixes #345.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sota-map`: "Three map layers" becomes "Four map layers"; "Credits of the map"; new "Logo of Maptoolkit" and "Hiking map not available".
- `sota-requests`: "Complete list of requests", "Map tiles"; new "Library of the hiking map".
- `network-policy`: "The examples for servers limit each page".

## Impact

- Tool: SOTA Alerts. `tools/shared/vendor/` gets MapLibre GL and its binding for Leaflet; no other tool loads them.
- The release tarball gets about 1.5 MB more (not compressed).
- A site that uses its own Content Security Policy must permit the new hosts, or the tool shows OpenTopoMap. The release notes say this.
- `deploy/**` changes, which the factory may not edit: build this in a local session.

Out of scope: the hiking map as the default, a winter map, 3D terrain, other tools with a map, a replacement of Leaflet.
