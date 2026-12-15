# M10 audio direction · The Warden’s Hall

The [art direction](../../ART_DIRECTION.md) uses slate, worn steel, engraved brass and cathedral shadows. Give the board dry, physical sounds and use resonance for magic. Give the score three distinct jobs. The Hall welcomes the player back, the map prepares them for danger, and combat carries the strangeness of the duel. The [roadmap](../../ROADMAP.md#m10-audio) defines the later game integration.

## Scene music

| Scene | Direction | Sampler loop |
| --- | --- | --- |
| The Hall | Warm, unhurried plucked strings and bowed bass. Use this as the reference for a place to rest. | Original draft at 72 BPM, approximately 27 seconds. |
| Gauntlet map | A soldier preparing for battle. Use a steady march, firm drums, a low-string ostinato and a measured horn call. Let the second half build resolve before returning to the downbeat. | New composition at 94 BPM, approximately 20 seconds. |
| Combat | Ethereal and active. Layer wordless voices, moving glass-like figures and a deep pulse. Harmonic changes and swells carry the intensity. Leave transients for the board and spells. | New composition at 84 BPM, approximately 23 seconds. |

The three scenes have distinct themes, tempos and instrumentation. Fade across scene changes. Audition each loop into its second pass and switch from map to battle while the music is playing.

## Biome combat music

Give all six Gauntlet biomes a distinct combat arrangement. Share the ethereal sound palette so they belong to the same score. Change the harmony, pacing and featured instrument so the region can be recognised by ear. For the first pass, the map uses one preparation theme across the route. Revisit regional map music after the battle arrangements have been heard in context.

| Biome | Featured sound | Musical shape |
| --- | --- | --- |
| Ashen Village | Ember-like plucked strings over a bowed drone | Minor-key descent with a cracked percussive edge |
| Blackwood | Airy flute and wooden knocks | The quickest regional arrangement, with accents off the beat |
| Forgotten Cemetery | Low tolling bells | Slow chromatic bass and long spaces between strikes |
| Sunken Abbey | Call-and-response voices | Overlapping chant phrases and long stone-room reflections |
| Frozen Pass | High, glassy chimes and wind | Open fifths and faster, widely spaced figures |
| Obsidian Keep | Low voices, horns and iron strikes | Dissonant harmony and a heavy pulse, with room for Eclipse |

The default **Combat** loop is a reference for the overall battle style. **Eclipse over music** keeps the selected regional combat loop when one is playing, so the boss cue can be judged against the Keep arrangement.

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

## Listening pass

Open [Audio-Sampler.html](../../public/Audio-Sampler.html) directly in a browser. Use GitHub’s download control to save the HTML first. The page synthesises the original sounds and scores locally using Web Audio and needs no asset downloads. It starts with music at 52% and effects at 68%, and remembers the mix where browser storage is available.

1. Compare **The Hall**, **Gauntlet map** and **Combat**. Check whether the map feels like preparation and the battle feels ethereal with enough momentum to sustain a duel.
2. Compare **Blackwood**, **Sunken Abbey** and **Obsidian Keep** first to hear the widest changes in pace and instrumentation. Listen to the other three against the default combat loop. Run **Eclipse over music** with the Keep selected.
3. Compare A and B for swap, match and extra turn. Run **Cascade** and **Short encounter**, first alone and then over a combat track. Check whether each cue is still clear and whether the fourth wave sounds comfortable.
4. Repeat on headphones and a phone speaker. Check that the first tap plays audio, that mute and stop work, and that healing, damage and Eclipse remain distinguishable.

Approve the scene themes, regional variations, effect takes and relative levels here before connecting audio to game events.
