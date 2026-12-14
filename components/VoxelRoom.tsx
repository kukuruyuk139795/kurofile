"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { OutfitType } from "./VoxelCharacter";

interface VoxelRoomProps {
  theme: OutfitType;
}

interface RoomBoxProps {
  position: [number, number, number];
  args: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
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
      />
    </mesh>
  );
}

interface RoomPalette {
  floor: string;
  floorTrim: string;
  wall: string;
  wallAccent: string;
}

const ROOM_PALETTES: Record<OutfitType, RoomPalette> = {
  sma: {
    floor: "#e8dfd1",
    floorTrim: "#d4c3aa",
    wall: "#fef6e4",
    wallAccent: "#d4a373",
  },
  kuliah: {
    floor: "#d6c3a5",
    floorTrim: "#b08968",
    wall: "#f1f5f9",
    wallAccent: "#1e3a8a",
  },
  kerja: {
    floor: "#334155",
    floorTrim: "#1e293b",
    wall: "#e2e8f0",
    wallAccent: "#475569",
  },
  casual: {
    floor: "#d9b38c",
    floorTrim: "#b68b60",
    wall: "#f8fafc",
    wallAccent: "#cbd5e1",
  },
};

const POP_DURATION = 0.45;

export default function VoxelRoom({ theme }: VoxelRoomProps) {
  const propsGroupRef = useRef<THREE.Group>(null);
  const popTimerRef = useRef<number>(POP_DURATION);
  const prevThemeRef = useRef<OutfitType>(theme);

  const palette = ROOM_PALETTES[theme];

  useEffect(() => {
    if (prevThemeRef.current === theme) {
      return;
    }
    prevThemeRef.current = theme;
    popTimerRef.current = 0;
  }, [theme]);

  useFrame((_, delta) => {
    if (!propsGroupRef.current) return;

    if (popTimerRef.current < POP_DURATION) {
      popTimerRef.current = Math.min(
        POP_DURATION,
        popTimerRef.current + delta
      );
      const t = popTimerRef.current / POP_DURATION;
      // Soft easeOutBack pop-in from 0.88 to 1.0
      const c1 = 1.4;
      const c3 = c1 + 1;
      const eased = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      const scale = THREE.MathUtils.lerp(0.88, 1, eased);
      propsGroupRef.current.scale.set(scale, scale, scale);
    } else {
      propsGroupRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group>
      {/* 4x4 Voxel Floor (top surface at y = 0) */}
      <RoomBox
        position={[0, -0.08, 0]}
        args={[4.0, 0.16, 4.0]}
        color={palette.floor}
        roughness={0.85}
        castShadow={false}
      />
      {/* Floor edge trim */}
      <RoomBox
        position={[0, -0.17, 0]}
        args={[4.04, 0.04, 4.04]}
        color={palette.floorTrim}
        roughness={0.9}
        castShadow={false}
      />

      {/* L-Shaped Back Walls (~2.4 units tall, thin depth) */}
      {/* Back-Left Wall (-X) */}
      <RoomBox
        position={[-1.92, 1.2, 0.08]}
        args={[0.16, 2.4, 3.84]}
        color={palette.wall}
        roughness={0.9}
        castShadow={false}
      />
      {/* Back-Right Wall (-Z) */}
      <RoomBox
        position={[0, 1.2, -1.92]}
        args={[4.0, 2.4, 0.16]}
        color={palette.wall}
        roughness={0.9}
        castShadow={false}
      />

      {/* Wall Baseboard Trim */}
      <RoomBox
        position={[-1.835, 0.06, 0.08]}
        args={[0.02, 0.12, 3.82]}
        color={palette.wallAccent}
        roughness={0.8}
        castShadow={false}
      />
      <RoomBox
        position={[0.08, 0.06, -1.835]}
        args={[3.84, 0.12, 0.02]}
        color={palette.wallAccent}
        roughness={0.8}
        castShadow={false}
      />

      {/* Theme-Specific Interior Props */}
      <group ref={propsGroupRef}>
        {theme === "sma" && (
          <group>
            {/* Dark Green Chalkboard with Wooden Frame on -Z Wall */}
            <group position={[0.05, 1.42, -1.82]}>
              <RoomBox
                position={[0, 0, 0]}
                args={[2.16, 1.12, 0.05]}
                color="#9c6644"
              />
              <RoomBox
                position={[0, 0, 0.025]}
                args={[1.98, 0.94, 0.02]}
                color="#1b4332"
                roughness={0.9}
              />
              {/* Chalk ledge + chalk sticks */}
              <RoomBox
                position={[0, -0.58, 0.05]}
                args={[2.2, 0.05, 0.1]}
                color="#7f5539"
              />
              <RoomBox
                position={[-0.45, -0.54, 0.06]}
                args={[0.12, 0.025, 0.03]}
                color="#f8fafc"
              />
              <RoomBox
                position={[0.35, -0.535, 0.06]}
                args={[0.14, 0.04, 0.05]}
                color="#334155"
              />
              {/* Chalk writing / algorithm flowchart hints */}
              <RoomBox
                position={[-0.55, 0.24, 0.038]}
                args={[0.55, 0.035, 0.01]}
                color="#e2e8f0"
                castShadow={false}
              />
              <RoomBox
                position={[-0.42, 0.12, 0.038]}
                args={[0.8, 0.03, 0.01]}
                color="#bbf7d0"
                castShadow={false}
              />
              <RoomBox
                position={[0.42, -0.05, 0.038]}
                args={[0.42, 0.26, 0.01]}
                color="#fef08a"
                castShadow={false}
              />
            </group>

            {/* Classroom Window & Wall Clock on -X Wall */}
            <group position={[-1.82, 1.45, 0.25]}>
              <RoomBox
                position={[0, 0, 0]}
                args={[0.05, 0.95, 1.25]}
                color="#9c6644"
              />
              <RoomBox
                position={[0.02, 0, 0]}
                args={[0.02, 0.82, 1.12]}
                color="#bae6fd"
                emissive="#bae6fd"
                emissiveIntensity={0.25}
                roughness={0.3}
              />
              <RoomBox
                position={[0.03, 0, 0]}
                args={[0.02, 0.84, 0.05]}
                color="#9c6644"
              />
              <RoomBox
                position={[0.03, 0, 0]}
                args={[0.02, 0.05, 1.14]}
                color="#9c6644"
              />
            </group>
            {/* Classroom Clock */}
            <group position={[-1.82, 2.02, -0.95]}>
              <RoomBox
                position={[0, 0, 0]}
                args={[0.05, 0.34, 0.34]}
                color="#334155"
              />
              <RoomBox
                position={[0.02, 0, 0]}
                args={[0.02, 0.26, 0.26]}
                color="#ffffff"
              />
              <RoomBox
                position={[0.035, 0.04, 0]}
                args={[0.01, 0.09, 0.02]}
                color="#0f172a"
              />
              <RoomBox
                position={[0.035, 0, 0.035]}
                args={[0.01, 0.02, 0.08]}
                color="#ef4444"
              />
            </group>

            {/* Wooden Classroom Chair at [0, 0, -0.32] (seat top y = 0.385) */}
            <group position={[0, 0, -0.32]}>
              <RoomBox
                position={[0, 0.36, 0]}
                args={[0.56, 0.05, 0.52]}
                color="#b07d4f"
              />
              {/* 4 Chair Legs */}
              <RoomBox position={[-0.22, 0.17, -0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[0.22, 0.17, -0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[-0.22, 0.17, 0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              <RoomBox position={[0.22, 0.17, 0.2]} args={[0.06, 0.34, 0.06]} color="#7f5539" />
              {/* Chair Backrest Posts & Slats */}
              <RoomBox position={[-0.22, 0.64, -0.23]} args={[0.06, 0.52, 0.05]} color="#7f5539" />
              <RoomBox position={[0.22, 0.64, -0.23]} args={[0.06, 0.52, 0.05]} color="#7f5539" />
              <RoomBox position={[0, 0.78, -0.23]} args={[0.5, 0.16, 0.05]} color="#b07d4f" />
            </group>

            {/* Wooden Classroom Desk at [0, 0, 0.42] (top y = 0.69) */}
            <group position={[0, 0, 0.42]}>
              <RoomBox
                position={[0, 0.66, 0]}
                args={[1.36, 0.06, 0.68]}
                color="#b07d4f"
              />
              {/* Under-desk compartment */}
              <RoomBox
                position={[0, 0.54, 0.04]}
                args={[1.16, 0.04, 0.52]}
                color="#9c6644"
              />
              {/* 4 Desk Legs */}
              <RoomBox position={[-0.6, 0.32, -0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[0.6, 0.32, -0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[-0.6, 0.32, 0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
              <RoomBox position={[0.6, 0.32, 0.26]} args={[0.07, 0.64, 0.07]} color="#7f5539" />
            </group>

            {/* Open Notebook & Pencil on Desk (resting on y = 0.69) */}
            <group position={[-0.04, 0.69, 0.36]}>
              {/* Notebook Cover */}
              <RoomBox
                position={[0, 0.012, 0]}
                args={[0.46, 0.02, 0.32]}
                color="#2563eb"
              />
              {/* Left & Right Open Pages */}
              <RoomBox
                position={[-0.105, 0.024, 0]}
                args={[0.2, 0.015, 0.29]}
                color="#fffbeb"
              />
              <RoomBox
                position={[0.105, 0.024, 0]}
                args={[0.2, 0.015, 0.29]}
                color="#fffbeb"
              />
              {/* Subtle ink lines */}
              <RoomBox position={[-0.105, 0.033, -0.05]} args={[0.14, 0.005, 0.02]} color="#94a3b8" castShadow={false} />
              <RoomBox position={[-0.105, 0.033, 0.02]} args={[0.14, 0.005, 0.02]} color="#94a3b8" castShadow={false} />
              <RoomBox position={[0.105, 0.033, -0.04]} args={[0.13, 0.005, 0.02]} color="#64748b" castShadow={false} />
            </group>
            {/* Yellow Pencil */}
            <group position={[0.29, 0.705, 0.38]} rotation={[0, -0.35, 0]}>
              <RoomBox position={[0, 0, 0]} args={[0.025, 0.025, 0.22]} color="#facc15" />
              <RoomBox position={[0, 0, -0.12]} args={[0.026, 0.026, 0.03]} color="#f472b6" />
              <RoomBox position={[0, 0, 0.12]} args={[0.015, 0.015, 0.03]} color="#1e293b" />
            </group>
          </group>
        )}

        {theme === "kuliah" && (
          <group>
            {/* Tall Wooden Bookshelf against -X Wall */}
            <group position={[-1.56, 0, -0.92]}>
              {/* Bookshelf Outer Frame */}
              <RoomBox position={[0, 1.02, -0.62]} args={[0.42, 2.04, 0.06]} color="#7c4a2d" />
              <RoomBox position={[0, 1.02, 0.62]} args={[0.42, 2.04, 0.06]} color="#7c4a2d" />
              <RoomBox position={[-0.18, 1.02, 0]} args={[0.05, 2.04, 1.24]} color="#5c3620" />
              {/* Shelves */}
              <RoomBox position={[0, 0.06, 0]} args={[0.4, 0.06, 1.2]} color="#8d5534" />
              <RoomBox position={[0, 0.54, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
              <RoomBox position={[0, 1.04, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
              <RoomBox position={[0, 1.54, 0]} args={[0.4, 0.05, 1.2]} color="#8d5534" />
              <RoomBox position={[0, 2.01, 0]} args={[0.42, 0.06, 1.3]} color="#7c4a2d" />
              {/* Books on Shelves */}
              <RoomBox position={[0.02, 0.72, -0.42]} args={[0.26, 0.32, 0.09]} color="#1d4ed8" />
              <RoomBox position={[0.02, 0.74, -0.31]} args={[0.26, 0.36, 0.08]} color="#dc2626" />
              <RoomBox position={[0.02, 0.7, -0.2]} args={[0.26, 0.28, 0.1]} color="#f59e0b" />
              <RoomBox position={[0.02, 1.22, 0.18]} args={[0.26, 0.32, 0.09]} color="#0f766e" />
              <RoomBox position={[0.02, 1.25, 0.29]} args={[0.26, 0.38, 0.08]} color="#3b82f6" />
              <RoomBox position={[0.02, 1.2, 0.41]} args={[0.26, 0.28, 0.1]} color="#f8fafc" />
              <RoomBox position={[0.02, 1.71, -0.35]} args={[0.26, 0.3, 0.1]} color="#6366f1" />
              <RoomBox position={[0.02, 1.73, -0.22]} args={[0.26, 0.34, 0.09]} color="#ea580c" />
              <RoomBox position={[0.02, 1.66, 0.26]} args={[0.24, 0.18, 0.22]} color="#eab308" />
            </group>

            {/* Campus Corkboard & Notes on -Z Wall */}
            <group position={[0.22, 1.48, -1.82]}>
              <RoomBox position={[0, 0, 0]} args={[1.5, 0.88, 0.04]} color="#8d5534" />
              <RoomBox position={[0, 0, 0.02]} args={[1.38, 0.76, 0.02]} color="#d9a066" />
              <RoomBox position={[-0.38, 0.15, 0.035]} args={[0.24, 0.22, 0.01]} color="#fef08a" />
              <RoomBox position={[-0.05, 0.08, 0.035]} args={[0.28, 0.26, 0.01]} color="#bfdbfe" />
              <RoomBox position={[0.35, -0.1, 0.035]} args={[0.26, 0.22, 0.01]} color="#fecaca" />
              <RoomBox position={[-0.32, -0.18, 0.035]} args={[0.32, 0.18, 0.01]} color="#ffffff" />
            </group>

            {/* Study Chair at [0, 0, -0.32] (seat top y = 0.385) */}
            <group position={[0, 0, -0.32]}>
              <RoomBox position={[0, 0.36, 0]} args={[0.58, 0.05, 0.54]} color="#1e40af" />
              <RoomBox position={[-0.22, 0.17, -0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0.22, 0.17, -0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[-0.22, 0.17, 0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0.22, 0.17, 0.2]} args={[0.05, 0.34, 0.05]} color="#334155" />
              <RoomBox position={[0, 0.68, -0.24]} args={[0.52, 0.42, 0.06]} color="#1e3a8a" />
            </group>

            {/* Study Desk at [0, 0, 0.42] (top y = 0.69) */}
            <group position={[0, 0, 0.42]}>
              <RoomBox position={[0, 0.66, 0]} args={[1.48, 0.06, 0.72]} color="#e6ccb2" />
              <RoomBox position={[-0.66, 0.32, -0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[0.66, 0.32, -0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[-0.66, 0.32, 0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
              <RoomBox position={[0.66, 0.32, 0.28]} args={[0.06, 0.64, 0.06]} color="#334155" />
            </group>

            {/* Stack of Reference Books on Left Side of Desk (y = 0.69) */}
            <group position={[-0.46, 0.69, 0.42]}>
              <RoomBox position={[0, 0.04, 0]} args={[0.34, 0.08, 0.26]} color="#1e40af" />
              <RoomBox position={[0.01, 0.115, -0.01]} args={[0.31, 0.07, 0.24]} color="#dc2626" />
              <RoomBox position={[-0.01, 0.18, 0.01]} args={[0.28, 0.06, 0.22]} color="#f59e0b" />
            </group>

            {/* Open Laptop on Desk (y = 0.69, facing character at -Z & tilted toward camera) */}
            <group position={[0.08, 0.69, 0.44]} rotation={[0, -0.18, 0]}>
              {/* Laptop Base */}
              <RoomBox
                position={[0, 0.015, 0]}
                args={[0.48, 0.025, 0.34]}
                color="#cbd5e1"
                roughness={0.35}
                metalness={0.5}
              />
              {/* Keyboard area */}
              <RoomBox
                position={[0, 0.03, -0.02]}
                args={[0.4, 0.008, 0.16]}
                color="#1e293b"
              />
              {/* Open Screen Lid */}
              <group position={[0, 0.025, 0.16]} rotation={[-0.35, 0, 0]}>
                <RoomBox
                  position={[0, 0.16, 0]}
                  args={[0.48, 0.32, 0.022]}
                  color="#94a3b8"
                  roughness={0.35}
                  metalness={0.5}
                />
                <RoomBox
                  position={[0, 0.16, -0.012]}
                  args={[0.43, 0.27, 0.008]}
                  color="#0f172a"
                  emissive="#38bdf8"
                  emissiveIntensity={0.45}
                />
              </group>
            </group>
          </group>
        )}

        {theme === "kerja" && (
          <group>
            {/* Modern Studio Acoustic Panel & LED Strip on -Z Wall */}
            <group position={[0, 1.32, -1.82]}>
              <RoomBox position={[0, 0, 0]} args={[2.3, 1.4, 0.04]} color="#1e293b" />
              <RoomBox position={[-0.8, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[-0.4, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0.4, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              <RoomBox position={[0.8, 0, 0.025]} args={[0.14, 1.28, 0.02]} color="#475569" />
              {/* Subtle Cyan LED Bar */}
              <RoomBox
                position={[0, 0.74, 0.03]}
                args={[2.2, 0.04, 0.03]}
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={1.1}
                castShadow={false}
              />
            </group>

            {/* Minimalist Wall Shelf & Decor on -X Wall */}
            <group position={[-1.76, 1.38, -0.3]}>
              <RoomBox position={[0.06, 0, 0]} args={[0.24, 0.04, 1.1]} color="#1e293b" />
              {/* Small Desk Succulent */}
              <RoomBox position={[0.06, 0.09, -0.3]} args={[0.12, 0.14, 0.12]} color="#f8fafc" />
              <RoomBox position={[0.06, 0.2, -0.3]} args={[0.14, 0.1, 0.14]} color="#10b981" />
              {/* Geometric Frame */}
              <RoomBox position={[-0.04, 0.28, 0.22]} args={[0.03, 0.42, 0.34]} color="#0f172a" />
              <RoomBox position={[-0.02, 0.28, 0.22]} args={[0.02, 0.34, 0.26]} color="#f8fafc" />
              <RoomBox position={[-0.008, 0.28, 0.22]} args={[0.01, 0.16, 0.16]} color="#38bdf8" />
            </group>

            {/* Ergonomic Office Chair at [0, 0, -0.32] (seat top y = 0.385) */}
            <group position={[0, 0, -0.32]}>
              <RoomBox position={[0, 0.36, 0]} args={[0.58, 0.06, 0.54]} color="#1e293b" />
              {/* Hydraulic center pole & star base */}
              <RoomBox position={[0, 0.2, 0]} args={[0.08, 0.28, 0.08]} color="#0f172a" />
              <RoomBox position={[0, 0.05, 0]} args={[0.52, 0.05, 0.1]} color="#0f172a" />
              <RoomBox position={[0, 0.05, 0]} args={[0.1, 0.05, 0.52]} color="#0f172a" />
              {/* Tall Backrest */}
              <RoomBox position={[0, 0.72, -0.25]} args={[0.5, 0.62, 0.06]} color="#0f172a" />
              <RoomBox position={[0, 0.72, -0.22]} args={[0.42, 0.5, 0.02]} color="#334155" />
            </group>

            {/* Minimalist Studio Desk at [0, 0, 0.45] (top y = 0.69) */}
            <group position={[0, 0, 0.45]}>
              <RoomBox position={[0, 0.66, 0]} args={[1.66, 0.06, 0.78]} color="#1e293b" roughness={0.55} />
              <RoomBox position={[-0.74, 0.32, 0]} args={[0.06, 0.64, 0.66]} color="#0f172a" />
              <RoomBox position={[0.74, 0.32, 0]} args={[0.06, 0.64, 0.66]} color="#0f172a" />
              {/* Desk Mat */}
              <RoomBox position={[0, 0.693, -0.06]} args={[1.05, 0.008, 0.44]} color="#0f172a" />
            </group>

            {/* Dual Monitors with Glowing Blue/Green Code Screens */}
            {/* Left Monitor (angled so glowing screen is visible to character + isometric camera) */}
            <group position={[-0.4, 0.69, 0.6]} rotation={[0, 2.25, 0]}>
              <RoomBox position={[0, 0.015, 0]} args={[0.22, 0.03, 0.16]} color="#0f172a" />
              <RoomBox position={[0, 0.12, -0.04]} args={[0.05, 0.22, 0.04]} color="#0f172a" />
              <RoomBox position={[0, 0.3, 0]} args={[0.64, 0.38, 0.03]} color="#0f172a" />
              <RoomBox
                position={[0, 0.3, 0.018]}
                args={[0.58, 0.32, 0.01]}
                color="#020617"
                emissive="#0ea5e9"
                emissiveIntensity={0.35}
                castShadow={false}
              />
              {/* Code lines */}
              <RoomBox position={[-0.12, 0.38, 0.025]} args={[0.24, 0.025, 0.005]} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} castShadow={false} />
              <RoomBox position={[-0.04, 0.32, 0.025]} args={[0.36, 0.025, 0.005]} color="#34d399" emissive="#34d399" emissiveIntensity={1.1} castShadow={false} />
              <RoomBox position={[-0.08, 0.26, 0.025]} args={[0.28, 0.025, 0.005]} color="#7dd3fc" emissive="#7dd3fc" emissiveIntensity={1.0} castShadow={false} />
              <RoomBox position={[-0.14, 0.2, 0.025]} args={[0.18, 0.025, 0.005]} color="#6ee7b7" emissive="#6ee7b7" emissiveIntensity={1.0} castShadow={false} />
            </group>

            {/* Right Monitor */}
            <group position={[0.28, 0.69, 0.66]} rotation={[0, 2.78, 0]}>
              <RoomBox position={[0, 0.015, 0]} args={[0.22, 0.03, 0.16]} color="#0f172a" />
              <RoomBox position={[0, 0.12, -0.04]} args={[0.05, 0.22, 0.04]} color="#0f172a" />
              <RoomBox position={[0, 0.3, 0]} args={[0.64, 0.38, 0.03]} color="#0f172a" />
              <RoomBox
                position={[0, 0.3, 0.018]}
                args={[0.58, 0.32, 0.01]}
                color="#020617"
                emissive="#10b981"
                emissiveIntensity={0.32}
                castShadow={false}
              />
              {/* Code & terminal bars */}
              <RoomBox position={[-0.1, 0.38, 0.025]} args={[0.26, 0.025, 0.005]} color="#34d399" emissive="#34d399" emissiveIntensity={1.2} castShadow={false} />
              <RoomBox position={[-0.02, 0.32, 0.025]} args={[0.38, 0.025, 0.005]} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.1} castShadow={false} />
              <RoomBox position={[-0.08, 0.25, 0.025]} args={[0.24, 0.025, 0.005]} color="#a7f3d0" emissive="#a7f3d0" emissiveIntensity={1.0} castShadow={false} />
            </group>

            {/* Mechanical Keyboard */}
            <group position={[0, 0.705, 0.26]}>
              <RoomBox position={[0, 0, 0]} args={[0.46, 0.025, 0.16]} color="#334155" />
              <RoomBox position={[0, 0.016, 0]} args={[0.42, 0.012, 0.12]} color="#cbd5e1" />
              <RoomBox position={[0, 0.005, -0.082]} args={[0.44, 0.01, 0.01]} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.9} castShadow={false} />
            </group>

            {/* Small Coffee Mug on Right/Left Desk Side */}
            <group position={[0.54, 0.69, 0.26]}>
              <RoomBox position={[0, 0.065, 0]} args={[0.11, 0.13, 0.11]} color="#f8fafc" roughness={0.3} />
              <RoomBox position={[0, 0.128, 0]} args={[0.085, 0.01, 0.085]} color="#451a03" roughness={0.2} />
              <RoomBox position={[0.065, 0.065, 0]} args={[0.035, 0.065, 0.025]} color="#e2e8f0" />
            </group>
          </group>
        )}

        {theme === "casual" && (
          <group>
            {/* Soft Square Rug in Center (top y = 0.03) */}
            <RoomBox
              position={[0.12, 0.015, 0.18]}
              args={[2.25, 0.03, 2.15]}
              color="#e0f2fe"
              roughness={0.95}
              castShadow={false}
            />
            <RoomBox
              position={[0.12, 0.018, 0.18]}
              args={[1.85, 0.026, 1.75]}
              color="#bae6fd"
              roughness={0.95}
              castShadow={false}
            />

            {/* Cozy Lounge Sofa / Bench against -Z Wall */}
            <group position={[0.15, 0, -1.28]}>
              {/* Sofa Legs */}
              <RoomBox position={[-0.78, 0.07, -0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[0.78, 0.07, -0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[-0.78, 0.07, 0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              <RoomBox position={[0.78, 0.07, 0.28]} args={[0.08, 0.14, 0.08]} color="#7c4a2d" />
              {/* Base & Seat Cushions */}
              <RoomBox position={[0, 0.24, 0]} args={[1.76, 0.2, 0.76]} color="#475569" />
              <RoomBox position={[-0.4, 0.39, 0.04]} args={[0.76, 0.12, 0.64]} color="#64748b" />
              <RoomBox position={[0.4, 0.39, 0.04]} args={[0.76, 0.12, 0.64]} color="#64748b" />
              {/* Backrest & Armrests */}
              <RoomBox position={[0, 0.62, -0.3]} args={[1.76, 0.56, 0.18]} color="#475569" />
              <RoomBox position={[-0.82, 0.44, 0]} args={[0.16, 0.32, 0.76]} color="#334155" />
              <RoomBox position={[0.82, 0.44, 0]} args={[0.16, 0.32, 0.76]} color="#334155" />
              {/* Accent Cushions */}
              <RoomBox position={[-0.56, 0.56, -0.14]} args={[0.26, 0.24, 0.12]} color="#f59e0b" />
              <RoomBox position={[0.56, 0.56, -0.14]} args={[0.26, 0.24, 0.12]} color="#38bdf8" />
            </group>

            {/* Small Cabinet Shelf + Potted Voxel Plant against -X Wall */}
            <group position={[-1.48, 0, -0.25]}>
              <RoomBox position={[0, 0.38, 0]} args={[0.56, 0.76, 0.96]} color="#a47148" />
              <RoomBox position={[0.29, 0.56, 0]} args={[0.02, 0.3, 0.86]} color="#8d5534" />
              <RoomBox position={[0.29, 0.2, 0]} args={[0.02, 0.3, 0.86]} color="#8d5534" />
              {/* Voxel Terracotta Pot */}
              <RoomBox position={[0, 0.88, -0.18]} args={[0.26, 0.24, 0.26]} color="#ea580c" />
              <RoomBox position={[0, 0.99, -0.18]} args={[0.22, 0.04, 0.22]} color="#451a03" />
              {/* Lush Voxel Plant Leaves */}
              <RoomBox position={[0, 1.14, -0.18]} args={[0.14, 0.28, 0.14]} color="#16a34a" />
              <RoomBox position={[0.1, 1.18, -0.12]} args={[0.16, 0.16, 0.16]} color="#22c55e" />
              <RoomBox position={[-0.1, 1.22, -0.22]} args={[0.15, 0.18, 0.15]} color="#4ade80" />
              {/* Cozy Desk Lamp / Books on Shelf */}
              <RoomBox position={[0.02, 0.82, 0.22]} args={[0.22, 0.12, 0.28]} color="#1e3a5f" />
              <RoomBox position={[0.02, 0.91, 0.22]} args={[0.2, 0.06, 0.24]} color="#fef08a" />
            </group>

            {/* Framed Minimalist Wall Art on -Z Wall */}
            <group position={[0.15, 1.52, -1.82]}>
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
