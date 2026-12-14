"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { OutfitType } from "./VoxelCharacter";

interface VoxelRoomProps {
  theme: OutfitType;
  lampOn: boolean;
  onToggleLamp: () => void;
  onObjectInteract: (type: string) => void;
}

interface RoomBoxProps {
  position: [number, number, number];
  args: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function RoomBox({
  position,
  args,
  color,
  roughness = 0.8,
  metalness = 0.05,
  emissive = "#000000",
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1,
  castShadow = true,
  receiveShadow = true,
}: RoomBoxProps) {
  return (
    <mesh
      position={position}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={args} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        transparent={transparent}
        opacity={opacity}
      />
    </mesh>
  );
}

interface InteractivePropProps {
  label: string;
  onInteract: () => void;
  tooltipPosition?: [number, number, number];
  hoverLift?: number;
  hoverScale?: number;
  children: ReactNode;
}

function InteractiveProp({
  label,
  onInteract,
  tooltipPosition = [0, 0.55, 0],
  hoverLift = 0.025,
  hoverScale = 1.03,
  children,
}: InteractivePropProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const damp = 1 - Math.exp(-14 * delta);
    const targetY = hovered ? hoverLift : 0;
    const targetS = hovered ? hoverScale : 1;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      damp
    );
    const nextS = THREE.MathUtils.lerp(
      groupRef.current.scale.x,
      targetS,
      damp
    );
    groupRef.current.scale.set(nextS, nextS, nextS);
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onInteract();
  };

  return (
    <group
      ref={groupRef}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}
      {hovered && (
        <Html
          position={tooltipPosition}
          center
          distanceFactor={8}
          style={{ pointerEvents: "none" }}
        >
          <div className="whitespace-nowrap rounded-full border border-slate-200/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md backdrop-blur-sm select-none">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

interface RoomPalette {
  floorBase: string;
  floorTileA: string;
  floorTileB: string;
  floorTrim: string;
  wall: string;
  wallAccent: string;
  isWoodPlank: boolean;
}

const ROOM_PALETTES: Record<OutfitType, RoomPalette> = {
  sma: {
    floorBase: "#dfd5c5",
    floorTileA: "#efe7da",
    floorTileB: "#e3d8c6",
    floorTrim: "#cbb99e",
    wall: "#fef6e4",
    wallAccent: "#d4a373",
    isWoodPlank: false,
  },
  kuliah: {
    floorBase: "#b89772",
    floorTileA: "#d8c1a3",
    floorTileB: "#cdb391",
    floorTrim: "#a07c58",
    wall: "#f1f5f9",
    wallAccent: "#1e3a8a",
    isWoodPlank: true,
  },
  kerja: {
    floorBase: "#1e293b",
    floorTileA: "#334155",
    floorTileB: "#293548",
    floorTrim: "#0f172a",
    wall: "#e2e8f0",
    wallAccent: "#475569",
    isWoodPlank: false,
  },
  casual: {
    floorBase: "#b5895c",
    floorTileA: "#deb98e",
    floorTileB: "#d2aa7d",
    floorTrim: "#9e7348",
    wall: "#f8fafc",
    wallAccent: "#cbd5e1",
    isWoodPlank: true,
  },
};

interface MonitorTheme {
  name: string;
  screenBg: string;
  glow: string;
  barA: string;
  barB: string;
  barC: string;
  barD: string;
}

const MONITOR_THEMES: MonitorTheme[] = [
  {
    name: "Biru VSCode",
    screenBg: "#020617",
    glow: "#0ea5e9",
    barA: "#a78bfa",
    barB: "#38bdf8",
    barC: "#34d399",
    barD: "#7dd3fc",
  },
  {
    name: "Hijau Matrix",
    screenBg: "#022c22",
    glow: "#22c55e",
    barA: "#4ade80",
    barB: "#22c55e",
    barC: "#86efac",
    barD: "#10b981",
  },
  {
    name: "Ungu Synthwave",
    screenBg: "#1e1b4b",
    glow: "#c084fc",
    barA: "#e879f9",
    barB: "#c084fc",
    barC: "#38bdf8",
    barD: "#f472b6",
  },
];

const POP_DURATION = 0.45;
const STEAM_OFFSETS = [0, 0.25, 0.5, 0.14, 0.42, 0.78];

export default function VoxelRoom({
  theme,
  lampOn,
  onToggleLamp,
  onObjectInteract,
}: VoxelRoomProps) {
  const propsGroupRef = useRef<THREE.Group>(null);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);
  const deskLampButtonRef = useRef<THREE.Mesh>(null);
  const casualPlantRef = useRef<THREE.Group>(null);

  const popTimerRef = useRef<number>(POP_DURATION);
  const prevThemeRef = useRef<OutfitType>(theme);
  const lampSwitchTimerRef = useRef<number>(0);
  const isLampSwitchingRef = useRef<boolean>(false);
  const plantWobbleTimerRef = useRef<number>(0);
  const isPlantWobblingRef = useRef<boolean>(false);
  const coffeeBoostTimerRef = useRef<number>(0);

  const smaNoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notebookNoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const studyNoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showBoardNote, setShowBoardNote] = useState(false);
  const [showNotebookNote, setShowNotebookNote] = useState(false);
  const [showStudyCard, setShowStudyCard] = useState(false);
  const [monitorThemeIdx, setMonitorThemeIdx] = useState(0);

  const palette = ROOM_PALETTES[theme];
  const activeMonitor = MONITOR_THEMES[monitorThemeIdx];

  const floorPattern = useMemo(() => {
    const tiles: { x: number; z: number; alt: boolean }[] = [];
    for (let ix = 0; ix < 8; ix++) {
      for (let iz = 0; iz < 8; iz++) {
        tiles.push({
          x: -1.75 + ix * 0.5,
          z: -1.75 + iz * 0.5,
          alt: (ix + iz) % 2 === 0,
        });
      }
    }
    const planks: { x: number; alt: boolean }[] = [];
    for (let ix = 0; ix < 8; ix++) {
      planks.push({
        x: -1.75 + ix * 0.5,
        alt: ix % 2 === 0,
      });
    }
    return { tiles, planks };
  }, []);

  useEffect(() => {
    return () => {
      if (smaNoteTimerRef.current) clearTimeout(smaNoteTimerRef.current);
      if (notebookNoteTimerRef.current)
        clearTimeout(notebookNoteTimerRef.current);
      if (studyNoteTimerRef.current) clearTimeout(studyNoteTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (prevThemeRef.current === theme) {
      return;
    }
    prevThemeRef.current = theme;
    popTimerRef.current = 0;

    const resetTimer = setTimeout(() => {
      setShowBoardNote(false);
      setShowNotebookNote(false);
      setShowStudyCard(false);
    }, 0);

    return () => {
      clearTimeout(resetTimer);
    };
  }, [theme]);

  useFrame((state, delta) => {
    if (propsGroupRef.current) {
      if (popTimerRef.current < POP_DURATION) {
        popTimerRef.current = Math.min(
          POP_DURATION,
          popTimerRef.current + delta
        );
        const t = popTimerRef.current / POP_DURATION;
        const c1 = 1.4;
        const c3 = c1 + 1;
        const eased = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        const scale = THREE.MathUtils.lerp(0.88, 1, eased);
        propsGroupRef.current.scale.set(scale, scale, scale);
      } else {
        propsGroupRef.current.scale.set(1, 1, 1);
      }
    }

    // Desk lamp physical switch button click depression
    if (deskLampButtonRef.current && isLampSwitchingRef.current) {
      lampSwitchTimerRef.current += delta;
      if (lampSwitchTimerRef.current >= 0.25) {
        isLampSwitchingRef.current = false;
        deskLampButtonRef.current.position.y = 0.045;
      } else {
        const press = Math.sin((lampSwitchTimerRef.current / 0.25) * Math.PI);
        deskLampButtonRef.current.position.y = 0.045 - press * 0.018;
      }
    }

    // Coffee steam cubes (extra particles & faster rise during coffee boost)
    if (theme === "kerja") {
      if (coffeeBoostTimerRef.current > 0) {
        coffeeBoostTimerRef.current = Math.max(
          0,
          coffeeBoostTimerRef.current - delta
        );
      }
      const isBoosted = coffeeBoostTimerRef.current > 0;
      const elapsed = state.clock.elapsedTime;
      const speed = isBoosted ? 0.68 : 0.42;

      steamRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const isExtra = idx >= 3;
        if (isExtra && !isBoosted) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        const phase = (elapsed * speed + STEAM_OFFSETS[idx]) % 1;
        const maxHeight = isBoosted ? 0.42 : 0.28;
        mesh.position.y = 0.86 + phase * maxHeight;
        mesh.position.x = 0.54 + Math.sin(elapsed * 2.4 + idx * 1.6) * 0.024;
        const s = (isBoosted ? 1.25 : 1) * (1 - phase * 0.45);
        mesh.scale.set(s, s, s);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.sin(phase * Math.PI) * (isBoosted ? 0.68 : 0.5);
      });
    }

    // Casual potted plant spring wobble
    if (casualPlantRef.current && isPlantWobblingRef.current) {
      plantWobbleTimerRef.current += delta;
      const elapsed = plantWobbleTimerRef.current;
      if (elapsed >= 1.6) {
        isPlantWobblingRef.current = false;
        casualPlantRef.current.rotation.z = 0;
        casualPlantRef.current.rotation.x = 0;
      } else {
        const decay = Math.exp(-3.2 * elapsed);
        casualPlantRef.current.rotation.z =
          Math.sin(elapsed * 18) * decay * 0.16;
        casualPlantRef.current.rotation.x =
          Math.cos(elapsed * 14) * decay * 0.09;
      }
    }
  });

  const handleBoardClick = () => {
    onObjectInteract("check_board");
    setShowBoardNote(true);
    if (smaNoteTimerRef.current) clearTimeout(smaNoteTimerRef.current);
    smaNoteTimerRef.current = setTimeout(() => {
      setShowBoardNote(false);
    }, 3500);
  };

  const handleNotebookClick = () => {
    onObjectInteract("write_fast");
    setShowNotebookNote(true);
    if (notebookNoteTimerRef.current)
      clearTimeout(notebookNoteTimerRef.current);
    notebookNoteTimerRef.current = setTimeout(() => {
      setShowNotebookNote(false);
    }, 2600);
  };

  const handleDeskLampClick = () => {
    lampSwitchTimerRef.current = 0;
    isLampSwitchingRef.current = true;
    onToggleLamp();
  };

  const handleBooksClick = () => {
    onObjectInteract("study_focus");
    setShowStudyCard(true);
    if (studyNoteTimerRef.current) clearTimeout(studyNoteTimerRef.current);
    studyNoteTimerRef.current = setTimeout(() => {
      setShowStudyCard(false);
    }, 3500);
  };

  const handleCoffeeClick = () => {
    coffeeBoostTimerRef.current = 4.2;
    onObjectInteract("drink_coffee");
  };

  const handleMonitorClick = () => {
    setMonitorThemeIdx((prev) => (prev + 1) % MONITOR_THEMES.length);
    onObjectInteract("code_boost");
  };

  const handlePlantClick = () => {
    plantWobbleTimerRef.current = 0;
    isPlantWobblingRef.current = true;
    onObjectInteract("relax_vibe");
  };

  return (
    <group>
      {/* 4x4 Base Floor Slab */}
      <RoomBox
        position={[0, -0.09, 0]}
        args={[4.0, 0.16, 4.0]}
        color={palette.floorBase}
        roughness={0.88}
        castShadow={false}
      />

      {/* Alternating Subtle Two-Tone Floor Pattern */}
      {palette.isWoodPlank
        ? floorPattern.planks.map((plank) => (
            <RoomBox
              key={`plank-${plank.x}`}
              position={[plank.x, -0.005, 0]}
              args={[0.49, 0.01, 4.0]}
              color={plank.alt ? palette.floorTileA : palette.floorTileB}
              roughness={0.82}
              castShadow={false}
            />
          ))
        : floorPattern.tiles.map((tile) => (
            <RoomBox
              key={`tile-${tile.x}-${tile.z}`}
              position={[tile.x, -0.005, tile.z]}
              args={[0.49, 0.01, 0.49]}
              color={tile.alt ? palette.floorTileA : palette.floorTileB}
              roughness={0.84}
              castShadow={false}
            />
          ))}

      {/* Floor Edge Trim */}
      <RoomBox
        position={[0, -0.18, 0]}
        args={[4.06, 0.04, 4.06]}
        color={palette.floorTrim}
        roughness={0.9}
        castShadow={false}
      />

      {/* L-Shaped Back Walls */}
      <RoomBox
        position={[-1.92, 1.2, 0.08]}
        args={[0.16, 2.4, 3.84]}
        color={palette.wall}
        roughness={0.9}
        castShadow={false}
      />
      <RoomBox
        position={[0, 1.2, -1.92]}
        args={[4.0, 2.4, 0.16]}
        color={palette.wall}
        roughness={0.9}
        castShadow={false}
      />

      {/* Wall Baseboard Trim & Top Edge Molding */}
      <RoomBox
        position={[-1.832, 0.06, 0.08]}
        args={[0.025, 0.12, 3.82]}
        color={palette.wallAccent}
        roughness={0.78}
        castShadow={false}
      />
      <RoomBox
        position={[0.08, 0.06, -1.832]}
        args={[3.84, 0.12, 0.025]}
        color={palette.wallAccent}
        roughness={0.78}
        castShadow={false}
      />
      <RoomBox
        position={[-1.92, 2.41, 0.08]}
        args={[0.19, 0.04, 3.86]}
        color={palette.floorTrim}
        roughness={0.85}
        castShadow={false}
      />
      <RoomBox
        position={[0, 2.41, -1.92]}
        args={[4.04, 0.04, 0.19]}
        color={palette.floorTrim}
        roughness={0.85}
        castShadow={false}
      />

      {/* Theme-Specific Interior Props */}
      <group ref={propsGroupRef}>
        {theme === "sma" && (
          <group>
            {/* Voxel Wall Clock with Hands Above Chalkboard */}
            <group position={[0.05, 2.08, -1.81]}>
              <RoomBox position={[0, 0, 0]} args={[0.36, 0.36, 0.05]} color="#7f5539" />
              <RoomBox position={[0, 0, 0.02]} args={[0.28, 0.28, 0.02]} color="#ffffff" />
              <RoomBox position={[0, 0.045, 0.036]} args={[0.02, 0.095, 0.01]} color="#0f172a" />
              <RoomBox position={[0.035, 0, 0.036]} args={[0.075, 0.02, 0.01]} color="#ef4444" />
              <RoomBox position={[0, 0, 0.04]} args={[0.03, 0.03, 0.01]} color="#334155" />
            </group>

            {/* Interactive Chalkboard on -Z Wall */}
            <group position={[0.05, 1.28, -1.82]}>
              <InteractiveProp
                label="Klik Papan Tulis"
                onInteract={handleBoardClick}
                tooltipPosition={[0, 0.68, 0.15]}
                hoverLift={0.018}
                hoverScale={1.02}
              >
                <RoomBox position={[0, 0, 0]} args={[2.18, 1.08, 0.05]} color="#9c6644" />
                <RoomBox
                  position={[0, 0, 0.025]}
                  args={[2.0, 0.9, 0.02]}
                  color="#1b4332"
                  roughness={0.92}
                />
                <RoomBox position={[0, -0.56, 0.055]} args={[2.22, 0.05, 0.11]} color="#7f5539" />
                <RoomBox position={[-0.55, -0.52, 0.07]} args={[0.11, 0.024, 0.03]} color="#ffffff" />
                <RoomBox position={[-0.38, -0.52, 0.07]} args={[0.09, 0.024, 0.03]} color="#fef08a" />
                <RoomBox position={[0.42, -0.515, 0.07]} args={[0.16, 0.045, 0.06]} color="#334155" />
                <RoomBox position={[0.42, -0.53, 0.07]} args={[0.14, 0.015, 0.05]} color="#cbd5e1" />
                <RoomBox position={[-0.62, 0.24, 0.038]} args={[0.45, 0.03, 0.01]} color="#f8fafc" castShadow={false} />
                <RoomBox position={[-0.5, 0.14, 0.038]} args={[0.68, 0.026, 0.01]} color="#e2e8f0" castShadow={false} />
                <RoomBox position={[-0.58, 0.04, 0.038]} args={[0.5, 0.026, 0.01]} color="#bbf7d0" castShadow={false} />
                <RoomBox position={[-0.45, -0.14, 0.038]} args={[0.35, 0.03, 0.01]} color="#f8fafc" castShadow={false} />
                <RoomBox position={[0.45, 0.2, 0.038]} args={[0.34, 0.14, 0.01]} color="#fef08a" castShadow={false} />
                <RoomBox position={[0.45, 0.06, 0.038]} args={[0.025, 0.12, 0.01]} color="#e2e8f0" castShadow={false} />
                <RoomBox position={[0.45, -0.1, 0.038]} args={[0.42, 0.16, 0.01]} color="#bbf7d0" castShadow={false} />
              </InteractiveProp>

              {showBoardNote && (
                <Html position={[0, 0.12, 0.25]} center style={{ pointerEvents: "none" }}>
                  <div className="w-56 rounded-xl border border-emerald-700/50 bg-[#143326]/95 px-3.5 py-2.5 text-center text-xs leading-snug font-medium text-emerald-50 shadow-xl backdrop-blur-md select-none">
                    Catatan Logika &amp; Algoritma &mdash; Awal mula kenal dunia pemrograman.
                  </div>
                </Html>
              )}
            </group>

            {/* Classroom Window on -X Wall */}
            <group position={[-1.82, 1.45, 0.28]}>
              <RoomBox position={[0, 0, 0]} args={[0.05, 0.98, 1.28]} color="#9c6644" />
              <RoomBox
                position={[0.02, 0, 0]}
                args={[0.02, 0.84, 1.14]}
                color="#fef3c7"
                emissive="#fde68a"
                emissiveIntensity={0.45}
                roughness={0.25}
              />
              <RoomBox position={[0.03, 0, 0]} args={[0.02, 0.86, 0.05]} color="#9c6644" />
              <RoomBox position={[0.03, 0, 0]} args={[0.02, 0.05, 1.16]} color="#9c6644" />
              <RoomBox
                position={[0.85, -1.44, 0]}
                args={[1.1, 0.008, 0.95]}
                color="#fef9c3"
                transparent
                opacity={0.26}
                castShadow={false}
              />
              <pointLight position={[0.35, 0.1, 0]} intensity={0.45} distance={3.5} color="#fde68a" />
            </group>

            {/* Wooden Classroom Chair */}
            <group position={[0, 0, -0.32]}>
              <RoomBox position={[0, 0.36, 0]} args={[0.56, 0.05, 0.52]} color="#b07d4f" />
              <RoomBox position={[-0.22, 0.17, -0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[0.22, 0.17, -0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[-0.22, 0.17, 0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[0.22, 0.17, 0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[-0.22, 0.64, -0.23]} args={[0.06, 0.52, 0.05]} color="#7f5539" />
              <RoomBox position={[0.22, 0.64, -0.23]} args={[0.06, 0.52, 0.05]} color="#7f5539" />
              <RoomBox position={[0, 0.78, -0.23]} args={[0.5, 0.16, 0.05]} color="#b07d4f" />
            </group>

            {/* Wooden Classroom Desk */}
            <group position={[0, 0, 0.42]}>
              <RoomBox position={[0, 0.66, 0]} args={[1.38, 0.06, 0.68]} color="#b07d4f" />
              <RoomBox position={[0, 0.54, 0.04]} args={[1.18, 0.04, 0.52]} color="#9c6644" />
              <RoomBox position={[-0.6, 0.32, -0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[0.6, 0.32, -0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[-0.6, 0.32, 0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[0.6, 0.32, 0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
            </group>

            {/* Interactive Open Notebook on Desk */}
            <group position={[-0.08, 0.69, 0.36]}>
              <InteractiveProp
                label="Buka Buku Catatan"
                onInteract={handleNotebookClick}
                tooltipPosition={[0, 0.26, 0]}
                hoverLift={0.02}
                hoverScale={1.06}
              >
                <RoomBox position={[0, 0.012, 0]} args={[0.46, 0.02, 0.32]} color="#2563eb" />
                <RoomBox position={[-0.105, 0.024, 0]} args={[0.2, 0.015, 0.29]} color="#fffbeb" />
                <RoomBox position={[0.105, 0.024, 0]} args={[0.2, 0.015, 0.29]} color="#fffbeb" />
                <RoomBox position={[-0.105, 0.033, -0.05]} args={[0.14, 0.005, 0.02]} color="#94a3b8" castShadow={false} />
                <RoomBox position={[-0.105, 0.033, 0.02]} args={[0.14, 0.005, 0.02]} color="#94a3b8" castShadow={false} />
                <RoomBox position={[0.105, 0.033, -0.04]} args={[0.13, 0.005, 0.02]} color="#64748b" castShadow={false} />
              </InteractiveProp>

              {showNotebookNote && (
                <Html position={[0, 0.32, 0]} center style={{ pointerEvents: "none" }}>
                  <div className="whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-1.5 text-xs font-medium text-amber-950 shadow-lg backdrop-blur-sm select-none">
                    Menyelesaikan tugas pemrograman dasar!
                  </div>
                </Html>
              )}
            </group>

            {/* Pencil Holder Cup */}
            <group position={[0.44, 0.69, 0.48]}>
              <RoomBox position={[0, 0.07, 0]} args={[0.12, 0.14, 0.12]} color="#3b82f6" />
              <RoomBox position={[0, 0.138, 0]} args={[0.095, 0.01, 0.095]} color="#1e3a8a" />
              <RoomBox position={[-0.02, 0.16, -0.01]} args={[0.022, 0.14, 0.022]} color="#facc15" />
              <RoomBox position={[0.02, 0.17, 0.015]} args={[0.022, 0.16, 0.022]} color="#ef4444" />
              <RoomBox position={[0, 0.15, 0.025]} args={[0.022, 0.12, 0.022]} color="#22c55e" />
            </group>
          </group>
        )}

        {theme === "kuliah" && (
          <group>
            {/* Interactive Tall Wooden Bookshelf */}
            <group position={[-1.56, 0, -0.92]}>
              <InteractiveProp
                label="Lihat Fokus Kuliah"
                onInteract={handleBooksClick}
                tooltipPosition={[0.25, 2.2, 0]}
                hoverLift={0.015}
                hoverScale={1.015}
              >
                <RoomBox position={[0, 1.02, -0.62]} args={[0.42, 2.04, 0.06]} color="#7c4a2d" />
                <RoomBox position={[0, 1.02, 0.62]} args={[0.42, 2.04, 0.06]} color="#7c4a2d" />
                <RoomBox position={[-0.18, 1.02, 0]} args={[0.05, 2.04, 1.24]} color="#5c3620" />
                <RoomBox position={[0, 0.06, 0]} args={[0.4, 0.06, 1.2]} color="#8d5534" />
                <RoomBox position={[0, 0.54, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
                <RoomBox position={[0, 1.04, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
                <RoomBox position={[0, 1.54, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
                <RoomBox position={[0, 2.01, 0]} args={[0.42, 0.06, 1.3]} color="#7c4a2d" />
                <RoomBox position={[0.02, 0.72, -0.45]} args={[0.26, 0.31, 0.08]} color="#1d4ed8" />
                <RoomBox position={[0.02, 0.75, -0.35]} args={[0.26, 0.37, 0.07]} color="#dc2626" />
                <RoomBox position={[0.02, 0.69, -0.25]} args={[0.26, 0.25, 0.09]} color="#f59e0b" />
                <RoomBox position={[0.02, 0.73, -0.14]} args={[0.26, 0.33, 0.08]} color="#0d9488" />
                <RoomBox position={[0.02, 0.7, 0.34]} args={[0.26, 0.27, 0.09]} color="#4f46e5" />
                <RoomBox position={[0.02, 1.2, -0.42]} args={[0.26, 0.27, 0.09]} color="#f97316" />
                <RoomBox position={[0.02, 1.24, -0.3]} args={[0.26, 0.35, 0.08]} color="#3b82f6" />
                <RoomBox position={[0.02, 1.22, 0.16]} args={[0.26, 0.31, 0.08]} color="#0f766e" />
                <RoomBox position={[0.02, 1.26, 0.27]} args={[0.26, 0.39, 0.07]} color="#e11d48" />
                <RoomBox position={[0.02, 1.19, 0.38]} args={[0.26, 0.25, 0.09]} color="#f8fafc" />
                <RoomBox position={[0.02, 1.71, -0.35]} args={[0.26, 0.29, 0.1]} color="#6366f1" />
                <RoomBox position={[0.02, 1.74, -0.22]} args={[0.26, 0.36, 0.08]} color="#ea580c" />
                <RoomBox position={[0.02, 1.69, -0.1]} args={[0.26, 0.25, 0.08]} color="#10b981" />
                <RoomBox position={[0.02, 1.66, 0.26]} args={[0.24, 0.18, 0.22]} color="#eab308" />
              </InteractiveProp>
            </group>

            {/* Campus Corkboard & Notes */}
            <group position={[0.22, 1.48, -1.82]}>
              <RoomBox position={[0, 0, 0]} args={[1.5, 0.88, 0.04]} color="#8d5534" />
              <RoomBox position={[0, 0, 0.02]} args={[1.38, 0.76, 0.02]} color="#d9a066" />
              <RoomBox position={[-0.38, 0.15, 0.035]} args={[0.24, 0.22, 0.01]} color="#fef08a" />
              <RoomBox position={[-0.05, 0.08, 0.035]} args={[0.28, 0.26, 0.01]} color="#bfdbfe" />
              <RoomBox position={[0.35, -0.1, 0.035]} args={[0.26, 0.22, 0.01]} color="#fecaca" />
              <RoomBox position={[-0.32, -0.18, 0.035]} args={[0.32, 0.18, 0.01]} color="#ffffff" />
            </group>

            {/* Study Chair */}
            <group position={[0, 0, -0.32]}>
              <RoomBox position={[0, 0.36, 0]} args={[0.58, 0.05, 0.54]} color="#1e40af" />
              <RoomBox position={[-0.22, 0.17, -0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0.22, 0.17, -0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[-0.22, 0.17, 0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0.22, 0.17, 0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0, 0.68, -0.24]} args={[0.52, 0.42, 0.06]} color="#1e3a8a" />
            </group>

            {/* Study Desk */}
            <group position={[0, 0, 0.42]}>
              <RoomBox position={[0, 0.66, 0]} args={[1.48, 0.06, 0.72]} color="#e6ccb2" />
              <RoomBox position={[-0.66, 0.32, -0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[0.66, 0.32, -0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[-0.66, 0.32, 0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[0.66, 0.32, 0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
            </group>

            {/* Interactive Stack of Reference Books on Desk */}
            <group position={[-0.46, 0.69, 0.42]}>
              <InteractiveProp
                label="Lihat Fokus Kuliah"
                onInteract={handleBooksClick}
                tooltipPosition={[0, 0.36, 0]}
                hoverLift={0.025}
                hoverScale={1.06}
              >
                <RoomBox position={[0, 0.04, 0]} args={[0.34, 0.08, 0.26]} color="#1e40af" />
                <RoomBox position={[0.01, 0.115, -0.01]} args={[0.31, 0.07, 0.24]} color="#dc2626" />
                <RoomBox position={[-0.01, 0.18, 0.01]} args={[0.28, 0.06, 0.22]} color="#f59e0b" />
                <RoomBox position={[0.02, 0.22, 0]} args={[0.24, 0.02, 0.18]} color="#fffbeb" />
              </InteractiveProp>

              {showStudyCard && (
                <Html position={[0, 0.48, 0]} center style={{ pointerEvents: "none" }}>
                  <div className="w-48 rounded-xl border border-blue-200 bg-white/95 px-3 py-2 text-left text-[11px] leading-snug text-slate-800 shadow-lg backdrop-blur-md select-none">
                    <p className="font-bold text-blue-800">Fokus Kuliah:</p>
                    <ul className="mt-1 list-disc pl-3.5 text-slate-600">
                      <li>Sistem Informasi</li>
                      <li>Analisis Bisnis</li>
                      <li>Web Engineering</li>
                    </ul>
                  </div>
                </Html>
              )}
            </group>

            {/* Open Laptop on Desk */}
            <group position={[0.04, 0.69, 0.44]} rotation={[0, -0.15, 0]}>
              <RoomBox position={[0, 0.015, 0]} args={[0.48, 0.025, 0.34]} color="#cbd5e1" roughness={0.35} metalness={0.5} />
              <RoomBox position={[0, 0.03, -0.02]} args={[0.4, 0.008, 0.16]} color="#1e293b" />
              <group position={[0, 0.025, 0.16]} rotation={[-0.35, 0, 0]}>
                <RoomBox position={[0, 0.16, 0]} args={[0.48, 0.32, 0.022]} color="#94a3b8" roughness={0.35} metalness={0.5} />
                <RoomBox
                  position={[0, 0.16, -0.012]}
                  args={[0.43, 0.27, 0.008]}
                  color="#0f172a"
                  emissive="#38bdf8"
                  emissiveIntensity={0.45}
                />
              </group>
            </group>

            {/* Interactive Warm Glowing Study Desk Lamp */}
            <group position={[0.56, 0.69, 0.56]}>
              <InteractiveProp
                label={lampOn ? "Saklar Lampu (Mati)" : "Saklar Lampu (Nyala)"}
                onInteract={handleDeskLampClick}
                tooltipPosition={[-0.06, 0.52, -0.04]}
                hoverLift={0.015}
                hoverScale={1.05}
              >
                <RoomBox position={[0, 0.02, 0]} args={[0.18, 0.04, 0.18]} color="#1e293b" />
                {/* Pressable switch button on lamp base */}
                <mesh ref={deskLampButtonRef} position={[-0.04, 0.045, -0.04]} castShadow>
                  <boxGeometry args={[0.04, 0.02, 0.04]} />
                  <meshStandardMaterial color={lampOn ? "#facc15" : "#64748b"} />
                </mesh>
                <RoomBox position={[0.02, 0.2, 0.02]} args={[0.035, 0.34, 0.035]} color="#475569" />
                <RoomBox position={[-0.04, 0.36, -0.04]} args={[0.16, 0.04, 0.035]} color="#475569" />
                <RoomBox position={[-0.1, 0.3, -0.08]} args={[0.14, 0.1, 0.14]} color="#f59e0b" />
                <RoomBox
                  position={[-0.1, 0.24, -0.08]}
                  args={[0.1, 0.04, 0.1]}
                  color={lampOn ? "#fef08a" : "#94a3b8"}
                  emissive={lampOn ? "#fde047" : "#000000"}
                  emissiveIntensity={lampOn ? 1.25 : 0}
                  castShadow={false}
                />
              </InteractiveProp>
              {lampOn && (
                <pointLight position={[-0.1, 0.2, -0.08]} intensity={0.75} distance={2.8} color="#fde68a" />
              )}
            </group>
          </group>
        )}

        {theme === "kerja" && (
          <group>
            {/* Modern Studio Acoustic Panel & LED Strip */}
            <group position={[0, 1.32, -1.82]}>
              <RoomBox position={[0, 0, 0]} args={[2.3, 1.4, 0.04]} color="#1e293b" />
              <RoomBox position={[-0.8, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[-0.4, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0.4, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0.8, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox
                position={[0, 0.74, 0.03]}
                args={[2.2, 0.04, 0.03]}
                color={activeMonitor.barB}
                emissive={activeMonitor.barB}
                emissiveIntensity={1.1}
                castShadow={false}
              />
            </group>

            {/* Minimalist Wall Shelf */}
            <group position={[-1.76, 1.38, -0.3]}>
              <RoomBox position={[0.06, 0, 0]} args={[0.24, 0.04, 1.1]} color="#1e293b" />
              <RoomBox position={[0.06, 0.09, -0.3]} args={[0.12, 0.14, 0.12]} color="#f8fafc" />
              <RoomBox position={[0.06, 0.2, -0.3]} args={[0.14, 0.1, 0.14]} color="#10b981" />
              <RoomBox position={[-0.04, 0.28, 0.22]} args={[0.03, 0.42, 0.34]} color="#0f172a" />
              <RoomBox position={[-0.02, 0.28, 0.22]} args={[0.02, 0.34, 0.26]} color="#f8fafc" />
              <RoomBox position={[-0.008, 0.28, 0.22]} args={[0.01, 0.16, 0.16]} color={activeMonitor.barB} />
            </group>

            {/* Ergonomic Office Chair */}
            <group position={[0, 0, -0.32]}>
              <RoomBox position={[0, 0.36, 0]} args={[0.58, 0.06, 0.54]} color="#1e293b" />
              <RoomBox position={[0, 0.2, 0]} args={[0.08, 0.28, 0.08]} color="#0f172a" />
              <RoomBox position={[0, 0.05, 0]} args={[0.52, 0.05, 0.1]} color="#0f172a" />
              <RoomBox position={[0, 0.05, 0]} args={[0.1, 0.05, 0.52]} color="#0f172a" />
              <RoomBox position={[0, 0.72, -0.25]} args={[0.5, 0.62, 0.06]} color="#0f172a" />
              <RoomBox position={[0, 0.72, -0.22]} args={[0.42, 0.5, 0.02]} color="#334155" />
            </group>

            {/* Modern Steel-Legged Desk */}
            <group position={[0, 0, 0.45]}>
              <RoomBox position={[0, 0.66, 0]} args={[1.68, 0.06, 0.78]} color="#1e293b" roughness={0.55} />
              <RoomBox position={[-0.75, 0.32, 0]} args={[0.06, 0.64, 0.66]} color="#0f172a" metalness={0.5} />
              <RoomBox position={[0.75, 0.32, 0]} args={[0.06, 0.64, 0.66]} color="#0f172a" metalness={0.5} />
              <RoomBox position={[0.04, 0.693, -0.06]} args={[1.1, 0.008, 0.46]} color="#0f172a" />
            </group>

            {/* Interactive Dual Monitors (cycles VSCode -> Matrix -> Synthwave) */}
            <group position={[-0.05, 0.69, 0.63]}>
              <InteractiveProp
                label={`Ganti Tema Layar (${activeMonitor.name})`}
                onInteract={handleMonitorClick}
                tooltipPosition={[0, 0.64, 0]}
                hoverLift={0.015}
                hoverScale={1.02}
              >
                {/* Left Monitor */}
                <group position={[-0.33, 0, -0.03]} rotation={[0, 2.25, 0]}>
                  <RoomBox position={[0, 0.015, 0]} args={[0.22, 0.03, 0.16]} color="#0f172a" />
                  <RoomBox position={[0, 0.12, -0.04]} args={[0.05, 0.22, 0.04]} color="#0f172a" />
                  <RoomBox position={[0, 0.3, 0]} args={[0.64, 0.38, 0.03]} color="#0f172a" />
                  <RoomBox
                    position={[0, 0.3, 0.018]}
                    args={[0.58, 0.32, 0.01]}
                    color={activeMonitor.screenBg}
                    emissive={activeMonitor.glow}
                    emissiveIntensity={0.42}
                    castShadow={false}
                  />
                  <RoomBox position={[-0.14, 0.39, 0.025]} args={[0.22, 0.024, 0.005]} color={activeMonitor.barA} emissive={activeMonitor.barA} emissiveIntensity={1.25} castShadow={false} />
                  <RoomBox position={[-0.04, 0.33, 0.025]} args={[0.36, 0.024, 0.005]} color={activeMonitor.barB} emissive={activeMonitor.barB} emissiveIntensity={1.2} castShadow={false} />
                  <RoomBox position={[-0.09, 0.27, 0.025]} args={[0.28, 0.024, 0.005]} color={activeMonitor.barC} emissive={activeMonitor.barC} emissiveIntensity={1.15} castShadow={false} />
                  <RoomBox position={[-0.13, 0.21, 0.025]} args={[0.2, 0.024, 0.005]} color={activeMonitor.barD} emissive={activeMonitor.barD} emissiveIntensity={1.1} castShadow={false} />
                </group>

                {/* Right Monitor */}
                <group position={[0.33, 0, 0.03]} rotation={[0, 2.78, 0]}>
                  <RoomBox position={[0, 0.015, 0]} args={[0.22, 0.03, 0.16]} color="#0f172a" />
                  <RoomBox position={[0, 0.12, -0.04]} args={[0.05, 0.22, 0.04]} color="#0f172a" />
                  <RoomBox position={[0, 0.3, 0]} args={[0.64, 0.38, 0.03]} color="#0f172a" />
                  <RoomBox
                    position={[0, 0.3, 0.018]}
                    args={[0.58, 0.32, 0.01]}
                    color={activeMonitor.screenBg}
                    emissive={activeMonitor.glow}
                    emissiveIntensity={0.38}
                    castShadow={false}
                  />
                  <RoomBox position={[-0.1, 0.39, 0.025]} args={[0.26, 0.024, 0.005]} color={activeMonitor.barC} emissive={activeMonitor.barC} emissiveIntensity={1.25} castShadow={false} />
                  <RoomBox position={[-0.03, 0.33, 0.025]} args={[0.36, 0.024, 0.005]} color={activeMonitor.barA} emissive={activeMonitor.barA} emissiveIntensity={1.15} castShadow={false} />
                  <RoomBox position={[-0.08, 0.26, 0.025]} args={[0.24, 0.024, 0.005]} color={activeMonitor.barB} emissive={activeMonitor.barB} emissiveIntensity={1.1} castShadow={false} />
                  <pointLight position={[0, 0.28, -0.2]} intensity={0.5} distance={2.4} color={activeMonitor.glow} />
                </group>
              </InteractiveProp>
            </group>

            {/* Mechanical Keyboard with Accent Keycaps */}
            <group position={[-0.04, 0.705, 0.26]}>
              <RoomBox position={[0, 0, 0]} args={[0.46, 0.024, 0.16]} color="#334155" />
              <RoomBox position={[0, 0.016, 0]} args={[0.42, 0.012, 0.12]} color="#e2e8f0" />
              <RoomBox position={[-0.18, 0.02, -0.04]} args={[0.035, 0.012, 0.03]} color="#f43f5e" />
              <RoomBox position={[0.17, 0.02, 0.01]} args={[0.05, 0.012, 0.03]} color={activeMonitor.barB} />
              <RoomBox position={[0, 0.005, -0.082]} args={[0.44, 0.01, 0.01]} color={activeMonitor.barB} emissive={activeMonitor.barB} emissiveIntensity={0.95} castShadow={false} />
            </group>

            {/* Mouse + Mousepad */}
            <group position={[0.34, 0.7, 0.26]}>
              <RoomBox position={[0, 0.004, 0]} args={[0.2, 0.008, 0.22]} color="#1e293b" castShadow={false} />
              <RoomBox position={[0, 0.02, 0]} args={[0.07, 0.028, 0.11]} color="#f8fafc" />
              <RoomBox position={[0, 0.035, 0.025]} args={[0.015, 0.008, 0.03]} color={activeMonitor.barB} />
            </group>

            {/* Small Desk Succulent Plant */}
            <group position={[-0.68, 0.69, 0.34]}>
              <RoomBox position={[0, 0.055, 0]} args={[0.13, 0.11, 0.13]} color="#f8fafc" />
              <RoomBox position={[0, 0.13, 0]} args={[0.1, 0.06, 0.1]} color="#10b981" />
              <RoomBox position={[0.03, 0.16, 0.02]} args={[0.06, 0.05, 0.06]} color="#34d399" />
            </group>

            {/* Interactive Coffee Mug + Animated Steam Particles */}
            <group position={[0.54, 0.69, 0.38]}>
              <InteractiveProp
                label="Minum Kopi"
                onInteract={handleCoffeeClick}
                tooltipPosition={[0, 0.3, 0]}
                hoverLift={0.025}
                hoverScale={1.08}
              >
                <RoomBox position={[0, 0.065, 0]} args={[0.11, 0.13, 0.11]} color="#f8fafc" roughness={0.3} />
                <RoomBox position={[0, 0.128, 0]} args={[0.085, 0.01, 0.085]} color="#451a03" roughness={0.2} />
                <RoomBox position={[0.065, 0.065, 0]} args={[0.035, 0.065, 0.025]} color="#e2e8f0" />
              </InteractiveProp>
            </group>
            {STEAM_OFFSETS.map((_, idx) => (
              <mesh
                key={`steam-${idx}`}
                ref={(el) => {
                  steamRefs.current[idx] = el;
                }}
                position={[0.54, 0.88 + idx * 0.06, 0.38]}
              >
                <boxGeometry args={[0.04, 0.04, 0.04]} />
                <meshStandardMaterial
                  color="#ffffff"
                  transparent
                  opacity={0.45}
                  roughness={1}
                />
              </mesh>
            ))}
          </group>
        )}

        {theme === "casual" && (
          <group>
            {/* Multi-Tone Framed Square Rug */}
            <RoomBox
              position={[0.12, 0.012, 0.18]}
              args={[2.32, 0.024, 2.22]}
              color="#7dd3fc"
              roughness={0.95}
              castShadow={false}
            />
            <RoomBox
              position={[0.12, 0.018, 0.18]}
              args={[2.12, 0.026, 2.02]}
              color="#e0f2fe"
              roughness={0.95}
              castShadow={false}
            />
            <RoomBox
              position={[0.12, 0.022, 0.18]}
              args={[1.68, 0.024, 1.58]}
              color="#bae6fd"
              roughness={0.95}
              castShadow={false}
            />

            {/* Interactive Corner Floor Lamp */}
            <group position={[-1.42, 0, -1.42]}>
              <InteractiveProp
                label={lampOn ? "Saklar Lampu (Redup)" : "Saklar Lampu (Terang)"}
                onInteract={onToggleLamp}
                tooltipPosition={[0.15, 1.75, 0.15]}
                hoverLift={0.02}
                hoverScale={1.03}
              >
                <RoomBox position={[0, 0.025, 0]} args={[0.32, 0.05, 0.32]} color="#475569" />
                <RoomBox position={[0, 0.72, 0]} args={[0.055, 1.38, 0.055]} color="#334155" />
                <RoomBox
                  position={[0, 1.44, 0]}
                  args={[0.36, 0.28, 0.36]}
                  color={lampOn ? "#fef3c7" : "#94a3b8"}
                  emissive={lampOn ? "#fde68a" : "#000000"}
                  emissiveIntensity={lampOn ? 0.7 : 0}
                />
                <RoomBox position={[0, 1.58, 0]} args={[0.28, 0.04, 0.28]} color="#f59e0b" />
              </InteractiveProp>
              {lampOn && (
                <pointLight position={[0.15, 1.32, 0.15]} intensity={0.85} distance={4.2} color="#fde68a" />
              )}
            </group>

            {/* Cozy Lounge Sofa */}
            <group position={[0.22, 0, -1.28]}>
              <RoomBox position={[-0.78, 0.07, -0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[0.78, 0.07, -0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[-0.78, 0.07, 0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[0.78, 0.07, 0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[0, 0.24, 0]} args={[1.76, 0.2, 0.76]} color="#475569" />
              <RoomBox position={[-0.4, 0.39, 0.04]} args={[0.76, 0.12, 0.64]} color="#64748b" />
              <RoomBox position={[0.4, 0.39, 0.04]} args={[0.76, 0.12, 0.64]} color="#64748b" />
              <RoomBox position={[0, 0.62, -0.3]} args={[1.76, 0.56, 0.18]} color="#475569" />
              <RoomBox position={[-0.82, 0.44, 0]} args={[0.16, 0.32, 0.76]} color="#334155" />
              <RoomBox position={[0.82, 0.44, 0]} args={[0.16, 0.32, 0.76]} color="#334155" />
              <RoomBox position={[-0.56, 0.56, -0.14]} args={[0.26, 0.24, 0.12]} color="#f59e0b" />
              <RoomBox position={[0.56, 0.56, -0.14]} args={[0.26, 0.24, 0.12]} color="#38bdf8" />
            </group>

            {/* Decorative Display Shelf + Interactive Potted Plant */}
            <group position={[-1.48, 0, -0.15]}>
              <RoomBox position={[0, 0.38, 0]} args={[0.56, 0.76, 1.08]} color="#a47148" />
              <RoomBox position={[0.29, 0.56, 0]} args={[0.02, 0.3, 0.96]} color="#8d5534" />
              <RoomBox position={[0.29, 0.2, 0]} args={[0.02, 0.3, 0.96]} color="#8d5534" />

              {/* Interactive Lush Potted Voxel Plant with Spring Wobble */}
              <group position={[0, 0.76, -0.22]}>
                <InteractiveProp
                  label="Sentuh Tanaman"
                  onInteract={handlePlantClick}
                  tooltipPosition={[0, 0.78, 0]}
                  hoverLift={0.02}
                  hoverScale={1.06}
                >
                  <RoomBox position={[0, 0.12, 0]} args={[0.28, 0.24, 0.28]} color="#ea580c" />
                  <RoomBox position={[0, 0.23, 0]} args={[0.24, 0.04, 0.24]} color="#451a03" />
                  <group ref={casualPlantRef} position={[0, 0.24, 0]}>
                    <RoomBox position={[0, 0.15, 0]} args={[0.14, 0.32, 0.14]} color="#15803d" />
                    <RoomBox position={[0.12, 0.18, 0.08]} args={[0.18, 0.18, 0.18]} color="#22c55e" />
                    <RoomBox position={[-0.12, 0.24, -0.04]} args={[0.16, 0.2, 0.16]} color="#4ade80" />
                    <RoomBox position={[0.06, 0.32, -0.02]} args={[0.15, 0.14, 0.15]} color="#16a34a" />
                  </group>
                </InteractiveProp>
              </group>

              {/* Decorative Display Books & Mini Statue */}
              <RoomBox position={[0.02, 0.82, 0.22]} args={[0.22, 0.12, 0.28]} color="#1e3a5f" />
              <RoomBox position={[0.02, 0.91, 0.22]} args={[0.2, 0.06, 0.24]} color="#fef08a" />
              <RoomBox position={[0.04, 0.83, 0.44]} args={[0.1, 0.14, 0.1]} color="#f59e0b" />
            </group>

            {/* Framed Minimalist Wall Art */}
            <group position={[0.22, 1.52, -1.82]}>
              <RoomBox position={[0, 0, 0]} args={[1.05, 0.68, 0.04]} color="#7c4a2d" />
              <RoomBox position={[0, 0, 0.02]} args={[0.93, 0.56, 0.02]} color="#ffffff" />
              <RoomBox position={[-0.18, 0.02, 0.032]} args={[0.26, 0.26, 0.01]} color="#38bdf8" />
              <RoomBox position={[0.18, -0.06, 0.032]} args={[0.24, 0.24, 0.01]} color="#f59e0b" />
            </group>
          </group>
        )}
      </group>
    </group>
  );
}
