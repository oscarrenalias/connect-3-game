import { eclipseScene } from "./eclipse.js";
import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  TextureLoader,
  SRGBColorSpace,
} from "three";
export async function scene(canvas, manifest) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const world = new Scene(),
    camera = new OrthographicCamera(0, 8, 8, 0, 0.1, 20);
  camera.position.z = 10;
  const texture = await new TextureLoader().loadAsync("./art/tiles.png");
  texture.colorSpace = SRGBColorSpace;
  const materials = {};
  for (const [id, r] of Object.entries(manifest.tiles)) {
    const map = texture.clone();
    map.repeat.set(r.w / texture.image.width, r.h / texture.image.height);
    map.offset.set(r.x / texture.image.width, r.y / texture.image.height);
    map.needsUpdate = true;
    materials[id] = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
  }
  const plane = new PlaneGeometry(1, 1);
  const pieces = Array.from({ length: 64 }, () => new Mesh(plane, materials.R));
  const sparkMat = new MeshBasicMaterial({
    color: 0xffcc66,
    transparent: true,
  });
  const sparks = Array.from({ length: 48 }, () => new Mesh(plane, sparkMat));
  world.add(...pieces, ...sparks);
  const render = () => renderer.render(world, camera);
  function resize() {
    const d = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (d) {
      renderer.setSize(d, d, false);
      render();
    }
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  let eclipse;
  function frame(board, events = [], t = 1) {
    if (events.some((e) => e.type === "eclipse")) {
      eclipse ??= eclipseScene(world);
      eclipse(t);
    } else eclipse?.(0);
    const clear = events.find((e) => e.type === "clear")?.cells || [];
    const shuffle = events.find((e) => e.type === "shuffle");
    const swap = events.find((e) => e.type === "swap");
    const fall = events.filter((e) => e.type === "spawn" || e.type === "fall");
    const u = t * t * (3 - 2 * t);
    pieces.forEach((p, i) => {
      // Hold the dead board while the notice appears, then flip diagonally.
      const flip = shuffle
        ? Math.min(
            1,
            Math.max(
              0,
              (t - 0.44 - ((i % 8) + Math.floor(i / 8)) * 0.018) / 0.28,
            ),
          )
        : 1;
      p.material = materials[flip < 0.5 ? shuffle.before[i] : board[i]];
      const dest = swap
        ? swap.a === i
          ? swap.c
          : swap.c === i
            ? swap.a
            : i
        : i;
      const origin = fall.find((e) => e.to === i)?.from ?? i;
      const x = (i) => (((i % 8) + 8) % 8) + 0.5,
        y = (i) => 7.5 - Math.floor(i / 8);
      p.position.set(
        x(origin) * (1 - u) + x(dest) * u,
        y(origin) * (1 - u) + y(dest) * u,
        0,
      );
      p.scale.setScalar(0.94 * (clear.includes(i) ? 1 - u : 1));
      if (shuffle) p.scale.x *= Math.abs(Math.cos(Math.PI * flip));
    });
    const cast = events.find((e) => e.type === "cast");
    sparkMat.color.setHex(cast?.actor ? 0xde8bff : 0xffcc66);
    sparks.forEach((p, i) => {
      if (cast) {
        p.visible = t < 1;
        const angle = i * 2.4 + t * 5;
        const x = ["skull", "gem"].includes(cast.aim)
          ? (cast.target % 8) + 0.5
          : cast.aim === "row"
            ? (i % 8) + 0.5
            : cast.actor
              ? 8 * (1 - u)
              : 8 * u;
        const y = ["skull", "gem"].includes(cast.aim)
          ? 7.5 - Math.floor(cast.target / 8)
          : cast.aim === "row"
            ? 7.5 - cast.target
            : 4;
        const radius =
          cast.aim === "none"
            ? Math.sin(t * Math.PI) * (1 + (i % 3) * 0.38)
            : 1 - u;
        p.position.set(
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
          2 + Math.sin(angle),
        );
        p.rotation.set(angle, i, t * 8);
        p.scale.setScalar(0.16 * Math.sin(t * Math.PI));
        return;
      }
      p.visible = i < clear.length * 6 && t < 1;
      if (!p.visible) return;
      const j = clear[i % clear.length],
        angle = i * 2.4;
      p.position.set(
        (j % 8) + 0.5 + Math.cos(angle) * t,
        7.5 - Math.floor(j / 8) + Math.sin(angle) * t - t * t * 0.3,
        t * 2,
      );
      p.scale.setScalar(0.085 * (1 - t));
      p.rotation.set(t * 4, i, t * 8);
    });
    render();
  }
  return frame;
}
