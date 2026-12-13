"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const DX = 0.42; // espacement entre paires de bases
const SEP = 2.6; // demi-écart entre les deux duplex séparés
const BASE_COLOR = { A: "#ef5b5b", T: "#4f8cff", G: "#f2c230", C: "#a070ff" };
const COMP = { A: "T", T: "A", G: "C", C: "G" };
const BACKBONE = "#8fa3cf";
const FWD = "#1fb87a";
const REV = "#f08a2c";

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

function Helix({ shown, phaseIdx, s, a, e, fwdN, revN }) {
  const n = shown.length;
  const beadsRef = useRef();
  const segsRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  // état dérivé
  const ee = phaseIdx === 2 ? Math.min(1, e / 0.8) : 0; // avancement de l'élongation
  const rewind = phaseIdx === 2 ? ease((e - 0.8) / 0.2) : 0;
  const sep = phaseIdx === 0 ? s : 1;
  const w = phaseIdx === 0 ? 1 - s : rewind;
  const fc = phaseIdx === 0 ? 0 : phaseIdx === 1 ? fwdN : fwdN + Math.floor((n - fwdN) * ee);
  const rc = phaseIdx === 0 ? 0 : phaseIdx === 1 ? revN : revN + Math.floor((n - revN) * ee);
  const fade = phaseIdx === 1 ? a : 1;

  const front = useMemo(() => ({ f: fc, r: rc }), [fc, rc]);

  const spin = useRef(0);

  useFrame((_, dt) => {
    spin.current += dt * 0.5;
    const beads = beadsRef.current;
    const segs = segsRef.current;
    if (!beads || !segs) return;

    const twist = lerp(0.1, 0.6, w);
    const r = lerp(0.4, 0.95, w);
    const c0 = (n - 1) / 2;
    const pos = (i, cy, ang, shift = 0) => {
      const th = (i - c0) * twist + ang + spin.current;
      return new THREE.Vector3((i - c0) * DX, cy + r * Math.cos(th) + shift, r * Math.sin(th));
    };

    const cyA = SEP * sep;
    const cyB = -SEP * sep;
    const A = [], B = [], A2 = [], B2 = [];
    for (let i = 0; i < n; i++) {
      A.push(pos(i, cyA, 0));
      B.push(pos(i, cyB, Math.PI));
      // nouveaux brins (partenaires)
      const shiftF = (1 - fade) * -3 * (i < fwdN ? 1 : 0);
      const shiftR = (1 - fade) * 3 * (i >= n - revN ? 1 : 0);
      A2.push(pos(i, cyA, Math.PI, shiftR));
      B2.push(pos(i, cyB, 0, shiftF));
    }
    const baseA = (i) => shown[i];
    const baseB = (i) => COMP[shown[i]];

    let nb = 0;
    const bead = (p, col, sc = 1) => {
      dummy.position.copy(p);
      dummy.quaternion.identity();
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      beads.setMatrixAt(nb, dummy.matrix);
      beads.setColorAt(nb, color.set(col));
      nb++;
    };
    let ns = 0;
    const seg = (p, q, col, radius = 1) => {
      const dir = new THREE.Vector3().subVectors(q, p);
      const len = dir.length();
      if (len < 1e-4) return;
      dummy.position.copy(p).addScaledVector(dir, 0.5);
      dummy.quaternion.setFromUnitVectors(up, dir.normalize());
      dummy.scale.set(radius, len, radius);
      dummy.updateMatrix();
      segs.setMatrixAt(ns, dummy.matrix);
      segs.setColorAt(ns, color.set(col));
      ns++;
    };
    const half = (p, q, f, base) => {
      // demi-barreau partant de p vers q (longueur f × distance/2)
      const end = new THREE.Vector3().lerpVectors(p, q, 0.5 * f);
      seg(p, end, BASE_COLOR[base], 0.85);
    };

    // brins matrices
    for (let i = 0; i < n; i++) {
      bead(A[i], BACKBONE);
      bead(B[i], BACKBONE);
      if (i > 0) {
        seg(A[i - 1], A[i], BACKBONE);
        seg(B[i - 1], B[i], BACKBONE);
      }
      if (sep < 0.98) {
        const f = 1 - sep;
        half(A[i], B[i], f, baseA(i));
        half(B[i], A[i], f, baseB(i));
      }
    }
    // amorce/brin inverse : complémentaire du brin A, de la droite vers la gauche
    for (let k = 0; k < rc; k++) {
      const i = n - 1 - k;
      const sc = i >= n - revN ? 0.4 + 0.6 * fade : 1;
      bead(A2[i], REV, sc);
      if (k > 0) seg(A2[i + 1], A2[i], REV);
      half(A[i], A2[i], fade, baseA(i));
      half(A2[i], A[i], fade, COMP[baseA(i)]);
    }
    // amorce/brin direct : complémentaire du brin B, de la gauche vers la droite
    for (let i = 0; i < fc; i++) {
      const sc = i < fwdN ? 0.4 + 0.6 * fade : 1;
      bead(B2[i], FWD, sc);
      if (i > 0) seg(B2[i - 1], B2[i], FWD);
      half(B[i], B2[i], fade, baseB(i));
      half(B2[i], B[i], fade, COMP[baseB(i)]);
    }

    beads.count = nb;
    segs.count = ns;
    beads.instanceMatrix.needsUpdate = true;
    segs.instanceMatrix.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    if (segs.instanceColor) segs.instanceColor.needsUpdate = true;
  });

  // polymérases (grosses sphères au front d'élongation)
  const showTaq = phaseIdx === 2 && ee > 0 && ee < 1;
  const c0 = (n - 1) / 2;
  const taqF = [(front.f - c0) * DX, -SEP, 0];
  const taqR = [(n - front.r - c0) * DX, SEP, 0];

  return (
    <group>
      <instancedMesh ref={beadsRef} args={[undefined, undefined, n * 4]} frustumCulled={false}>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshStandardMaterial roughness={0.35} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={segsRef} args={[undefined, undefined, n * 12]} frustumCulled={false}>
        <cylinderGeometry args={[0.055, 0.055, 1, 8]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
      {showTaq && (
        <>
          <mesh position={taqF}>
            <sphereGeometry args={[0.8, 24, 24]} />
            <meshStandardMaterial color="#3a6bff" transparent opacity={0.45} emissive="#2a4fd0" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={taqR}>
            <sphereGeometry args={[0.8, 24, 24]} />
            <meshStandardMaterial color="#3a6bff" transparent opacity={0.45} emissive="#2a4fd0" emissiveIntensity={0.4} />
          </mesh>
        </>
      )}
    </group>
  );
}

function FitCamera({ n }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const width = n * DX + 4;
    const aspect = size.width / size.height;
    const fov = (camera.fov * Math.PI) / 180;
    const dist = Math.max(16, width / (2 * Math.tan(fov / 2) * aspect));
    camera.position.set(0, dist * 0.22, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size, n]);
  return null;
}

export default function Scene3D(props) {
  return (
    <Canvas camera={{ fov: 40, position: [0, 4, 20] }} dpr={[1, 2]} style={{ touchAction: "pan-y" }}>
      <FitCamera n={props.shown.length} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[6, 10, 8]} intensity={2.2} />
      <directionalLight position={[-8, -4, -6]} intensity={0.8} />
      <Helix {...props} />
      <OrbitControls enablePan={false} enableZoom={false} />
    </Canvas>
  );
}
