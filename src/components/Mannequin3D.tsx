"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { JointName, PosePoint } from "@/data/constants";

/**
 * Interactive Three.js mannequin: articulated joint rig, keyframe animation (play/pause/speed),
 * base postures (standing, sitting, supine, prone, side-lying, quadruped), anatomical plane overlays,
 * and OrbitControls (360° rotate, zoom, pan) with a live joint-angle readout.
 */

export type ViewerExercise = {
  name: string;
  basePosture: string;
  plane: string;
  joint: string;
  poseNotes: string;
  poses: PosePoint[];
};

type Vec3 = [number, number, number];
type Angles = Partial<Record<JointName, Vec3>>;
type PlaneKey = "off" | "sagittal" | "frontal" | "transverse";

const DEG = Math.PI / 180;
const SEGMENT_SECONDS = 1.8;

const BASE_ROOT: Record<string, { pos: Vec3; rot: Vec3; target: Vec3; cam: Vec3 }> = {
  standing: { pos: [0, 0, 0], rot: [0, 0, 0], target: [0, 0.9, 0], cam: [0, 1.3, 3.6] },
  sitting: { pos: [0, -0.42, 0], rot: [0, 0, 0], target: [0, 0.6, 0], cam: [0, 1.2, 3.3] },
  supine: { pos: [0, 0.12, 0], rot: [-Math.PI / 2, 0, 0], target: [0, 0.15, 0], cam: [0.6, 2.6, 1.9] },
  prone: { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0], target: [0, 0.15, 0], cam: [0.6, 2.6, -1.9] },
  sidelying: { pos: [0, 0.22, 0], rot: [0, 0, -Math.PI / 2], target: [0, 0.2, 0], cam: [0.2, 2.2, 2.6] },
  quadruped: { pos: [0, 0.6, 0], rot: [Math.PI / 2, 0, 0], target: [0, 0.5, 0], cam: [0.9, 2.0, 2.6] },
};

// Joint offsets that define a sustained base posture; keyframes are added on top.
const BASE_OFFSET: Record<string, Angles> = {
  sitting: { hipL: [90, 0, 0], hipR: [90, 0, 0], kneeL: [90, 0, 0], kneeR: [90, 0, 0] },
  quadruped: {
    shoulderL: [90, 0, 0],
    shoulderR: [90, 0, 0],
    hipL: [90, 0, 0],
    hipR: [90, 0, 0],
    kneeL: [90, 0, 0],
    kneeR: [90, 0, 0],
  },
};

const LABEL: Partial<Record<JointName, string>> = {
  pelvis: "Pelvis",
  trunk: "Trunk",
  neck: "Neck",
  shoulderL: "L shoulder",
  shoulderR: "R shoulder",
  elbowL: "L elbow",
  elbowR: "R elbow",
  wristL: "L wrist",
  wristR: "R wrist",
  hipL: "L hip",
  hipR: "R hip",
  kneeL: "L knee",
  kneeR: "R knee",
  ankleL: "L ankle",
  ankleR: "R ankle",
};

const JOINT_ORDER = Object.keys(LABEL) as JointName[];

function defaultPlane(plane: string): PlaneKey {
  return plane === "sagittal" || plane === "frontal" || plane === "transverse" ? plane : "off";
}

function lerpAngles(a: PosePoint, b: PosePoint, t: number): Angles {
  const out: Angles = {};
  const keys = new Set<JointName>([...(Object.keys(a) as JointName[]), ...(Object.keys(b) as JointName[])]);
  keys.forEach((k) => {
    const va = a[k] ?? [0, 0, 0];
    const vb = b[k] ?? [0, 0, 0];
    out[k] = [va[0] + (vb[0] - va[0]) * t, va[1] + (vb[1] - va[1]) * t, va[2] + (vb[2] - va[2]) * t];
  });
  return out;
}

function sampleAngles(poses: PosePoint[], time: number): { angles: Angles; index: number } {
  if (poses.length === 0) return { angles: {}, index: 0 };
  if (poses.length === 1) return { angles: poses[0], index: 0 };
  const f = time / SEGMENT_SECONDS;
  const whole = Math.floor(f);
  const frac = f - whole;
  const i = whole % poses.length;
  const j = (i + 1) % poses.length;
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * frac); // cosine ease-in-out
  return { angles: lerpAngles(poses[i], poses[j], ease), index: i };
}

function addAngles(a: Angles, b: Angles): Angles {
  const out: Angles = { ...a };
  (Object.keys(b) as JointName[]).forEach((k) => {
    const va = out[k] ?? [0, 0, 0];
    const vb = b[k] ?? [0, 0, 0];
    out[k] = [va[0] + vb[0], va[1] + vb[1], va[2] + vb[2]];
  });
  return out;
}

function describeJoint(k: JointName, v: Vec3): string[] {
  const label = LABEL[k] ?? k;
  const [x, y, z] = v;
  const out: string[] = [];
  const fmt = (n: number) => `${Math.round(Math.abs(n))}°`;
  if (k === "pelvis") {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "anterior" : "posterior"} tilt ${fmt(x)}`);
    if (Math.abs(y) >= 1) out.push(`${label}: rotation ${y > 0 ? "right" : "left"} ${fmt(y)}`);
    if (Math.abs(z) >= 1) out.push(`${label}: lateral tilt ${z > 0 ? "right" : "left"} ${fmt(z)}`);
  } else if (k === "trunk" || k === "neck") {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "flexion" : "extension"} ${fmt(x)}`);
    if (Math.abs(y) >= 1) out.push(`${label}: rotation ${y > 0 ? "right" : "left"} ${fmt(y)}`);
    if (Math.abs(z) >= 1) out.push(`${label}: side bend ${z > 0 ? "right" : "left"} ${fmt(z)}`);
  } else if (k.startsWith("knee")) {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "flexion" : "extension"} ${fmt(x)}`);
  } else if (k.startsWith("ankle")) {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "dorsiflexion" : "plantarflexion"} ${fmt(x)}`);
  } else if (k.startsWith("elbow")) {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "flexion" : "extension"} ${fmt(x)}`);
    if (Math.abs(y) >= 1) out.push(`${label}: ${y > 0 ? "supination" : "pronation"} ${fmt(y)}`);
  } else if (k.startsWith("wrist")) {
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "flexion" : "extension"} ${fmt(x)}`);
  } else {
    // shoulder & hip ball-and-socket joints
    if (Math.abs(x) >= 1) out.push(`${label}: ${x > 0 ? "flexion" : "extension"} ${fmt(x)}`);
    if (Math.abs(y) >= 1) out.push(`${label}: ${y > 0 ? "external" : "internal"} rotation ${fmt(y)}`);
    if (Math.abs(z) >= 1) out.push(`${label}: ${z > 0 ? "abduction" : "adduction"} ${fmt(z)}`);
  }
  return out;
}

type Rig = {
  root: THREE.Group;
  pelvis: THREE.Group;
  trunk: THREE.Group;
  neck: THREE.Group;
  shoulder: Record<"L" | "R", THREE.Group>;
  elbow: Record<"L" | "R", THREE.Group>;
  wrist: Record<"L" | "R", THREE.Group>;
  hip: Record<"L" | "R", THREE.Group>;
  knee: Record<"L" | "R", THREE.Group>;
  ankle: Record<"L" | "R", THREE.Group>;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
};

function buildRig(): Rig {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.55, metalness: 0.05 });
  const limbMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5, metalness: 0.05 });
  const jointMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const materials = [bodyMat, limbMat, jointMat, accentMat];
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T) => {
    geometries.push(g);
    return g;
  };

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.95, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.16, 0.22)), bodyMat);
  pelvis.add(pelvisMesh);

  const trunk = new THREE.Group();
  pelvis.add(trunk);
  const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.15, 0.2, 8, 18)), bodyMat);
  torso.position.y = 0.25;
  torso.scale.set(1, 1, 0.72);
  trunk.add(torso);

  const neck = new THREE.Group();
  neck.position.set(0, 0.5, 0);
  trunk.add(neck);
  const neckMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14)), limbMat);
  neckMesh.position.y = 0.06;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0);
  neck.add(head);
  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 24, 18)), bodyMat);
  skull.position.y = 0.1;
  head.add(skull);
  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.03, 0.08, 10)), accentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.1, 0.13);
  head.add(nose);

  // Joint group: positioned at the joint origin; the segment hangs down (-Y) from it.
  const jointGroup = (parent: THREE.Object3D, pos: Vec3, radius: number, length: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    if (length > 0.02) {
      const seg = new THREE.Mesh(track(new THREE.CapsuleGeometry(radius, Math.max(length - 2 * radius, 0.01), 6, 12)), mat);
      seg.position.y = -length / 2;
      g.add(seg);
    }
    const ball = new THREE.Mesh(track(new THREE.SphereGeometry(radius * 1.2, 14, 10)), jointMat);
    g.add(ball);
    return g;
  };

  const shoulder = { L: jointGroup(trunk, [-0.2, 0.46, 0], 0.05, 0.3, limbMat), R: jointGroup(trunk, [0.2, 0.46, 0], 0.05, 0.3, limbMat) };
  const elbow = { L: jointGroup(shoulder.L, [0, -0.3, 0], 0.045, 0.27, limbMat), R: jointGroup(shoulder.R, [0, -0.3, 0], 0.045, 0.27, limbMat) };
  const wrist = { L: jointGroup(elbow.L, [0, -0.27, 0], 0.035, 0.02, limbMat), R: jointGroup(elbow.R, [0, -0.27, 0], 0.035, 0.02, limbMat) };
  for (const side of ["L", "R"] as const) {
    const hand = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.15, 0.04)), jointMat);
    hand.position.y = -0.08;
    wrist[side].add(hand);
  }

  const hip = { L: jointGroup(root, [-0.11, 0.95, 0], 0.075, 0.45, limbMat), R: jointGroup(root, [0.11, 0.95, 0], 0.075, 0.45, limbMat) };
  const knee = { L: jointGroup(hip.L, [0, -0.45, 0], 0.06, 0.42, limbMat), R: jointGroup(hip.R, [0, -0.45, 0], 0.06, 0.42, limbMat) };
  const ankle = { L: jointGroup(knee.L, [0, -0.42, 0], 0.04, 0.05, limbMat), R: jointGroup(knee.R, [0, -0.42, 0], 0.04, 0.05, limbMat) };
  for (const side of ["L", "R"] as const) {
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.07, 0.24)), jointMat);
    foot.position.set(0, -0.04, 0.08);
    ankle[side].add(foot);
  }

  return { root, pelvis, trunk, neck, shoulder, elbow, wrist, hip, knee, ankle, materials, geometries };
}

// Sign conventions (Three.js): flexion (+) moves limbs forward; R side is +X.
function applyAngles(rig: Rig, a: Angles) {
  const v = (k: JointName): Vec3 => a[k] ?? [0, 0, 0];
  let t = v("pelvis");
  rig.pelvis.rotation.set(t[0] * DEG, t[1] * DEG, -t[2] * DEG);
  t = v("trunk");
  rig.trunk.rotation.set(t[0] * DEG, t[1] * DEG, -t[2] * DEG);
  t = v("neck");
  rig.neck.rotation.set(t[0] * DEG, t[1] * DEG, -t[2] * DEG);
  for (const side of ["L", "R"] as const) {
    const s = side === "R" ? 1 : -1;
    t = v(`shoulder${side}` as JointName);
    rig.shoulder[side].rotation.set(-t[0] * DEG, s * t[1] * DEG, s * t[2] * DEG);
    t = v(`elbow${side}` as JointName);
    rig.elbow[side].rotation.set(-t[0] * DEG, s * t[1] * DEG, 0);
    t = v(`wrist${side}` as JointName);
    rig.wrist[side].rotation.set(-t[0] * DEG, 0, 0);
    t = v(`hip${side}` as JointName);
    rig.hip[side].rotation.set(-t[0] * DEG, s * t[1] * DEG, s * t[2] * DEG);
    t = v(`knee${side}` as JointName);
    rig.knee[side].rotation.set(t[0] * DEG, 0, 0);
    t = v(`ankle${side}` as JointName);
    rig.ankle[side].rotation.set(-t[0] * DEG, 0, 0);
  }
}

function buildPlanes() {
  const group = new THREE.Group();
  const make = (color: number, w: number, h: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
  const sagittal = make(0xf59e0b, 2.4, 2.4);
  sagittal.rotation.y = Math.PI / 2;
  sagittal.position.set(0, 0.9, 0);
  const frontal = make(0x34d399, 2.4, 2.4);
  frontal.position.set(0, 0.9, 0);
  const transverse = make(0x60a5fa, 2.4, 2.4);
  transverse.rotation.x = -Math.PI / 2;
  transverse.position.set(0, 0.95, 0);
  group.add(sagittal, frontal, transverse);
  return {
    group,
    geometries: [sagittal.geometry, frontal.geometry, transverse.geometry],
    materials: [sagittal.material as THREE.Material, frontal.material as THREE.Material, transverse.material as THREE.Material],
    show(p: PlaneKey) {
      sagittal.visible = p === "sagittal";
      frontal.visible = p === "frontal";
      transverse.visible = p === "transverse";
    },
  };
}

export default function Mannequin3D({ exercise }: { exercise: ViewerExercise }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLUListElement>(null);
  const stepRef = useRef<HTMLSpanElement>(null);
  const stateRef = useRef({
    playing: true,
    speed: 1,
    posture: exercise.basePosture,
    poses: exercise.poses,
    poseCount: exercise.poses.length,
    plane: defaultPlane(exercise.plane) as PlaneKey,
    autoRotate: false,
    resetCam: true,
    time: 0,
  });
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [plane, setPlane] = useState<PlaneKey>(defaultPlane(exercise.plane));
  const [autoRotate, setAutoRotate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync exercise changes into the render loop and restart the demonstration.
  // Keyed on stable fields (not the wrapper object) so parent re-renders don't reset the animation.
  const { basePosture, plane: exercisePlane, poses } = exercise;
  useEffect(() => {
    const s = stateRef.current;
    s.posture = basePosture;
    s.poses = poses;
    s.poseCount = poses.length;
    s.time = 0;
    s.resetCam = true;
    s.playing = true;
    setPlaying(true);
    setPlane(defaultPlane(exercisePlane));
  }, [basePosture, exercisePlane, poses]);

  useEffect(() => {
    stateRef.current.plane = plane;
  }, [plane]);
  useEffect(() => {
    stateRef.current.playing = playing;
  }, [playing]);
  useEffect(() => {
    stateRef.current.speed = speed;
  }, [speed]);
  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setError("WebGL is not available in this browser. Watch the YouTube demonstration instead.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
    camera.position.set(0, 1.3, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.2;
    controls.maxDistance = 7;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.target.set(0, 0.9, 0);
    controls.autoRotateSpeed = 1.6;

    scene.add(new THREE.HemisphereLight(0xbfdbfe, 0x0f172a, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(2, 4, 3);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.5);
    fill.position.set(-3, 2, -2);
    scene.add(fill);

    const grid = new THREE.GridHelper(4, 16, 0x334155, 0x1e293b);
    scene.add(grid);

    const planes = buildPlanes();
    scene.add(planes.group);
    const rig = buildRig();
    scene.add(rig.root);

    const resize = () => {
      const w = Math.max(el.clientWidth, 1);
      const h = Math.max(el.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    let last = performance.now();
    let lastUi = 0;
    let lastHtml = "";

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = stateRef.current;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (s.playing && s.poseCount > 1) s.time += dt * s.speed;

      const base = BASE_ROOT[s.posture] ?? BASE_ROOT.standing;
      if (s.resetCam) {
        camera.position.set(...base.cam);
        controls.target.set(...base.target);
        s.resetCam = false;
      }
      rig.root.position.set(...base.pos);
      rig.root.rotation.set(...base.rot);

      const sampled = sampleAngles(s.poses, s.time);
      const total = addAngles(sampled.angles, BASE_OFFSET[s.posture] ?? {});
      applyAngles(rig, total);

      planes.show(s.plane);
      controls.autoRotate = s.autoRotate;
      controls.update();
      renderer.render(scene, camera);

      if (now - lastUi > 120) {
        lastUi = now;
        const lines = JOINT_ORDER.flatMap((k) => (total[k] ? describeJoint(k, total[k] as Vec3) : []));
        const html = lines.length
          ? lines.map((l) => `<li>• ${l}</li>`).join("")
          : "<li>• Neutral — all joints at rest</li>";
        if (readoutRef.current && html !== lastHtml) {
          readoutRef.current.innerHTML = html;
          lastHtml = html;
        }
        if (stepRef.current) {
          stepRef.current.textContent = s.poseCount > 1 ? `keyframe ${sampled.index + 1}/${s.poseCount}` : "static hold";
        }
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      rig.geometries.forEach((g) => g.dispose());
      rig.materials.forEach((m) => m.dispose());
      planes.geometries.forEach((g) => g.dispose());
      planes.materials.forEach((m) => m.dispose());
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  const btn =
    "rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 hover:border-cyan-400 hover:text-cyan-200 transition";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-xl shadow-black/30">
      <div className="relative">
        {error ? (
          <div className="flex h-[340px] items-center justify-center p-6 text-center text-sm text-amber-200 md:h-[430px]">{error}</div>
        ) : (
          <div ref={mountRef} className="h-[340px] w-full cursor-grab active:cursor-grabbing md:h-[430px]" />
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-slate-950/85 px-2.5 py-1 text-[11px] text-slate-300">
          Drag to rotate 360° · Scroll/pinch to zoom · Right-drag to pan
        </div>
        <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-slate-950/85 px-2.5 py-1 text-[11px] uppercase tracking-wider text-cyan-300">
          Base: {exercise.basePosture}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 p-3">
        <button className={btn} onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause animation" : "Play animation"}>
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button
          className={btn}
          onClick={() => {
            stateRef.current.time = 0;
            setPlaying(true);
          }}
        >
          ⟲ Restart
        </button>
        <button className={btn} onClick={() => (stateRef.current.resetCam = true)}>
          ⌖ Reset view
        </button>
        <label className="flex items-center gap-1.5 text-sm text-slate-300">
          Speed
          <select
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-slate-100"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={1.5}>1.5×</option>
            <option value={2}>2×</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm text-slate-300">
          Plane
          <select
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-slate-100"
            value={plane}
            onChange={(e) => setPlane(e.target.value as PlaneKey)}
          >
            <option value="off">None</option>
            <option value="sagittal">Sagittal (side view)</option>
            <option value="frontal">Frontal (front view)</option>
            <option value="transverse">Transverse (top view)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" className="accent-cyan-400" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
          Auto-rotate 360°
        </label>
        <span className="ml-auto text-xs text-slate-400">
          <span ref={stepRef}>keyframe 1/{exercise.poses.length}</span>
        </span>
      </div>

      <div className="grid gap-4 border-t border-slate-800 p-4 md:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">Live joint angles</p>
          <ul ref={readoutRef} className="mt-2 space-y-1 text-sm text-slate-200" />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Movement & plane</p>
          <p className="mt-2 text-sm text-slate-200">{exercise.name}</p>
          <p className="mt-1 text-xs text-slate-400">Joint focus: {exercise.joint}</p>
          <p className="mt-1 text-xs text-slate-400">{exercise.poseNotes}</p>
          <p className="mt-2 text-[11px] text-slate-500">
            Demonstrations are simplified kinematic models for learning joint motion. Always follow your clinician&apos;s dosage.
          </p>
        </div>
      </div>
    </div>
  );
}
