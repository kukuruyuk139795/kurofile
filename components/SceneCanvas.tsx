"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls, Sparkles } from "@react-three/drei";
import VoxelCharacter, { OutfitType } from "./VoxelCharacter";
import VoxelRoom from "./VoxelRoom";
import {
  playObjectSound,
  playOutfitSound,
  setSoundEnabled,
} from "@/lib/retroAudio";

export interface InteractionEvent {
  type: string;
  id: number;
}

interface SceneCanvasProps {
  outfit: OutfitType;
  dialogText?: string;
}

export default function SceneCanvas({ outfit, dialogText }: SceneCanvasProps) {
  const [interactionEvent, setInteractionEvent] =
    useState<InteractionEvent | null>(null);
  const [lampOn, setLampOn] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const prevOutfitRef = useRef<OutfitType>(outfit);

  useEffect(() => {
    if (prevOutfitRef.current === outfit) return;
    prevOutfitRef.current = outfit;
    playOutfitSound(outfit);
  }, [outfit]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    void setSoundEnabled(next).then(() => {
      if (next) {
        playObjectSound("check_board");
      }
    });
  };

  const handleObjectInteract = (type: string) => {
    setInteractionEvent({ type, id: Date.now() });
    playObjectSound(type);
  };

  const handleToggleLamp = () => {
    setLampOn((prev) => !prev);
    playObjectSound("lamp_toggle");
  };

  const isCasualDimmed = outfit === "casual" && !lampOn;

  return (
    <div className="relative h-full w-full">
      {/* Compact 8-bit audio toggle pill */}
      <button
        type="button"
        onClick={handleToggleSound}
        aria-pressed={soundOn}
        className={`absolute top-14 right-3 z-20 cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition-all lg:top-5 lg:right-5 ${
          soundOn
            ? "border-sky-300 bg-slate-900 text-white"
            : "border-slate-200/85 bg-white/85 text-slate-600 hover:bg-white hover:text-slate-900"
        }`}
      >
        {soundOn ? "🔊 8-Bit SFX" : "🔇 Audio Off"}
      </button>

      <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [5.2, 4.6, 5.2], fov: 32 }}
      className="h-full w-full"
    >
      {/* Soft sky-to-floor bounce illumination (dims gently when casual lamp is off) */}
      <hemisphereLight
        args={["#e0f2fe", "#d6b89c", isCasualDimmed ? 0.28 : 0.55]}
      />

      {/* Gentle ambient base */}
      <ambientLight intensity={isCasualDimmed ? 0.22 : 0.45} />

      {/* Main key light with high-res crisp voxel shadows */}
      <directionalLight
        position={[4.5, 7.2, 4.2]}
        intensity={isCasualDimmed ? 0.72 : 1.55}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-2.4}
        shadow-bias={-0.0005}
      />

      {/* Subtle back rim light so character and prop silhouettes pop cleanly */}
      <directionalLight
        position={[-3.5, 3.8, -3.5]}
        intensity={isCasualDimmed ? 0.25 : 0.45}
        color="#bfdbfe"
      />

      {/* Isometric Living Diorama */}
      <VoxelRoom
        theme={outfit}
        lampOn={lampOn}
        onToggleLamp={handleToggleLamp}
        onObjectInteract={handleObjectInteract}
      />
      <VoxelCharacter
        outfit={outfit}
        dialogText={dialogText}
        interactionEvent={interactionEvent}
      />

      {/* Subtle floating light dust particles inside the diorama */}
      <Sparkles
        position={[0, 1.1, 0]}
        count={25}
        scale={4}
        size={1.5}
        speed={0.2}
        opacity={isCasualDimmed ? 0.2 : 0.35}
        color="#fef9c3"
      />

      <ContactShadows
        position={[0, -0.19, 0]}
        opacity={0.35}
        scale={8}
        blur={2.4}
        far={3}
      />

      <OrbitControls
        target={[0, 0.7, 0]}
        enablePan={false}
        enableZoom={true}
        minDistance={6}
        maxDistance={11}
        minAzimuthAngle={0}
        maxAzimuthAngle={Math.PI / 2}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.4}
      />
    </Canvas>
    </div>
  );
}
