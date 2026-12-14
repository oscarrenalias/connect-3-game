import { hp, points, cost, cap } from "./progression.js";
import { heroClass } from "./classes.js";
import { stats } from "./relics.js";
import { spells, roster } from "./abilities.js";
import { invest, equipSpell } from "./run.js";
import "./development.css";

export function characterSheet({
  panel,
  run,
  button,
  icon,
  item,
  img,
  save,
  end,
  sandbox,
  finish,
}) {
  const h = run.hero,
    id = h.classId ?? "mara",
    { title, unlocks, passive } = heroClass(h);
  const old = finish && run.reward?.previous;
  const levels = old ? h.level - old.level : 0;
  const fresh = Object.keys(unlocks).filter(
    (k) => levels && unlocks[k] > old.level && unlocks[k] <= h.level,
  );
  // Only the draft is editable. The live run stays at its saved checkpoint.
  const draft = { phase: "map", hero: structuredClone(h), hp: run.hp };
  const hero = draft.hero;
  panel.className = "run-panel development";
  panel.setAttribute("aria-label", "Character development");
  panel.innerHTML = `<div class="identity"><img alt="" src="${img(id + "-idle")}"><div>
    <small>${sandbox ? "Practice · " : ""}${levels ? "Level up! " + old.level + " → " + h.level : "Level " + h.level + " · " + title}</small>
    <h2>${roster[id].name}${levels ? " · " + title : ""}</h2>
    <div class="health"></div></div></div>
    <nav aria-label="Character sections"></nav><div class="folio"></div><div class="decision"></div>`;
  const content = panel.querySelector(".folio"),
    foot = panel.querySelector(".decision"),
    nav = panel.querySelector("nav");
  function spellCard(k) {
    const { name, cost, description } = spells[k];
    const card = document.createElement("div");
    card.className = "spell-card";
    card.innerHTML = `<strong>${name}</strong><span>${Object.entries(cost)
      .map(([color, n]) => icon(color, 19) + n)
      .join(" ")}</span><p>${description}</p>`;
    return card;
  }
  function attributes() {
    if (levels) {
      const { xp, gold, heal, drop } = run.reward;
      content.insertAdjacentHTML(
        "beforeend",
        `<div class="won-summary">+${xp} XP · +${gold} gold · +${heal} HP recovered</div>`,
      );
      if (drop) content.append("New relic activated", item(drop));
      content.insertAdjacentHTML(
        "beforeend",
        `<div class="level-gift">+${levels * 2} max HP · +${levels * 3} attribute points</div>`,
      );
    }
    for (const k of fresh) {
      const card = spellCard(k);
      card.prepend("New spell · ");
      card.append(button("Review spell", () => show("Spellbook")));
      content.append(card);
    }
    const note = document.createElement("p");
    note.textContent = passive;
    content.append(note);
    for (const [k, [name, effect]] of Object.entries(stats)) {
      const n = hero.stats[k],
        base = h.stats[k],
        step = k === "vitality" ? 1 : k === "sorcery" && id === "cael" ? 3 : 4;
      const bonus = Math.floor(n / step) - Math.floor(base / step);
      const row = document.createElement("div");
      row.className = "trait";
      const art = { might: "skull", vitality: "blood", sorcery: "tome" }[k];
      const meter =
        step === 1
          ? ""
          : Array.from(
              { length: step },
              (_, i) =>
                `<i class="${i < (n % step || (n ? step : 0)) ? "lit" : ""}"></i>`,
            ).join("");
      row.innerHTML = `${art ? `<img alt="" src="${img("mark-" + art)}">` : icon(k, 30)}<div><strong>${name} <b>${base}${base !== n ? " → " + n : ""}</b></strong>
      <small>${step === 3 ? effect.replace("4", "3") : effect}</small>
      <div class="ticks">${meter}<span>${bonus ? "+" + bonus * (step === 1 ? 2 : 1) + (step === 1 ? " HP" : " bonus") : ""}${step === 1 ? "" : " · " + (step - (n % step)) + " to next"}</span></div></div>`;
      row.classList.toggle("earned", bonus > 0);
      for (const delta of [-1, 1]) {
        const label = (delta > 0 ? "Increase " : "Decrease ") + name;
        const b = button(
          delta > 0 ? "+" : "−",
          () => {
            if (delta > 0) invest(draft, k);
            else if (hero.stats[k] > base) {
              hero.stats[k]--;
              if (k === "vitality") draft.hp -= 2;
            }
            show("Attributes", label);
          },
          delta > 0 ? !points(hero) : n === base,
        );
        b.setAttribute("aria-label", label);
        row.append(b);
      }
      content.append(row);
    }
    if (run.phase === "map")
      content.append(button(sandbox ? "Reset practice" : "End run", end));
  }
  function book() {
    const heading = document.createElement("p");
    heading.textContent =
      "Choose a spell, then select the slot it will replace. Confirm to save.";
    content.append(heading);
    for (const k of [...new Set([...fresh, ...Object.keys(unlocks)])]) {
      const card = spellCard(k),
        slot = hero.book.indexOf(k),
        locked = unlocks[k] > hero.level;
      const tag = document.createElement("small");
      tag.textContent =
        (fresh.includes(k) ? "New · " : "") +
        (locked
          ? "Unlocks at level " + unlocks[k]
          : slot >= 0
            ? "Equipped · Slot " + (slot + 1)
            : "Available");
      card.prepend(tag);
      card.classList.toggle("locked", locked);
      if (!locked && slot < 0) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Equip " + spells[k].name);
        select.add(new Option("Equip in slot…", ""));
        hero.book.forEach((v, i) =>
          select.add(
            new Option(i + 1 + " · Replace " + spells[v].name, String(i)),
          ),
        );
        select.onchange = () => {
          if (select.value !== "") {
            equipSpell(draft, Number(select.value), k);
            show("Spellbook");
          }
        };
        card.append(select);
      }
      content.append(card);
    }
  }
  function show(tab, focus) {
    const y = focus ? content.scrollTop : 0;
    for (const el of nav.children)
      el.setAttribute("aria-pressed", el.textContent === tab);
    panel.querySelector(".health").textContent =
      draft.hp +
      "/" +
      hp(hero) +
      " HP · " +
      (h.level === cap ? "Max level" : h.xp + "/" + cost(h.level) + " XP");
    content.replaceChildren();
    if (tab === "Attributes") attributes();
    else if (tab === "Spellbook") book();
    else if (!h.relics.length)
      content.textContent =
        "No active relics. Defeat elites or visit merchants to collect them.";
    else content.append(...h.relics.map(item));
    content.scrollTop = y;
    foot.querySelector("strong").textContent =
      points(hero) + (points(hero) === 1 ? " point left" : " points left");
    if (finish)
      foot.querySelector("button").textContent =
        JSON.stringify(h) === JSON.stringify(hero)
          ? "Decide later"
          : "Discard edits";
    const target = [...content.querySelectorAll("button")].find(
      (b) => b.ariaLabel === focus && focus,
    );
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }
  for (const name of ["Attributes", "Spellbook", "Relics"])
    nav.append(button(name, () => show(name)));
  const count = document.createElement("strong");
  count.setAttribute("aria-live", "polite");
  foot.append(
    count,
    button(finish ? "Decide later" : "Cancel", () => {
      panel.close();
      if (finish) finish();
    }),
    button("Confirm", () => {
      Object.assign(h, { book: hero.book, stats: hero.stats });
      run.hp = draft.hp;
      panel.close();
      if (finish) finish();
      else save();
    }),
  );
  panel.oncancel = finish ? (e) => e.preventDefault() : null;
  show("Attributes");
  panel.showModal();
}

export function celebrate(dialog, h, previous, open, instant) {
  const progress = dialog.querySelector("progress"),
    labels = dialog.querySelectorAll(".levels span");
  const count = dialog.querySelector(".xp-count"),
    final = count.innerHTML;
  const award = h.level > previous.level;
  let done = false;
  const skip = dialog.querySelector(".advance");
  function complete() {
    if (done) return;
    done = true;
    if (award) open();
  }
  if (award) skip.onclick = complete;
  if (instant) {
    complete();
    return;
  }
  const start = performance.now(),
    duration = Math.min(2400, (1 + h.level - previous.level) * 650);
  function frame(now) {
    if (done || !dialog.open) return;
    const t = Math.max(0, Math.min(1, (now - start) / duration));
    const stage = t * (1 + h.level - previous.level);
    const level = Math.min(h.level, previous.level + Math.floor(stage));
    const from = level === previous.level ? previous.xp : 0,
      to = level === h.level ? h.xp : cost(level);
    progress.max = level === cap ? 1 : cost(level);
    progress.value =
      level === cap
        ? 1
        : Math.round(
            from +
              (to - from) * Math.min(1, (stage - level + previous.level) * 1.3),
          );
    labels[0].textContent = "Lv " + level;
    labels[1].textContent = level === cap ? "Max" : "Lv " + (level + 1);
    count.textContent = progress.value + " / " + progress.max + " XP";
    if (level > previous.level && !dialog.classList.contains("ascended")) {
      dialog.classList.add("ascended");
      dialog.querySelector("#verdict").textContent = "Level up!";
      chime();
    }
    if (t < 1) requestAnimationFrame(frame);
    else {
      count.innerHTML = final;
      if (award) setTimeout(complete, 450);
    }
  }
  requestAnimationFrame(frame);
}
function chime() {
  if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
  try {
    const audio = new AudioContext();
    if (audio.state === "suspended") {
      audio.close();
      return;
    }
    [392, 493.88, 587.33, 784].forEach((hz, i) => {
      const tone = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + i * 0.095;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.035, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      tone.connect(gain).connect(audio.destination);
      tone.start(t);
      tone.stop(t + 0.6);
    });
    setTimeout(() => audio.close(), 1100);
  } catch {
    /* Sound is optional on mobile browsers. */
  }
}
