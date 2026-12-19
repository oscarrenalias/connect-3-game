// Fractions of the drawn spell, shared by the renderer and both audio players.
export const marks = {
  slash: 0.08,
  bladeHit: 0.46,
  impact: 0.67,
  beam: 0.55,
  ice: 0.59,
  pull: 0.16,
  release: 0.26,
  sweep: 0.17,
  tile: 0.38,
};

export function cuePhase(kind, id, duration, speed) {
  // Lead times are in recording milliseconds. Playback pitch stays fixed
  // when the viewer changes animation speed.
  const lead = (phase, ms) => Math.max(0, phase - (ms * speed) / duration);
  switch (id) {
    // Both clips include flight and their own landing accents.
    case "fireball":
    case "falling-fire":
      return 0;
    case "blade-swish":
      return lead(marks.slash, 45);
    case "holy-strike":
      return lead(marks.beam, 400);
    case "dark-pull":
      return marks.pull;
    case "collapse":
      return marks.impact;
    case "cleanse":
      return marks.release;
    case "row-sweep":
      return lead(marks.sweep, 60);
    case "raise-knock":
    case "fire-flick":
      return marks.tile;
    case "poison-cast":
      return lead(marks.impact, 220);
    case "wet-hit":
      return lead(marks.impact, 100);
    case "mana-shimmer":
      return kind === "flux" ? 0.5 : kind === "freeze" ? 0 : marks.impact;
    case "shield-block": {
      const hit =
        {
          slash: marks.bladeHit,
          crush: marks.bladeHit,
          holy: marks.beam,
          ice: marks.ice,
          storm: 0,
          ashfall: 0.49,
          dark: marks.pull,
        }[kind] ?? marks.impact;
      return lead(hit, 45);
    }
    default:
      return 1;
  }
}

// Advance only on rendered frames. Dropped frames catch up once, and a
// paused or scrubbed preview never replays the opening on resume.
export function spellTimeline(ids, play, from = 0) {
  const pending = new Set(ids);
  let first = true;
  return ([kind, , , duration], t, speed) => {
    for (const id of pending) {
      const at = cuePhase(kind, id, duration, speed);
      if (first && from > 0 && at <= from) pending.delete(id);
      else if (t >= at) {
        pending.delete(id);
        play(id);
      }
    }
    first = false;
  };
}
