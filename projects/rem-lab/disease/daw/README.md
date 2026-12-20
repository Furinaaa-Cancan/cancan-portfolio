# Original REM Lab DAW embed

This is the actual frontend from REM Lab's `cover/daw/web`, embedded in the
DISEASE page with an iframe. Its HTML, CSS, Canvas layout and DAW controls are
preserved. `provenance.json` records source and deployed file hashes.

The public hosting adapter changes project resource URLs, personal note
persistence (browser local storage instead of writing to the production project),
playback coordination with the parent film player, and chapter links that locate
the original timeline, track and analysis drawer. Annotation helper text
reflects that storage change. Audio rendering still belongs to the production
pipeline.

The full project contains 11 tracks, 41 versions, 31 comp windows and 45 issue
records. Its 402 referenced resources are hosted in the existing OSS bucket,
including full length encoded audio, peaks, fingerprints, pitch data, spectra
and comp candidates. The HTML preloads a byte-identical, revision-named copy of the project manifest.
The parent page loads the iframe as it approaches the viewport or when a visitor
links directly to the session or a cue. The DAW fetches visible tracks and nearby
waveforms first. Visible spectra load after the overview waveform, with the
selected spectrum ahead of the comparison. New spectrum requests wait while
playback starts.

The engine loads audio when visitors play or select a version. It decodes the
audible tracks together, then adds the muted A/B version at the same timeline
position. Switching to an uncached version holds the transport at the switch
point until the audio is ready. During loading, the transport shows elapsed
seconds and accepts pause, seek and mix changes. A failed audible track stops
playback with a retry message. A failed background comparison leaves playback
running.

To prepare a new immutable data release, run `tools/prepare_daw.py` with the
original project directory and a new output directory outside this repository.
Upload the generated folder preserving its paths, verify every resource, then
copy the generated `project.<revision>.json` beside `index.html` and update its
`project-manifest` link. That filename also selects the OSS media release. Original source media and private
project annotations must not be modified. There is no public write API.
