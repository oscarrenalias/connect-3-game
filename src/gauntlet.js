// Anchors in the landscape's 1024 × 1536 coordinate system, bottom to top.
// On the two bridges the optional middle lane spans the ravine.
const anchors = [
  [1420, 500],
  [1340, 275, 430, 602, 760],
  [1260, 192, 365, 635, 855],
  [1180, 127, 350, 567, 775],
  [1100, 228, 409, 621, 851],
  [1020, 165, 351, 547, 750],
  [940, 223, 434, 657, 844],
  [860, 147, 319, 607, 781],
  [773, 176, 336, 505, 696, 843],
  [698, 130, 306, 670, 801],
  [620, 201, 383, 546, 716, 873],
  [546, 133, 315, 688, 820],
  [472, 99, 289, 733, 899],
  [398, 132, 312, 688, 819],
  [329, 228, 390, 624, 769],
  [257, 334, 440, 607, 711],
  [173, 534],
];
export const types = ["Combat", "Elite", "Merchant", "Camp", "Boss"];
function region(i, x) {
  if (i === 16) return "The Hollow Throne";
  if (i >= 14) return "The Obsidian Keep";
  if (i >= 9) return x < 520 ? "The Sunken Abbey" : "The Frozen Pass";
  if (i >= 4) return x < 520 ? "The Blackwood" : "The Forgotten Cemetery";
  return "The Ashen Village";
}
export function generateMap(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw RangeError("Invalid seed");
  let state = seed;
  function pick(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * n);
  }
  const schedule = Array(17).fill("Combat");
  schedule[2 + pick(2)] = "Merchant";
  const earlyElite = 4 + pick(2);
  schedule[6 + pick(2)] = "Rest";
  schedule[8 + pick(2)] = "Fork";
  schedule[10 + pick(2)] = "Camp";
  const lateElite = 12 + pick(2);
  schedule[16] = "Boss";
  const rows = anchors.map(([y, ...xs], i) => {
    const kind = schedule[i];
    let lanes = xs;
    if (xs.length > 1) {
      const left = xs.slice(0, 2),
        right = xs.slice(-2);
      if (xs.length === 5) lanes = [left[pick(2)], xs[2], right[pick(2)]];
      else {
        lanes = [left[pick(2)], right[pick(2)]];
        if (kind === "Fork" || pick(3) === 0)
          lanes.push(xs.filter((x) => !lanes.includes(x))[pick(2)]);
        lanes.sort((a, b) => a - b);
      }
    }
    const offset = pick(lanes.length);
    return lanes.map((x, j) => {
      const choice = (j + offset) % lanes.length;
      let type =
        kind === "Fork"
          ? ["Combat", "Elite", "Merchant"][choice]
          : kind === "Rest"
            ? choice
              ? "Camp"
              : "Merchant"
            : kind;
      // Each bank gets its own elite timing between crossings.
      if (
        i === (x < 512 ? earlyElite : 9 - earlyElite) ||
        i === (x < 512 ? lateElite : 25 - lateElite)
      )
        type = "Elite";
      return {
        id: i + "-" + j,
        row: i,
        x,
        y,
        type,
        region: region(i, x),
        next: [],
        bend: 0,
      };
    });
  });
  // Ordered fans only. Each bank keeps its own path, with shared junctions on the bridges.
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1],
      bend = (pick(2) ? 1 : -1) * (25 + pick(40));
    for (const n of a) n.bend = bend;
    if (a.length === 1) {
      a[0].next.push(...b);
      continue;
    }
    if (b.length === 1) {
      for (const n of a) n.next.push(b[0]);
      continue;
    }
    for (const bank of [true, false]) {
      const inside = (n) => n.x < 512 === bank && ![505, 546].includes(n.x);
      const from = a.filter(inside),
        to = b.filter(inside);
      from[0].next.push(to[0]);
      if (from.length === 2 && to.length === 2) {
        from[1].next.push(to[1]);
        const k = pick(2);
        from[k].next.push(to[1 - k]);
      } else if (from.length === 2) from[1].next.push(to[0]);
      else if (to.length === 2) from[0].next.push(to[1]);
    }
    if ([8, 10].includes(i + 1)) {
      a.findLast((n) => n.x < 512).next.push(b[1]);
      a.find((n) => n.x > 512).next.push(b[1]);
    } else if ([8, 10].includes(i)) {
      a[1].next.push(
        b.findLast((n) => n.x < 512),
        b.find((n) => n.x > 512),
      );
    } else if (i < 4 || i >= 13) {
      const l = a.findLast((n) => n.x < 512),
        r = a.find((n) => n.x > 512);
      const across = pick(2)
        ? [l, b.find((n) => n.x > 512)]
        : [r, b.findLast((n) => n.x < 512)];
      if (Math.abs(across[0].x - across[1].x) < 340)
        across[0].next.push(across[1]);
    }
  }
  return rows;
}
