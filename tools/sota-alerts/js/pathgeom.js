// Path check: the geometry of the terrain profile chart and of the facts
// (line of sight, Fresnel zone, earth bulge). Pure. Heights in m, 4/3 earth radius.

const K = 4 / 3, R = 6371000;
const END_ZONE_M = 500; // ground this close to an end is not an obstacle

export const bulge = (d1M, d2M) => (d1M * d2M) / (2 * K * R);

export function fresnelRadius(fMhz, d1M, d2M){
  const lambda = 299792458 / (fMhz * 1e6);
  return d1M + d2M > 0 ? Math.sqrt((lambda * d1M * d2M) / (d1M + d2M)) : 0;
}

// elevations: ground heights, ends already raised to the known heights.
// hA, hB: antenna heights above ground. All heights of the result include the
// bulge. fresnelM is the lower edge of 60 % of the first Fresnel zone.
// -> { losFree, worst: { distanceM, heightM, clearanceM }, samples: [{ dM, groundM, losM, fresnelM, blocked }] }
// worst: the point with the least clearance to the line of sight; heightM is
// its ground height without bulge.
export function analyse({ elevations: e, stepM }, hA, hB, fMhz){
  const n = e.length, D = stepM * (n - 1);
  const yA = e[0] + hA, yB = e[n - 1] + hB;
  const samples = [];
  let worst = null;
  for (let i = 0; i < n; i++){
    const dM = stepM * i, losM = yA + ((yB - yA) * i) / (n - 1);
    const groundM = e[i] + bulge(dM, D - dM);
    const counts = dM >= END_ZONE_M && D - dM >= END_ZONE_M;
    samples.push({ dM, groundM, losM, fresnelM: losM - 0.6 * fresnelRadius(fMhz, dM, D - dM), blocked: counts && groundM > losM });
    if (counts && (!worst || losM - groundM < worst.clearanceM)) worst = { distanceM: dM, heightM: e[i], clearanceM: losM - groundM };
  }
  // a path shorter than 1 km has no point outside the end zones
  if (!worst) worst = { distanceM: D / 2, heightM: e[n >> 1], clearanceM: Infinity };
  return { losFree: worst.clearanceM >= 0, worst, samples };
}
