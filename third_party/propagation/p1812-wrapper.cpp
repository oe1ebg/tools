// C entry point for ITU-R P.1812 (crc-covlib). deltaN and N0 are always explicit, so the ITU digital
// maps (ITU copyright, not bundled) are never read. Zones are null: all inland, dct/dcr stay AUTO and
// are unused for a land path. rch is optional (representative clutter heights, null = open/rural 0 m).
#include "ITURP_1812.h"

extern "C" double p1812_basic_loss(double fGHz, double p, double pL, double latt, double lont,
    double latr, double lonr, double htg, double hrg, int vpol, unsigned int n,
    double* d, double* h, double* rch, double deltaN, double N0)
{
	ITURP_1812 m;
	return m.BasicTransmissionloss(fGHz, p, pL, latt, lont, latr, lonr, htg, hrg, vpol != 0, n, d, h,
	                               nullptr, rch, nullptr, nullptr, ITURP_1812::AUTO, ITURP_1812::AUTO, deltaN, N0);
}
