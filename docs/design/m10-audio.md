# M10 audio direction · The Warden’s Hall

The [art direction](../../ART_DIRECTION.md) uses slate, worn steel, engraved brass and cathedral shadows. The audio equivalent is restrained medieval gothic. Give the board dry, physical sounds, use resonance for magic and leave room for silence. These are starting choices for listening review. The [roadmap](../../ROADMAP.md#m10-audio) defines the later game integration.

## Music

| Scene | Tone and palette | First sampler draft |
| --- | --- | --- |
| The Hall | Warm and unhurried. A small plucked-string motif over bowed bass. | Eight bars at 72 BPM, approximately 27 seconds. |
| Gauntlet map | Watchful and spacious. Leave more silence around the shared motif, with a low drone and an occasional distant bell. | Eight bars at 72 BPM, approximately 27 seconds. |
| Combat | Low strings and a soft frame drum. Keep the pulse steady and leave space for the board and spells. | Eight bars at 88 BPM, approximately 22 seconds. |

The three drafts share a motif. Keep their joins smooth and fade across scene changes. Avoid persistent high layers, busy percussion and large orchestral swells. Audition each loop into its second pass and switch from map to combat while the music is playing.

## Sound effects

| Cue | Direction |
| --- | --- |
| Swap, match, cascade | Give the swap a short stone-on-slate click. Matches sound brighter. Raise the pitch across the first few cascade waves and cap the rise. Play one cue per wave, even when it clears multiple groups. |
| Extra turn | Use a short rising phrase with a distinct rhythm. It should be easy to tell apart from a match. |
| Spell cast and impact | Give the wind-up an airy or resonant texture and give the impact its own transient. During integration, line them up with the corresponding visual beats. |
| Damage, healing, shields | Skull damage is dry and blunt. Healing uses warm rising tones. A shield break starts with a metallic crack and finishes with a short tail. Later status effects should stay recognisable at a lower level than a direct hit. |
| Hollow King’s Eclipse | Briefly lower the music, sound a low bell, then land a single strike. Give the bell or strike enough midrange to read on a phone speaker. Keep this amount of emphasis for boss mechanics. |
| Victory, defeat, levels, rewards | Reserve these for a later sampler pass. A short cadence or accent is enough to signal each outcome. |

Start with independent music and effects controls and a global mute. Keep repeated board cues short. Judge the mix with combat music under a cascade and Eclipse. Stop or replace an audition cleanly so queued cues do not overlap an unrelated preview.

## First listening pass

Open [Audio-Sampler.html](../../public/Audio-Sampler.html) directly in a browser. Use GitHub’s download control to save the HTML first. The page synthesises the original sounds and scores locally using Web Audio and needs no asset downloads. It starts with music at 52% and effects at 68%, and remembers the mix where browser storage is available.

1. Compare A and B for swap, match and extra turn. A starts from the physical palette. B introduces more resonance. Record the preferred take separately for each cue.
2. Run **Cascade** and **Short encounter**, first alone and then over the combat track. Check whether each cue is still clear and whether the fourth wave sounds comfortable.
3. Play the three loops through their loop points and switch from the map to combat. Run **Eclipse over music** and listen for the dip before the strike.
4. Repeat on headphones and a phone speaker. Check that the first tap plays audio, that mute and stop work, and that healing, damage and Eclipse remain distinguishable.

The first pass covers board and combat cues, three music drafts and the basic mix. Approve the palette, take choices and relative levels here before connecting audio to game events.
