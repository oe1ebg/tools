// The version rule of a replaceable list (callsign lists, place lists): the
// current version `gen`, one earlier version `prevGen` for "Rückgängig",
// nothing older. One owner, so the stores cannot disagree (#301).
//
// Pure, no imports: top-level names start with "generation" (the
// single-file bundles share one scope).

// The versions of a new list.
export function generationFirst() {
  return { gen: 1, prevGen: null };
}

// The versions after a replacement of `cur`. After an undo the newer
// version is the one in `prevGen`, so the new number is above both: the new
// records never mix with the version that was undone.
export function generationReplace(cur) {
  return { gen: Math.max(cur.gen, cur.prevGen ?? 0) + 1, prevGen: cur.gen };
}

// Whether a replacement of `cur` erases the stored record `rec`: all but
// the current version, also the version that was undone.
export function generationErase(cur, rec) {
  return rec.gen !== cur.gen;
}

// "Rückgängig" (and forward again): swaps the two versions; null when there
// is no earlier version.
export function generationSwap(cur) {
  return cur.prevGen == null ? null : { gen: cur.prevGen, prevGen: cur.gen };
}
