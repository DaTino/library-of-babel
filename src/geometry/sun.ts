/**
 * Daylight (§3.2 / §3.3, v0.22). The atria and the entrance hall share one sun —
 * the building's stops are stacked for real (§2.6), so they agree on where it
 * is. SUN points from the room toward the sun: high in the south-east of every
 * frame, so it slants in through the windows on that side.
 */
const ELEVATION = (46 * Math.PI) / 180;
const AZIMUTH = (35 * Math.PI) / 180;
export const SUN = {
  x: Math.cos(ELEVATION) * Math.cos(AZIMUTH),
  y: Math.sin(ELEVATION),
  z: Math.cos(ELEVATION) * Math.sin(AZIMUTH),
};
export const SUN_COLOR = "#fff1d8";
