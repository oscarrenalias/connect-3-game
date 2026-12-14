import {
  PlaneGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  AmbientLight,
  LatheGeometry,
  Vector2,
  TorusGeometry,
  OctahedronGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  ConeGeometry,
  DoubleSide,
  AdditiveBlending,
} from "three";

// One lazy scene per encounter. The duel uses an orthographic camera with a
// world unit per tile, so every final shard can land on its exact square.
export function ritualScene(world, id) {
  const group = new Group(),
    color = {
      15: 0xffbc53,
      16: 0xf0285a,
      17: 0xff5716,
      18: 0x91ed35,
      19: 0x85eaff,
    }[id];
  group.position.set(4, 4, 3);
  world.add(group);
  const lamp = new PointLight(color, 45, 14);
  lamp.position.set(-2, 3, 4);
  group.add(lamp, new AmbientLight(0xfff1de, 0.65));
  function add(geometry, material, parent = group) {
    const obj = new Mesh(geometry, material);
    parent.add(obj);
    return obj;
  }
  const metal = new MeshStandardMaterial({
    color,
    roughness: 0.36,
    metalness: 0.28,
    flatShading: true,
    side: DoubleSide,
    transparent: true,
  });
  const glow = new MeshBasicMaterial({
    color,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const shade = add(
    new PlaneGeometry(8, 8),
    new MeshBasicMaterial({
      color: 0x090616,
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.position.z = -2.7;
  const halo = new TorusGeometry(1, 0.018, 8, 96);
  const rings = Array.from({ length: 3 }, () => add(halo, glow));
  const core = new Group();
  group.add(core);
  if (id === 15) {
    const bell = add(
      new LatheGeometry(
        [
          [0.08, 1.3],
          [0.22, 1.3],
          [0.26, 1],
          [0.73, 0.8],
          [0.88, -0.23],
          [1.2, -0.75],
          [1.25, -0.9],
          [1, -0.9],
          [0.75, -0.38],
          [0.65, 0.43],
          [0, 0.8],
        ].map(([x, y]) => new Vector2(x, y)),
        40,
      ),
      metal,
      core,
    );
    bell.rotation.x = 0.44;
    for (const [h, r] of [
      [-0.8, 1.23],
      [-0.69, 1.16],
      [0.73, 0.74],
    ]) {
      const rim = add(new TorusGeometry(r, 0.024, 6, 40), glow, bell);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = h;
    }
    add(new SphereGeometry(0.25), metal, core).position.y = -0.95;
  } else if (id === 16) {
    const petal = new SphereGeometry(1, 12, 8);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        r = 0.08 + i * 0.043,
        p = add(petal, metal, core);
      p.position.set(r * Math.cos(a), r * Math.sin(a), 1 - r);
      p.scale.set(0.17, 0.28 + r * 0.5, 0.34);
      p.rotation.set(0.45, 0.5, a + 0.5, "ZXY");
    }
  } else if (id === 17) {
    const rock = add(
      new IcosahedronGeometry(1.16, 1),
      new MeshStandardMaterial({
        color: 0x3a170e,
        flatShading: true,
        transparent: true,
      }),
      core,
    );
    add(
      new IcosahedronGeometry(1.18, 1),
      new MeshBasicMaterial({ color, wireframe: true }),
      rock,
    );
  } else if (id === 18) {
    const egg = new SphereGeometry(0.3, 16, 12);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 0.3;
      add(egg, metal, core).position.set(
        r * Math.cos(a),
        r * Math.sin(a),
        1 - r,
      );
    }
    const thread = new PlaneGeometry(8.64, 0.018);
    for (let i = 0; i < 4; i++)
      add(thread, glow, core).rotation.z = (i * Math.PI) / 4;
    const web = new TorusGeometry(1, 0.011, 4, 8);
    for (let i = 1; i <= 6; i++) add(web, glow, core).scale.setScalar(i * 0.72);
  } else {
    const gem = new OctahedronGeometry(1);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        p = add(gem, metal, core);
      p.position.set(Math.sin(a), Math.cos(a), 0);
      p.scale.set(0.34, 1.22, 0.42);
      p.rotation.z = -a;
    }
  }
  const shard =
    id === 16
      ? new ConeGeometry(0.14, 0.86, 6)
      : id === 18
        ? new SphereGeometry(0.14, 8, 8)
        : new OctahedronGeometry(0.15);
  const sparks = Array.from({ length: 64 }, (_, i) =>
    add(shard, i % 3 ? metal : glow),
  );
  return (t = 0, marks = []) => {
    group.visible = t > 0 && t < 1;
    if (!group.visible) return;
    const rise = Math.min(1, t / 0.36),
      burst = Math.max(0, (t - 0.48) / 0.52),
      u = 1 - (1 - burst) ** 2,
      fade = Math.min(1, (1 - t) * 6);
    shade.material.opacity = 0.74 * fade * rise;
    lamp.intensity = 25 + 70 * Math.sin(u * Math.PI);
    metal.opacity = fade;
    glow.opacity = fade * 0.83;
    core.scale.setScalar(Math.sin((rise * Math.PI) / 2) * (1 - u));
    core.rotation.set(
      id === 17 ? t * 8 : 0,
      id === 19 ? t * 6 : 0,
      id === 15 ? 0.45 * Math.sin(13 * t) : t * (id === 18 ? 0.42 : 2),
    );
    core.position.y = id === 17 ? 5 * (1 - rise ** 2) : 0;
    rings.forEach((p, i) => {
      p.scale.setScalar(0.05 + rise * (0.8 + i * 0.35) + u * (3 + i));
      p.rotation.set(
        id === 15 ? 0.95 : Math.cos(t * 6 + i) * 0.65,
        0.3 * Math.sin(t * 5 + i),
        t * 2,
      );
      p.position.y = id === 15 ? -0.75 + i * 0.28 : 0;
    });
    sparks.forEach((p, i) => {
      const a = i * 2.4 + t * (1 - u),
        r = (1 - rise) * 4 + 1 + (i % 6) * 0.18,
        cell = marks.length ? marks[i % marks.length] : undefined;
      const x = cell === undefined ? Math.cos(a) * 6 : (cell % 8) - 3.5,
        y = cell === undefined ? Math.sin(a) * 6 : 3.5 - Math.floor(cell / 8);
      p.position.set(
        Math.cos(a) * r * (1 - u) + x * u,
        Math.sin(a) * r * (1 - u) + y * u,
        Math.sin(a * 3) * (1 - u) + Math.sin(Math.PI * u) * 1.5,
      );
      p.scale.set(1, id === 19 ? 3 : 1, 1);
      p.rotation.set(a, t * 7, a - 1.57);
    });
  };
}
