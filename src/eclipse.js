import { signatures, traits } from "./living.js";
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TorusGeometry,
  SphereGeometry,
  OctahedronGeometry,
  ShaderMaterial,
  DoubleSide,
} from "three";

// Build once, only for the King's encounter. The moon crosses the corona,
// reaches totality, then releases a wave of orbiting crystal fragments.
export function eclipseScene(world) {
  const root = new Group(),
    sky = new Mesh(
      new PlaneGeometry(8, 8),
      new MeshBasicMaterial({
        color: 0x10051e,
        transparent: true,
        depthWrite: false,
      }),
    );
  root.position.set(4, 4, 4);
  sky.position.z = -3;
  const moon = new Mesh(
    new SphereGeometry(1.33, 48, 32),
    new ShaderMaterial({
      transparent: true,
      vertexShader: `varying vec3 n;
    void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;
    void main(){
      vec3 v=normalize(n);
      float rim=pow(1.-max(v.z,0.),2.3);
      float light=max(dot(v,normalize(vec3(-.6,.8,-.25))),0.);
      gl_FragColor=vec4(vec3(.045,.018,.095)+vec3(.38,.13,.5)*light*light+vec3(1.,.69,.42)*rim,1.);
    }`,
    }),
  );
  const corona = new Mesh(
    new PlaneGeometry(6, 6),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float time;
    void main(){
      float a=atan(p.y,p.x),r=length(p);
      float ray=.5+.3*sin(27.*a+time*8.)+.2*sin(49.*a-time*14.);
      float glow=exp(-max(0.,r-1.32)*(5.-2.9*ray));
      gl_FragColor=vec4(mix(vec3(.51,.12,.89),vec3(1.,.81,.42),glow),glow*(1.-smoothstep(2.4,3.,r)));
    }`,
    }),
  );
  const ring = new Mesh(
    new TorusGeometry(1.44, 0.032, 8, 96),
    new MeshBasicMaterial({
      color: 0xffdd94,
      transparent: true,
      side: DoubleSide,
    }),
  );
  const orbit = new Group(),
    crystal = new OctahedronGeometry(0.075);
  const gold = new MeshBasicMaterial({ color: 0xffcf78, transparent: true }),
    violet = new MeshBasicMaterial({ color: 0xc491ff, transparent: true });
  for (let i = 0; i < 42; i++)
    orbit.add(new Mesh(crystal, i % 3 ? gold : violet));
  world.add(root);
  root.add(sky, corona, moon, ring, orbit);
  [sky, corona, moon, ring].forEach((m, i) => (m.renderOrder = 10 + i));
  orbit.children.forEach((m) => (m.renderOrder = 14));
  return (t) => {
    root.visible = t > 0 && t < 1;
    if (!root.visible) return;
    const rise = Math.min(1, t / 0.28),
      burst = Math.max(0, (t - 0.57) / 0.43),
      scale = 1 - (1 - rise) ** 3;
    sky.material.opacity = 0.85 * Math.min(1, t * 5, (1 - t) * 4);
    corona.material.uniforms.time.value = t;
    corona.scale.setScalar(scale * (1 - burst ** 2));
    moon.position.set(
      -2.2 * Math.max(0, 1 - t / 0.5) ** 2,
      0.25 * (1 - rise),
      1.5,
    );
    moon.scale.setScalar(scale * (1 - burst ** 2));
    ring.position.z = 1.5;
    ring.scale.setScalar(scale * (1 + 3 * burst));
    ring.rotation.x = (1 - rise) * 1.3;
    ring.material.opacity = 1 - burst;
    orbit.rotation.set(0.85 * Math.cos(t * 4), 0.42, t * 2);
    orbit.children.forEach((m, i) => {
      const a = i * 2.4 + t * (i % 2 ? 1 : -1),
        r = 1.6 + (i % 7) * 0.12 + (1 - rise) * 3 + burst * 4;
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(3 * a) * 0.28);
      m.rotation.set(a, t * 8, i);
      m.scale.set(scale, scale * (1 + (i % 4)), scale);
    });
  };
}

export function bossWarning(boss, damage) {
  const n = boss.clock ?? boss.eclipse;
  const timing = `after ${n} enemy turn${n === 1 ? "" : "s"}`;
  if (boss.clock) {
    const [name, , detail] = signatures[boss.rite];
    return `${name} ${timing}. ${detail} Bonus moves don’t count.`;
  }
  return `Eclipse · ${damage} damage ${timing}. At half HP or below, damage rises to 10. Bonus moves don’t count.`;
}

export function countdown(face, king, damage) {
  let badge = face.querySelector(".eclipse-clock");
  let tag = face.querySelector(".elite-trait");
  if (king.trait && king.hp) {
    if (!tag) {
      tag = document.createElement("button");
      tag.className = "elite-trait";
      face.append(tag);
    }
    tag.textContent = king.spent ? "Spent" : king.trait;
    tag.title = traits[king.trait];
  } else tag?.remove();
  if ((!king.eclipse && !king.clock) || !king.hp) {
    badge?.remove();
    return;
  }
  if (!badge) {
    badge = document.createElement("button");
    badge.className = "eclipse-clock";
    badge.setAttribute("aria-haspopup", "dialog");
    face.append(badge);
  }
  const text = bossWarning(king, damage);
  if (king.eclipse && badge.title === text) return;
  badge.title = text;
  badge.setAttribute("aria-label", badge.title);
  if (king.clock) {
    const [name] = signatures[king.rite];
    badge.dataset.remaining = king.clock;
    badge.innerHTML =
      "<b>" +
      king.clock +
      "</b><span>" +
      name +
      "<small>" +
      (king.rite === 18
        ? (king.marks?.length ?? 0) * 2 + " dmg"
        : king.clock === 1
          ? "turn"
          : "turns") +
      "</small></span>";
    return;
  }
  const n = king.eclipse;
  badge.dataset.remaining = n;
  badge.innerHTML = `<b>${n}</b><span>Eclipse<small>${damage} dmg</small></span>`;
}
