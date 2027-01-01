// Path check: from the path loss to a verdict for each mode. Pure.
// The needed signal is the thermal noise in 2500 Hz, the noise figure of
// the band and the SNR the mode needs in 2500 Hz.

export const BANDS = {
  '2m': { fMhz: 144.3, noiseFigureDb: 10 },
  '70cm': { fMhz: 432.2, noiseFigureDb: 7 },
  '23cm': { fMhz: 1296.2, noiseFigureDb: 6 },
};
// Order matters: the first three are the main modes. pol: 'h' horizontal, 'v' vertical.
export const MODES = [
  { mode: 'SSB', pol: 'h', snrDb: 6 },
  { mode: 'FM', pol: 'v', snrDb: 15 },
  { mode: 'CW', pol: 'h', snrDb: -10 },
  { mode: 'DV', pol: 'v', snrDb: 15 },
  { mode: 'FT8', pol: 'h', snrDb: -21 },
];

export const fsplDb = (distanceM, fMhz) => 32.44 + 20 * Math.log10(distanceM / 1000) + 20 * Math.log10(fMhz);

// ends: [{ powerW, gainDbi }, { powerW, gainDbi }]; the lower power sets the margin.
export function estimate({ band, lossH, lossV, ends }){
  const powerW = Math.min(ends[0].powerW, ends[1].powerW);
  const eirpDbm = 10 * Math.log10(powerW * 1000) + ends[0].gainDbi + ends[1].gainDbi;
  return {
    modes: MODES.map(({ mode, pol, snrDb }) => {
      const lossDb = pol === 'h' ? lossH : lossV;
      const signalDbm = eirpDbm - lossDb;
      const neededDbm = -174 + 10 * Math.log10(2500) + BANDS[band].noiseFigureDb + snrDb;
      const marginDb = signalDbm - neededDbm;
      const verdict = marginDb >= 10 ? 'likely' : marginDb < -10 ? 'unlikely' : 'marginal';
      return { mode, pol, lossDb, signalDbm, neededDbm, marginDb, verdict };
    }),
  };
}
