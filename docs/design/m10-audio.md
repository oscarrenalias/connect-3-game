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

The eight recordings in [public/sfx](../../public/sfx) are stereo 44.1 kHz, 16-bit PCM WAVs. The supplied edits were cut, faded and peak-matched with headroom. The original downloads are not bundled. The Creative Commons terms below apply to these recordings separately from the code license. SoundFlakes describes the clips as part of a sound-redesign project and asks that they not be sold separately.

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

## Audition

Open [Audio-Sampler.html](../../Audio-Sampler.html) in the running build. Select any biome at the default mix or adjust music and effects separately. **Preview loop join** starts the selected recording two seconds before its loop point. Play **Cascade** with Ashen Village selected to judge the board cues in context. Play **Toll over music** with Obsidian Keep selected to hear the full 4.35-second bell. **Combat recordings** uses the same clips and gains as the game. The synthesised comparisons, including Shield break, remain sampler-only.
