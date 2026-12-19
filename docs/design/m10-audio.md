# M10 audio

[A Small Fire Will Do](m10-screen-music.md) plays on the main menu, Gauntlet route map and vendor screen. Gauntlet fights use the assigned biome loop. The Hollow Throne uses the Obsidian Keep track. The same fight loop continues through victory, defeat, retry and level allocation. Returning to the route restores the map track automatically. The map prepares the next available fight’s recording after audio unlock. The old track continues during loading so a cold download does not leave a gap.

Only the main menu offers **Sounds** and **Music**. Each checkbox persists independently. Sounds covers the board, combat recordings and level-up chime. The sampler retains its separate audition controls.

## Biome music credits

Each recording below is available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The bundled files are stereo MP3 at 128 kbps with gapless metadata. Each was encoded from the source recording at its original sample rate. Static gain brings the tracks into the same loudness range and preserves dynamics.

| Biome | Track and creator | Source file | Gain | Local file | Source |
| --- | --- | --- | ---: | --- | --- |
| Ashen Village | Town in Ruins Loop · Brandon Morris | `n3535n5n335n35nj.ogg` | +9.9 dB | `village.mp3` | [OpenGameArt](https://opengameart.org/content/town-in-ruins-loop) |
| Blackwood | Iremos Forest Theme Loop · beardalaxy | `iremos_forest_in_game.ogg` | −6.3 dB | `blackwood.mp3` | [OpenGameArt](https://opengameart.org/content/iremos-forest-theme-loop) |
| Forgotten Cemetery | Kokopelli’s Graveyard Theme · Cleyton Kauffman | `Kokopelli's Graveyard.wav` from the seamless-loop archive | +6.7 dB | `cemetery.mp3` | [OpenGameArt](https://opengameart.org/content/kokopellis-graveyard-theme) |
| Sunken Abbey | Cathedral in the Forest · congusbongus | `forest_2_0.ogg` | −5.0 dB | `abbey.mp3` | [OpenGameArt](https://opengameart.org/content/cathedral-in-the-forest-ambient-loop) |
| Frozen Pass | Beyond the Frozen Veil · Synth-thetic | `Beyond the Frozen Veil (Loop).flac` | +3.5 dB | `pass.mp3` | [OpenGameArt](https://opengameart.org/content/beyond-the-frozen-veil) |
| Obsidian Keep | Inside the Overlord’s Domain · KarateStudios | `Creepy Dungeon.flac` | −7.1 dB | `keep.mp3` | [OpenGameArt](https://opengameart.org/content/inside-the-overlords-domain) |

The encoded tracks measure −19.4 to −19.5 LUFS integrated. Ashen Village measures −6.6 dBTP after encoding. Each loop retains its source length. The player supplies explicit loop bounds for Web Audio decoders that expose the LAME encoder delay and end padding.

## Combat sound credits

The eighteen recordings in [public/sfx](../../public/sfx) are stereo 44.1 kHz, 16-bit PCM WAVs. The supplied edits were cut, faded and peak-matched with headroom. The original downloads are not bundled. The Creative Commons terms below apply to these recordings separately from the code license. SoundFlakes describes the clips as part of a sound-redesign project and asks that they not be sold separately.

| Asset | Original and creator | License | Source window and edit |
| --- | --- | --- | --- |
| `fireball.wav` | [JM_FX_Fireball 01.wav](https://freesound.org/people/Julien_Matthey/sounds/105016/) by Julien_Matthey | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 0.100–1.520 s; retain the full cast swoosh and taper its trail. |
| `toll-bell.wav` | [bec low bell solo.wav](https://freesound.org/people/HMTSCCSound/sounds/554655/) by HMTSCCSound | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 0.270–4.620 s; keep the lowest church bell’s strike, fade its long tail. |
| `shield-block.wav` | [Imperius - Spear Hit - 02.wav](https://freesound.org/people/SoundFlakes/sounds/492243/) by SoundFlakes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 0.220–0.780 s; cut near the attack and keep a brief metallic ring. |
| `skull-hit.wav` | [Massive Hammer Hit](https://freesound.org/people/SilverIllusionist/sounds/513826/) by SilverIllusionist | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 0.000–0.580 s; immediate thud, shorten decay. |
| `ember-skull-burst.wav` | [Tyrael - Spellbreaking.wav](https://freesound.org/people/SoundFlakes/sounds/492236/) by SoundFlakes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 0.395–1.635 s; cut most of the wind-up, keep the burst and fade. |
| `metal-tap.wav` | [Imperius - Spear Hit - 02.wav](https://freesound.org/people/SoundFlakes/sounds/492243/) by SoundFlakes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | First 140 ms of shield-block, gain 0.32. Only reflected HP loss without a block clang. |
| `raise-knock.wav` | [Massive Hammer Hit](https://freesound.org/people/SilverIllusionist/sounds/513826/) by SilverIllusionist | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | First 160 ms of skull-hit, gain 0.35. Once on Raise. |
| `fire-flick.wav` | [Tyrael - Spellbreaking.wav](https://freesound.org/people/SoundFlakes/sounds/492236/) by SoundFlakes | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | First 210 ms of ember-skull-burst, gain 0.30. Once on Pyre or Kindle. |

All three derivatives use linear 2 ms attack and 50 ms tail fades and peak normalization to −3.00 dBFS. Measured 4× peaks in table order were −2.87, −2.90 and −2.81 dBTP. A reference render over the first eight seconds of Obsidian Keep (music 52%, effects 68%, master 78%) reached −14.69 dBTP with a flick at 1 s. A stress render reached −8.12 dBTP with knock, skull and tap at 1 s, Ember and block at 1.3 s and fireball at 1.6 s. These renders exclude synthetic board tones.

The effects mixer applies gains of 0.65 for fireballs, 0.68 for Toll, 0.90 for blocks, 0.80 for ordinary skulls and 0.72 for Ember bursts. Resetting a fight, leaving it or switching off Sounds cancels outstanding clips and pending decodes for that fight.

## Spell recordings (#143)

The seven Freesound originals were supplied in spell-originals-143.zip. Only the prepared edits ship. Trim times use the originals for the main layer and the in-game WAVs for the added impacts. All ten edits have a 5 ms linear fade in and an 80 ms fade out unless indicated. Layer peaks are relative to the main layer before the final −3.00 dBFS sample peak normalization. True peaks use 4× oversampling.

| WAV | Creator and license by layer | Edit | dBTP | Gain |
| --- | --- | --- | ---: | ---: |
| `blade-swish.wav` | [Nomagician](https://freesound.org/people/Nomagician/sounds/840717/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) + [wilhellboy](https://freesound.org/people/wilhellboy/sounds/351367/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Sword Swing 3, 0.045–0.465 s, upstream knife recording by wilhellboy | -2.96 | 0.54 |
| `holy-strike.wav` | [Aleks41](https://freesound.org/people/Aleks41/sounds/406063/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Magic Strike, 0.300–1.180 s, 120 ms release | -2.99 | 0.33 |
| `mana-shimmer.wav` | [Aleks41](https://freesound.org/people/Aleks41/sounds/406063/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Magic Strike, 0.620–0.920 s at 1.25× speed and pitch | -2.99 | 0.17 |
| `dark-pull.wav` | [Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/793438/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Helium balloon, 0–0.610 s reversed into a swell | -2.81 | 0.4 |
| `collapse.wav` | [Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/793438/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) + [SilverIllusionist](https://freesound.org/people/SilverIllusionist/sounds/513826/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | Helium balloon, 0–0.640 s at 8/9 speed and pitch, 105 ms release, plus skull-hit 0–0.220 s at +190 ms, relative peak 0.48 | -2.88 | 0.51 |
| `falling-fire.wav` | [iwanPlays](https://freesound.org/people/iwanPlays/sounds/567249/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) + [SoundFlakes](https://freesound.org/people/SoundFlakes/sounds/492236/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | Falling debris, 0–0.960 s, 120 ms release, plus ember-skull-burst 0–0.490 s at +340 ms, relative peak 0.58 | -2.99 | 0.49 |
| `poison-cast.wav` | [lonemonk](https://freesound.org/people/lonemonk/sounds/108745/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | CO2 Gas Bubbles #1, 5.220–5.810 s, 90 Hz high-pass | -2.99 | 0.32 |
| `wet-hit.wav` | [lonemonk](https://freesound.org/people/lonemonk/sounds/108745/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | CO2 Gas Bubbles #1, 5.340–5.590 s, 90 Hz high-pass | -2.99 | 0.42 |
| `cleanse.wav` | [qubodup](https://freesound.org/people/qubodup/sounds/817464/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Magic Dispell, 0.125–0.605 s | -2.87 | 0.21 |
| `row-sweep.wav` | [susssounds](https://freesound.org/people/susssounds/sounds/752068/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)) | Short deep whooshes, 0.775–1.235 s | -2.99 | 0.39 |

### Mix check

A Chromium OfflineAudioContext render used the shipped files and the game’s sample and board players at 44.1 kHz stereo. Each biome started at 0 s with default music (52%), effects (68%) and master (78%). The quiet segment played mana shimmer at 0.5 s. The stress segment played holy strike and cleanse at 2 s, Ashfall at 2.5 s, row sweep and Ember burst at 2.9 s, skull and tap at 3.02 s, skull and block at 3.14 s, fireball at 3.35 s and collapse at 4.5 s. Match tones rose at 2.9, 3.02 and 3.14 s with an extra turn at 3.26 s. The close spacing deliberately stresses the mixer.

| Track | Quiet, 0–2 s (dBTP) | Busy, 2–6 s (dBTP) |
| --- | ---: | ---: |
| village | −15.91 | −7.63 |
| blackwood | −16.49 | −7.67 |
| cemetery | −20.52 | −5.64 |
| abbey | −16.94 | −7.78 |
| pass | −15.72 | −7.44 |
| keep | −16.24 | −7.24 |

The 4× oversampled renders cleared the 1 dB headroom target. Check perceived balance on speakers and a phone, especially the Radiance release, the inward pull versus collapse, and debris leading the Ashfall impact.

## Audition

Open **Playtest → Spell Gallery** and choose **All spells**. The gallery uses the game's cast and resolution cues, sample gains and default effects mix. Compare Radiance with and without a debuff, or Sap with and without mana to drain. The standalone [gallery](../../Spell-Gallery.html) embeds the required WAVs and credits.

For music, open **Playtest → Music sampler** from a running build. Choose the Hall or a biome and use **Preview loop join** to start two seconds before the loop point. See the [launch instructions](../../README.md#spell-and-music-previews) for a downloaded build.

### Spell synchronization

The gallery and combat advance the same cue timeline from drawn frames. A duel looks ahead one deterministic step to select sounds and commits the result at the usual point. Requiem in combat releases its cleanse in the separate follow-up visual. Reflection, skull, Ember and boss events retain their own resolution cues.

At 1×, compare the blade swish against the opening slash and the shield clang against the blade burst (46%). Fireball and falling fire include their own flight and impact layers. Both start with the animation. The holy charge starts 400 ms ahead of beam contact (55%) to align its crest. A successful cleanse releases at 26%. Dark pull follows the first tendrils (16%), while collapse starts on contact (67%). The speed control leaves recordings at their original pitch and duration, so baked layers align best at 1×.

On a fresh gallery load, compare the first play and Replay. Check phone speakers separately because browser audio analysis measures the rendered graph before hardware output.
