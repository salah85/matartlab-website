/* =====================================================================
   MatArt Lab – WHAT THE WEBSITE SHOWS
   Change  true  to  false  to hide something (and back to show it).
   Edit this file on GitHub (pencil icon) – the site updates in 1-2 minutes.
   ===================================================================== */
window.MatArtConfig = {

  // ---- online creators in the studio (Create page + home page cards) ----
  creators: {
    spirograph:   true,
    harmonograph: true,
    chladni:      true,
    snowflake:    false,   // growing snowflake – not posted on Instagram yet
    clifford:     true,
    fern:         true,
    superformula: true,
    stringart:    true,
  },

  // ---- picture series in the gallery (and on the home page) ----
  gallery: {
    christmas_lab:       false,   // Christmas Lab (snowflakes, trees …) – not posted yet
    light_cavity:        true,
    spirograph:          true,
    celtic_knot:         true,
    chladni_patterns:    true,
    superformula:        true,
    galileo_ring:        true,
    spiral_tiling:       true,
    harmonograph:        true,
    twisted_egg:         true,
    clifford_attractor:  true,
    double_pendulum:     true,
    spherical_harmonics: true,
    barnsley_fern:       true,
    pendulum_wave:       true,
  },

  // ---- single pictures to hide: part of the file name, e.g. "celtic-heart" ----
  hidePictures: [
  ],

  // ---- watermark on pictures downloaded from the studio ----
  watermark: {
    text: "MatArt Lab",
    url: "matartlab.com",
    logo: true,
  },
};
