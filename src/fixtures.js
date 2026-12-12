import { start, choose, submit, settle } from "./engine.js";
export function scenario(name, seed, hp) {
  if (!name) return start(seed, hp);
  if (name === "ember") {
    const s = start(seed, hp);
    s.board = Array.from(
      { length: 64 },
      (_, i) => "RBGY"[((i % 8) + Math.floor(i / 8)) % 4],
    );
    s.board[1] = "E";
    s.board[8] = s.board[10] = "S";
    return s;
  }
  if (name === "deadlock")
    return start(
      seed,
      hp,
      Array.from({ length: 8 }, (_, y) =>
        Array.from({ length: 8 }, (_, x) => "RBGY"[(x + y) % 4]).join(""),
      ),
    );
  if (name === "five-skulls") {
    let s = start(seed, hp);
    s.board.splice(0, 5, ..."SSSSS");
    s.phase = "resolve";
    return s;
  }
  if (["win", "loss", "chain", "low-hp", "extra"].includes(name)) {
    for (let i = 0; i < 500; i++) {
      const s = start((seed + i) >>> 0, hp);
      if (name === "loss") s.actor = 1;
      if (name === "win" || name === "loss") s.fighters[1 - s.actor].hp = 1;
      if (name === "low-hp") s.fighters[0].hp = 2;
      const { a, c, damage } = choose(s);
      const r = settle(submit(s, a, c).state).state;
      if (
        name === "chain"
          ? r.depth >= 2
          : name === "extra"
            ? r.actor === s.actor
            : damage > 0
      )
        return s;
    }
  }
  throw Error("Unknown scenario");
}
