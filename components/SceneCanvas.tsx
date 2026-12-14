"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import VoxelCharacter, { OutfitType } from "./VoxelCharacter";
import VoxelRoom from "./VoxelRoom";

interface SceneCanvasProps {
  outfit: OutfitType;
  dialogText?: string;
}

export default function SceneCanvas({ outfit, dialogText }: SceneCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [5.2, 4.6, 5.2], fov: 32 }}
      className="h-full w-full"
    >
      {/* Soft ambient fill */}
      <ambientLight intensity={0.8} />

      {/* Main key light casting crisp isometric diorama shadows */}
      <directionalLight
        position={[4.5, 7.2, 4.2]}
        intensity={1.55}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-2.4}
        shadow-bias={-0.0005}
      />

      {/* Cool rim/fill light so wall corners & voxel silhouettes stay legible */}
      <directionalLight
        position={[-3.5, 3.8, -3]}
        intensity={0.45}
        color="#bfdbfe"
      />

      {/* Isometric Living Diorama */}
      <VoxelRoom theme={outfit} />
      <VoxelCharacter outfit={outfit} dialogText={dialogText} />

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
  );
}
