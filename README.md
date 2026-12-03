# Alien vs Predator — Jaguar JavaScript source port

[Play in your browser](https://mysticalg.github.io/alien-vs-predator-native-js/)

Native reconstructed gameplay, renderer and FullSynth audio compiled to JavaScript with Emscripten `WASM=0`. No Jaguar CPU interpreter or WebAssembly runtime is used by this build.

Click **Start game** once to enable audio. Keyboard, touch controls and standard browser gamepads are supported. Xbox One left/right sticks and A/RT were confirmed in a live playtest.

## Controls

- Move: W/S; turn: A/D; sidestep: Q/E; fire: Space; use: F.
- Weapons: 1–4; map: M; pause: P; Option: Tab.
- Menus and terminals: arrows, Space/Z = Jaguar A, Enter/X = B, Escape/C = C.
- Controller: left stick moves; right stick turns; A/RT fires; X/LT uses; B is original C; LB/RB cycles weapons; Start pauses; View/Select is Option; left-stick click toggles the map.
- Pause, then Option: original brightness/save menu. Choose a slot and press Jaguar B (Enter or controller A).

Saves and high scores are stored locally in the browser. Saves on a localhost development build belong to a different browser origin and do not automatically appear on GitHub Pages.

## Frame rate

Rendering follows the display refresh by default. Optional 30/60/120/144/240 FPS caps and a Smooth motion toggle are available. Camera, creatures, doors and weapon movement are interpolated. The original gameplay simulation remains at 10 updates per second independently of rendering; changing FPS does not multiply movement, combat or timer speed. Actual output depends on the display and browser performance.

## Source and rebuilding

[Download the complete reconstructed source and browser adapters](source.zip), then extract it. Install Emscripten 6.0.13 and Python 3, set `EMSDK` to your SDK directory, and run `python source/build.py`. The generated `avp.js` is the browser engine. Run the mapping and render-clock tests with Node; `source/test_motion.py` compiles and runs the production analog movement tests.

The source archive contains the precise upstream revision, source files, notices, browser adapters, build script and tests. Build intermediates are excluded. The repository root contains the deployed runtime files so Pages can serve them directly from `main`.

Upstream: [Joshua-1248 native PC port](https://github.com/Joshua-1248/Alien-V.S.-Predator-Atari-Jaguar-PC-Port), revision `ae0984c1e13fec7cf8cc853e361f0ec88fba91a9`. The cartridge is the canonical World Jaguar image with SHA-256 `b31ca5c2415881ce50d0c076d327297547214a6240f0058b0f225a74f7ce440b`. Assets are decoded locally in the browser.

## Validation and limitations

91 automated checks cover controller mapping, production analog movement and presentation clocks. All three campaign starts, movement, doors, pause/save/restore, audio output and live Xbox controls were checked in the browser. [Validation details](VALIDATION.json).

Full campaign completion and exact Jaguar graphics/audio/timing parity remain unverified. The audio uses procedural approximations of JERRY waveforms. Output above the test browser's approximately 60 Hz display was not verified on physical high-refresh hardware.

## Attribution

Original and reconstructed game materials retain their respective rights and notices. This publication does not apply a blanket permissive license to original-derived material. See [LICENSE](LICENSE.md), [CREDITS](CREDITS.md), [PROVENANCE](PROVENANCE.md) and [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md). Additional upstream notices are retained inside the source archive.

[Buy me a coffee](https://buymeacoffee.com/dhooksterm)

Donate with crypto — Solana (SOL): `G7UcLGoFL8fMuJk1D2eHBCtX8sLYedLZygg4kmK9Kwuw`
