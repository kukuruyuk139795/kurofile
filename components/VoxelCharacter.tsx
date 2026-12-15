"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { InteractionEvent } from "./SceneCanvas";
import { playObjectSound } from "@/lib/retroAudio";

export type OutfitType = "casual" | "sma" | "kuliah" | "kerja";

interface VoxelCharacterProps {
  outfit: OutfitType;
  dialogText?: string;
  interactionEvent?: InteractionEvent | null;
}

interface OutfitPalette {
  top: string;
  topAccent: string;
  innerShirt: string;
  pants: string;
  shoes: string;
  shoeSole: string;
  dialog: string;
}

export const OUTFIT_CONFIG: Record<OutfitType, OutfitPalette> = {
  casual: {
    top: "#1e3a5f",
    topAccent: "#172e4d",
    innerShirt: "#e2e8f0",
    pants: "#1f2937",
    shoes: "#334155",
    shoeSole: "#ffffff",
    dialog: "Mode santai! Halo, selamat datang di portofolio saya.",
  },
  sma: {
    top: "#f8fafc",
    topAccent: "#3b82f6",
    innerShirt: "#ffffff",
    pants: "#60a5fa",
    shoes: "#111827",
    shoeSole: "#030712",
    dialog: "Masa SMA! Mulai kenal logika & komputer.",
  },
  kuliah: {
    top: "#1e40af",
    topAccent: "#f59e0b",
    innerShirt: "#f8fafc",
    pants: "#2563eb",
    shoes: "#e2e8f0",
    shoeSole: "#ffffff",
    dialog: "Masa kuliah! Eksplorasi coding, algoritma & proyek seru.",
  },
  kerja: {
    top: "#1e293b",
    topAccent: "#475569",
    innerShirt: "#f1f5f9",
    pants: "#0f172a",
    shoes: "#09090b",
    shoeSole: "#020617",
    dialog: "Mode kerja! Siap merancang & membangun produk digital.",
  },
};

const SKIN_COLOR = "#fbd3b6";
const SKIN_SHADE = "#f1bfa0";
const HAIR_COLOR = "#1f1d2b";
const HAIR_HIGHLIGHT = "#333044";

const CLICK_WAVE_DURATION = 3.0;
const TRANSITION_DURATION = 0.75;
const BUBBLE_DURATION_MS = 3000;

interface VoxelBoxProps {
  position: [number, number, number];
  args: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function VoxelBox({
  position,
  args,
  color,
  roughness = 0.75,
  metalness = 0.05,
  castShadow = true,
  receiveShadow = true,
}: VoxelBoxProps) {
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
      />
    </mesh>
  );
}

export default function VoxelCharacter({
  outfit,
  dialogText,
  interactionEvent,
}: VoxelCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);

  const behaviorTimerRef = useRef<number>(0);
  const actionTimerRef = useRef<number>(0);
  const isInteractiveWaveRef = useRef<boolean>(false);
  const transitionTimerRef = useRef<number>(0);
  const isTransitioningRef = useRef<boolean>(false);
  const prevOutfitRef = useRef<OutfitType>(outfit);
  const lastInteractionIdRef = useRef<number | null>(null);
  const objectReactionRef = useRef<{
    type: string;
    elapsed: number;
    duration: number;
  } | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isThinkingRef = useRef(false);
  const isMountedRef = useRef(true);

  const [hovered, setHovered] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [bubbleMessage, setBubbleMessage] = useState(
    () => dialogText ?? OUTFIT_CONFIG[outfit].dialog
  );

  const palette = OUTFIT_CONFIG[outfit];

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (bubbleTimerRef.current) {
        clearTimeout(bubbleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prevOutfitRef.current === outfit) {
      return;
    }
    prevOutfitRef.current = outfit;

    behaviorTimerRef.current = 0;
    transitionTimerRef.current = 0;
    isTransitioningRef.current = true;
    isInteractiveWaveRef.current = false;
    objectReactionRef.current = null;

    const nextText = dialogText ?? OUTFIT_CONFIG[outfit].dialog;
    const openTimer = setTimeout(() => {
      setBubbleMessage(nextText);
      setShowBubble(true);
    }, 0);

    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = setTimeout(() => {
      setShowBubble(false);
    }, BUBBLE_DURATION_MS);

    return () => {
      clearTimeout(openTimer);
    };
  }, [outfit, dialogText]);

  useEffect(() => {
    if (
      !interactionEvent ||
      interactionEvent.id === lastInteractionIdRef.current
    ) {
      return;
    }
    lastInteractionIdRef.current = interactionEvent.id;
    isInteractiveWaveRef.current = false;

    const reactionConfig: Record<
      string,
      { duration: number; dialog?: string }
    > = {
      check_board: {
        duration: 2.5,
        dialog: "Materi algoritma hari ini seru juga!",
      },
      write_fast: {
        duration: 3.0,
      },
      study_focus: {
        duration: 3.0,
      },
      drink_coffee: {
        duration: 2.0,
        dialog: "Kopi dulu biar ide ngalir!",
      },
      code_boost: {
        duration: 3.0,
        dialog: "Compiling kode... gas terus!",
      },
      relax_vibe: {
        duration: 2.5,
        dialog: "Santai sejenak sebelum lanjut ngoding!",
      },
    };

    const config = reactionConfig[interactionEvent.type];
    if (!config) return;

    objectReactionRef.current = {
      type: interactionEvent.type,
      elapsed: 0,
      duration: config.duration,
    };

    let openTimer: ReturnType<typeof setTimeout> | undefined;
    if (config.dialog) {
      const dialogTextForEvent = config.dialog;
      openTimer = setTimeout(() => {
        setBubbleMessage(dialogTextForEvent);
        setShowBubble(true);
      }, 0);

      if (bubbleTimerRef.current) {
        clearTimeout(bubbleTimerRef.current);
      }
      bubbleTimerRef.current = setTimeout(() => {
        setShowBubble(false);
      }, BUBBLE_DURATION_MS);
    }

    return () => {
      if (openTimer) clearTimeout(openTimer);
    };
  }, [interactionEvent]);

  const handleCharacterClick = async (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isThinkingRef.current) return;

    isThinkingRef.current = true;
    actionTimerRef.current = 0;
    isInteractiveWaveRef.current = true;
    objectReactionRef.current = null;
    playObjectSound("jump");

    setBubbleMessage("Sebentar, lagi mikir...");
    setShowBubble(true);

    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
    }

    try {
      const response = await fetch(
        `/api/character-chat?outfit=${encodeURIComponent(outfit)}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("Failed to fetch character chat");
      }

      const data = (await response.json()) as { message?: unknown };
      if (!isMountedRef.current) return;

      const nextMessage =
        typeof data.message === "string" && data.message.trim()
          ? data.message.trim()
          : "Lagi santai di kamar nih! Selamat datang!";
      setBubbleMessage(nextMessage);
    } catch {
      if (!isMountedRef.current) return;
      setBubbleMessage("Lagi santai di kamar nih! Selamat datang!");
    } finally {
      isThinkingRef.current = false;
      if (isMountedRef.current) {
        setShowBubble(true);
        if (bubbleTimerRef.current) {
          clearTimeout(bubbleTimerRef.current);
        }
        bubbleTimerRef.current = setTimeout(() => {
          setShowBubble(false);
        }, BUBBLE_DURATION_MS);
      }
    }
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-10 * delta);
    const fastDamp = 1 - Math.exp(-16 * delta);
    const isSeated = outfit !== "casual";

    behaviorTimerRef.current += delta;
    const bt = behaviorTimerRef.current;

    // 1. Determine base diorama placement (seated in chair vs standing on rug)
    const basePosX = isSeated ? 0 : 0.12;
    const basePosY = isSeated ? -0.12 : 0.03;
    const basePosZ = isSeated ? -0.32 : 0.18;

    // 2. Autonomous Behavior State Machine per outfit mode
    let headTargetYaw = 0;
    let headTargetPitch = 0;
    let upperBodyTargetYaw = 0;
    let upperBodyTargetPitch = 0;
    let rightArmTargetX = 0;
    let rightArmTargetZ = -0.05 + Math.sin(t * 2.4) * 0.025;
    let leftArmTargetX = 0;
    let leftArmTargetZ = 0.05 - Math.sin(t * 2.4) * 0.025;
    let autoWaving = false;

    if (outfit === "sma") {
      // Cycle 11.5s: writing (0-4.5) -> looking_board (4.5-6.8) -> writing (6.8-9.0) -> wave_viewer (9.0-11.5)
      const cycle = bt % 11.5;
      if (cycle >= 9.0) {
        autoWaving = true;
        headTargetYaw = 0.55;
        headTargetPitch = -0.08;
        leftArmTargetX = -0.82;
        leftArmTargetZ = -0.12;
      } else if (cycle >= 4.5 && cycle < 6.8) {
        // looking_board: glance back toward chalkboard
        upperBodyTargetYaw = -0.36;
        headTargetYaw = -0.88;
        headTargetPitch = -0.14;
        rightArmTargetX = -0.92;
        rightArmTargetZ = 0.06;
        leftArmTargetX = -0.88;
        leftArmTargetZ = -0.1;
      } else {
        // writing: small pen movement over notebook
        upperBodyTargetPitch = 0.08;
        headTargetYaw = 0.06 + Math.sin(bt * 1.4) * 0.04;
        headTargetPitch = 0.34;
        rightArmTargetX = -1.08 + Math.sin(bt * 8.5) * 0.05;
        rightArmTargetZ = 0.12 + Math.cos(bt * 6.5) * 0.07;
        leftArmTargetX = -0.98;
        leftArmTargetZ = -0.14;
      }
    } else if (outfit === "kuliah") {
      // Cycle 11.5s: reading_typing (0-9.0, with occasional glance to book stack 4.5-6.5) -> wave_viewer (9.0-11.5)
      const cycle = bt % 11.5;
      if (cycle >= 9.0) {
        autoWaving = true;
        headTargetYaw = 0.55;
        headTargetPitch = -0.08;
        leftArmTargetX = -0.82;
        leftArmTargetZ = -0.08;
      } else {
        const glancingBooks = cycle >= 4.5 && cycle < 6.5;
        upperBodyTargetPitch = 0.06;
        headTargetYaw = glancingBooks ? -0.45 : 0.08 + Math.sin(bt * 1.2) * 0.06;
        headTargetPitch = glancingBooks ? 0.22 : 0.28;
        rightArmTargetX = -1.04 + Math.sin(bt * 10) * 0.05;
        rightArmTargetZ = 0.06;
        leftArmTargetX = -1.04 + Math.cos(bt * 10) * 0.05;
        leftArmTargetZ = -0.06;
      }
    } else if (outfit === "kerja") {
      // Cycle 12.0s: coding (0-5.2) -> sip_coffee (5.2-7.4) -> coding (7.4-9.5) -> wave_viewer (9.5-12.0)
      const cycle = bt % 12.0;
      if (cycle >= 9.5) {
        autoWaving = true;
        headTargetYaw = 0.55;
        headTargetPitch = -0.08;
        leftArmTargetX = -0.85;
        leftArmTargetZ = -0.05;
      } else if (cycle >= 5.2 && cycle < 7.4) {
        // sip_coffee: lift left hand toward mouth
        headTargetYaw = 0.16;
        headTargetPitch = -0.18;
        rightArmTargetX = -0.9;
        rightArmTargetZ = 0.05;
        leftArmTargetX = -1.55;
        leftArmTargetZ = -0.28;
      } else {
        // coding: brisk dual-hand typing + scanning dual monitors
        const monitorSwitch = Math.sin(bt * 1.1) > 0 ? 0.24 : -0.34;
        upperBodyTargetPitch = 0.05;
        headTargetYaw = monitorSwitch;
        headTargetPitch = 0.12;
        rightArmTargetX = -1.06 + Math.sin(bt * 14) * 0.065;
        rightArmTargetZ = 0.05;
        leftArmTargetX = -1.06 - Math.sin(bt * 14) * 0.065;
        leftArmTargetZ = -0.05;
      }
    } else {
      // 'casual' cycle 11.5s: idle_look (0-9.0) -> wave_viewer (9.0-11.5)
      const cycle = bt % 11.5;
      if (cycle >= 9.0) {
        autoWaving = true;
        headTargetYaw = 0.52;
        headTargetPitch = -0.06;
      } else {
        // Gentle room look-around blended with cursor tracking when hovering
        const lookWander = Math.sin(bt * 0.85) * 0.36;
        const pointerYaw = hovered
          ? THREE.MathUtils.clamp(state.pointer.x * 0.55, -0.55, 0.55)
          : lookWander;
        const pointerPitch = hovered
          ? THREE.MathUtils.clamp(-state.pointer.y * 0.25, -0.25, 0.25)
          : Math.sin(bt * 0.6) * 0.08;
        headTargetYaw = pointerYaw;
        headTargetPitch = pointerPitch;
      }
    }

    // 3. Click interactive wave & diorama object reactions
    let clickJumpHeight = 0;
    let clickUpperLift = 0;
    let waveActive = autoWaving;
    let waveTime = bt;
    let waveStrength = 1;
    let isOverrideWave = false;

    if (objectReactionRef.current) {
      objectReactionRef.current.elapsed += delta;
      const { type, elapsed, duration } = objectReactionRef.current;

      if (elapsed >= duration) {
        objectReactionRef.current = null;
      } else {
        waveActive = false;
        if (type === "check_board") {
          upperBodyTargetYaw = -0.38;
          upperBodyTargetPitch = 0;
          headTargetYaw = -0.92;
          headTargetPitch = -0.14;
          rightArmTargetX = -0.85;
          rightArmTargetZ = 0.06;
          leftArmTargetX = -0.85;
          leftArmTargetZ = -0.08;
        } else if (type === "write_fast") {
          upperBodyTargetPitch = 0.12;
          upperBodyTargetYaw = 0;
          headTargetYaw = 0.06;
          headTargetPitch = 0.38;
          rightArmTargetX = -1.12 + Math.sin(elapsed * 22) * 0.08;
          rightArmTargetZ = 0.14 + Math.cos(elapsed * 18) * 0.1;
          leftArmTargetX = -0.98;
          leftArmTargetZ = -0.14;
        } else if (type === "study_focus") {
          upperBodyTargetPitch = 0.1;
          upperBodyTargetYaw = 0;
          headTargetYaw = Math.sin(elapsed * 2.5) * 0.18;
          headTargetPitch = 0.34;
          rightArmTargetX = -1.08 + Math.sin(elapsed * 18) * 0.08;
          rightArmTargetZ = 0.06;
          leftArmTargetX = -1.08 - Math.sin(elapsed * 18) * 0.08;
          leftArmTargetZ = -0.06;
        } else if (type === "drink_coffee") {
          // Lift right arm up near mouth as if sipping coffee
          upperBodyTargetPitch = 0;
          upperBodyTargetYaw = -0.05;
          headTargetYaw = -0.08;
          headTargetPitch = -0.18;
          rightArmTargetX = -1.72;
          rightArmTargetZ = 0.42;
          leftArmTargetX = -0.85;
          leftArmTargetZ = -0.06;
        } else if (type === "code_boost") {
          upperBodyTargetPitch = 0.08;
          upperBodyTargetYaw = 0;
          headTargetYaw = Math.sin(elapsed * 3.2) * 0.28;
          headTargetPitch = 0.14;
          rightArmTargetX = -1.08 + Math.sin(elapsed * 24) * 0.095;
          rightArmTargetZ = 0.06;
          leftArmTargetX = -1.08 - Math.sin(elapsed * 24) * 0.095;
          leftArmTargetZ = -0.06;
        } else if (type === "relax_vibe") {
          waveActive = true;
          isOverrideWave = true;
          waveTime = elapsed;
          waveStrength =
            elapsed > duration - 0.35 ? (duration - elapsed) / 0.35 : 1;
          headTargetYaw = 0.52;
          headTargetPitch = -0.08;
          upperBodyTargetYaw = 0.1;
          if (!isSeated && elapsed < 0.45) {
            clickJumpHeight = Math.sin((elapsed / 0.45) * Math.PI) * 0.28;
          }
        }
      }
    }

    if (isInteractiveWaveRef.current) {
      actionTimerRef.current += delta;
      const elapsed = actionTimerRef.current;

      if (elapsed >= CLICK_WAVE_DURATION) {
        isInteractiveWaveRef.current = false;
      } else {
        waveActive = true;
        isOverrideWave = true;
        waveTime = elapsed;
        waveStrength =
          elapsed > CLICK_WAVE_DURATION - 0.35
            ? (CLICK_WAVE_DURATION - elapsed) / 0.35
            : 1;

        headTargetYaw = 0.55;
        headTargetPitch = -0.08;
        upperBodyTargetYaw = 0.12;
        upperBodyTargetPitch = 0;

        if (!isSeated && elapsed < 0.45) {
          clickJumpHeight = Math.sin((elapsed / 0.45) * Math.PI) * 0.26;
        } else if (isSeated && elapsed < 0.45) {
          clickUpperLift = Math.sin((elapsed / 0.45) * Math.PI) * 0.05;
        }
      }
    }

    if (waveActive) {
      const waveCycle =
        autoWaving && !isOverrideWave
          ? bt % 12.0 >= 9.5
            ? (bt % 12.0) - 9.5
            : (bt % 11.5) - 9.0
          : waveTime;
      const fadeIn = Math.min(1, waveCycle / 0.25);
      const fadeOut =
        autoWaving && !isOverrideWave
          ? Math.min(1, (2.5 - waveCycle) / 0.3)
          : waveStrength;
      const blend = Math.max(0, Math.min(fadeIn, fadeOut));

      rightArmTargetZ = THREE.MathUtils.lerp(
        rightArmTargetZ,
        -2.3 + Math.sin(waveTime * 14) * 0.32,
        blend
      );
      rightArmTargetX = THREE.MathUtils.lerp(rightArmTargetX, -0.22, blend);
    }

    // 4. Outfit-change hop + 360-degree Y-axis spin
    let transitionJumpHeight = 0;
    let transitionSpinY = 0;
    let transitionLegLift = 0;

    if (isTransitioningRef.current) {
      transitionTimerRef.current += delta;
      const elapsed = transitionTimerRef.current;

      if (elapsed >= TRANSITION_DURATION) {
        isTransitioningRef.current = false;
        transitionTimerRef.current = 0;
      } else {
        const progress = elapsed / TRANSITION_DURATION;
        const easedSpin =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        transitionSpinY = easedSpin * Math.PI * 2;
        transitionJumpHeight = Math.sin(progress * Math.PI) * 0.26;
        if (!isSeated) {
          transitionLegLift = Math.sin(progress * Math.PI) * 0.18;
        }
      }
    }

    // Apply Root Position & Rotation
    if (rootRef.current) {
      const targetY = basePosY + Math.max(clickJumpHeight, transitionJumpHeight);
      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        basePosX,
        damp
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        targetY,
        fastDamp
      );
      rootRef.current.position.z = THREE.MathUtils.lerp(
        rootRef.current.position.z,
        basePosZ,
        damp
      );
      rootRef.current.rotation.y = transitionSpinY;
    }

    // Apply Upper Body breathing + posture twist smoothly
    if (upperBodyRef.current) {
      const targetUpperY =
        0.62 + Math.sin(t * 2.4) * 0.012 + clickUpperLift;
      upperBodyRef.current.position.y = THREE.MathUtils.lerp(
        upperBodyRef.current.position.y,
        targetUpperY,
        fastDamp
      );
      upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.y,
        upperBodyTargetYaw,
        damp
      );
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        upperBodyRef.current.rotation.x,
        upperBodyTargetPitch,
        damp
      );
    }

    // Apply Head Orientation
    if (headRef.current) {
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        headTargetYaw,
        damp
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        headTargetPitch,
        damp
      );
    }

    // Apply Right & Left Arms
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        rightArmTargetZ,
        fastDamp
      );
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        rightArmTargetX,
        fastDamp
      );
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.x,
        leftArmTargetX,
        damp
      );
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.z,
        leftArmTargetZ,
        damp
      );
    }

    // Apply Seated vs Standing Leg Articulation
    const targetHipX = isSeated ? -Math.PI / 2 : transitionLegLift;
    const targetRightHipX = isSeated ? -Math.PI / 2 : -transitionLegLift * 0.6;
    const targetKneeX = isSeated ? Math.PI / 2 : 0;

    if (leftHipRef.current && rightHipRef.current) {
      leftHipRef.current.rotation.x = THREE.MathUtils.lerp(
        leftHipRef.current.rotation.x,
        targetHipX,
        fastDamp
      );
      rightHipRef.current.rotation.x = THREE.MathUtils.lerp(
        rightHipRef.current.rotation.x,
        targetRightHipX,
        fastDamp
      );
    }
    if (leftKneeRef.current && rightKneeRef.current) {
      leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(
        leftKneeRef.current.rotation.x,
        targetKneeX,
        fastDamp
      );
      rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(
        rightKneeRef.current.rotation.x,
        targetKneeX,
        fastDamp
      );
    }
  });

  const renderLeg = (side: "left" | "right") => {
    const x = side === "left" ? 0.14 : -0.14;
    const hipRef = side === "left" ? leftHipRef : rightHipRef;
    const kneeRef = side === "left" ? leftKneeRef : rightKneeRef;
    const isSneaker = outfit === "casual" || outfit === "kuliah";

    return (
      <group ref={hipRef} position={[x, 0.62, 0]}>
        {/* Upper leg / thigh */}
        <VoxelBox
          position={[0, -0.13, 0]}
          args={[0.22, 0.26, 0.24]}
          color={palette.pants}
          roughness={outfit === "kuliah" ? 0.85 : 0.72}
        />

        {/* Articulated Knee Group (pivot at y = -0.24) */}
        <group ref={kneeRef} position={[0, -0.24, 0]}>
          {/* Lower leg / calf */}
          <VoxelBox
            position={[0, -0.115, 0]}
            args={[0.215, 0.21, 0.235]}
            color={palette.pants}
            roughness={outfit === "kuliah" ? 0.85 : 0.72}
          />
          {/* Pants bottom cuff for SMA & Kuliah */}
          {(outfit === "sma" || outfit === "kuliah") && (
            <VoxelBox
              position={[0, -0.21, 0]}
              args={[0.23, 0.04, 0.25]}
              color={outfit === "sma" ? "#3b82f6" : "#1d4ed8"}
              roughness={0.8}
            />
          )}
          {/* White socks visible above loafers in SMA */}
          {outfit === "sma" && (
            <VoxelBox
              position={[0, -0.245, 0.005]}
              args={[0.185, 0.045, 0.205]}
              color="#ffffff"
              roughness={0.85}
            />
          )}
          {/* Shoe upper */}
          <VoxelBox
            position={[0, -0.29, 0.03]}
            args={[0.24, 0.1, 0.3]}
            color={palette.shoes}
            roughness={outfit === "sma" || outfit === "kerja" ? 0.3 : 0.65}
            metalness={outfit === "sma" || outfit === "kerja" ? 0.2 : 0.05}
          />
          {/* Shoe sole */}
          <VoxelBox
            position={[0, -0.36, 0.03]}
            args={[0.245, 0.04, 0.31]}
            color={palette.shoeSole}
            roughness={0.85}
          />
          {/* Sneaker toe-cap accent */}
          {isSneaker && (
            <VoxelBox
              position={[0, -0.31, 0.165]}
              args={[0.2, 0.06, 0.04]}
              color={palette.shoeSole}
              roughness={0.7}
            />
          )}
        </group>
      </group>
    );
  };

  return (
    <group
      ref={rootRef}
      position={[0.12, 0.03, 0.18]}
      onClick={handleCharacterClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
    >
      {/* Speech Bubble above head */}
      {showBubble && (
        <Html
          position={[0, 2.12, 0]}
          center
          style={{ pointerEvents: "none" }}
        >
          <div className="relative w-max max-w-[230px] rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2 text-center text-xs font-medium leading-snug text-slate-800 shadow-lg backdrop-blur-md select-none">
            {bubbleMessage}
            <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-slate-200/90 bg-white/95" />
          </div>
        </Html>
      )}

      {/* Left & Right Legs (hip pivot at y = 0.62) */}
      {renderLeg("right")}
      {renderLeg("left")}

      {/* Upper Body Group (breathing pivot at y = 0.62) */}
      <group ref={upperBodyRef} position={[0, 0.62, 0]}>
        {/* Main Torso */}
        <VoxelBox
          position={[0, 0.28, 0]}
          args={[0.52, 0.56, 0.28]}
          color={palette.top}
          roughness={0.78}
        />

        {/* Waistband / Belt with Silver Buckle for SMA & Kerja */}
        {(outfit === "sma" || outfit === "kerja") && (
          <>
            <VoxelBox
              position={[0, 0.025, 0]}
              args={[0.53, 0.05, 0.29]}
              color="#111827"
              roughness={0.5}
            />
            <VoxelBox
              position={[0, 0.025, 0.148]}
              args={[0.08, 0.052, 0.02]}
              color="#cbd5e1"
              roughness={0.25}
              metalness={0.75}
            />
          </>
        )}

        {/* Outfit-specific Torso Details */}
        {outfit === "casual" && (
          <>
            {/* Hoodie kangaroo pocket */}
            <VoxelBox
              position={[0, 0.13, 0.145]}
              args={[0.32, 0.15, 0.03]}
              color={palette.topAccent}
            />
            {/* Hoodie drawstrings + tips */}
            <VoxelBox
              position={[-0.07, 0.42, 0.148]}
              args={[0.026, 0.16, 0.02]}
              color={palette.innerShirt}
            />
            <VoxelBox
              position={[0.07, 0.42, 0.148]}
              args={[0.026, 0.16, 0.02]}
              color={palette.innerShirt}
            />
            <VoxelBox
              position={[-0.07, 0.33, 0.15]}
              args={[0.032, 0.03, 0.022]}
              color="#94a3b8"
            />
            <VoxelBox
              position={[0.07, 0.33, 0.15]}
              args={[0.032, 0.03, 0.022]}
              color="#94a3b8"
            />
            {/* Folded hood + collar rim at back of neck */}
            <VoxelBox
              position={[0, 0.52, -0.14]}
              args={[0.42, 0.13, 0.12]}
              color={palette.topAccent}
            />
            <VoxelBox
              position={[0, 0.54, 0.09]}
              args={[0.36, 0.05, 0.1]}
              color={palette.topAccent}
            />
          </>
        )}

        {outfit === "sma" && (
          <>
            {/* Button placket & tiny shirt buttons */}
            <VoxelBox
              position={[0, 0.28, 0.142]}
              args={[0.06, 0.46, 0.01]}
              color="#f1f5f9"
            />
            <VoxelBox
              position={[0, 0.14, 0.148]}
              args={[0.022, 0.022, 0.01]}
              color="#94a3b8"
            />
            <VoxelBox
              position={[0, 0.24, 0.148]}
              args={[0.022, 0.022, 0.01]}
              color="#94a3b8"
            />
            {/* Shirt collar */}
            <VoxelBox
              position={[-0.09, 0.54, 0.135]}
              args={[0.12, 0.06, 0.04]}
              color="#e2e8f0"
            />
            <VoxelBox
              position={[0.09, 0.54, 0.135]}
              args={[0.12, 0.06, 0.04]}
              color="#e2e8f0"
            />
            {/* Tie knot, blade & silver tie clip */}
            <VoxelBox
              position={[0, 0.5, 0.15]}
              args={[0.09, 0.07, 0.03]}
              color="#64748b"
            />
            <VoxelBox
              position={[0, 0.34, 0.15]}
              args={[0.075, 0.26, 0.025]}
              color={palette.topAccent}
            />
            <VoxelBox
              position={[0, 0.33, 0.156]}
              args={[0.088, 0.018, 0.022]}
              color="#cbd5e1"
              roughness={0.25}
              metalness={0.75}
            />
            <VoxelBox
              position={[0, 0.19, 0.15]}
              args={[0.05, 0.05, 0.025]}
              color={palette.topAccent}
            />
            {/* Left chest pocket + OSIS trim & mini emblem */}
            <VoxelBox
              position={[0.15, 0.36, 0.145]}
              args={[0.11, 0.12, 0.02]}
              color="#e2e8f0"
            />
            <VoxelBox
              position={[0.15, 0.41, 0.152]}
              args={[0.11, 0.025, 0.015]}
              color="#2563eb"
            />
            <VoxelBox
              position={[0.15, 0.35, 0.155]}
              args={[0.045, 0.045, 0.01]}
              color="#facc15"
            />
          </>
        )}

        {outfit === "kuliah" && (
          <>
            {/* White inner t-shirt visible under open almamater jacket */}
            <VoxelBox
              position={[0, 0.29, 0.142]}
              args={[0.16, 0.5, 0.02]}
              color={palette.innerShirt}
            />
            {/* Neat shirt collar */}
            <VoxelBox
              position={[-0.07, 0.53, 0.146]}
              args={[0.08, 0.055, 0.025]}
              color="#ffffff"
            />
            <VoxelBox
              position={[0.07, 0.53, 0.146]}
              args={[0.08, 0.055, 0.025]}
              color="#ffffff"
            />
            {/* Jacket lapels */}
            <VoxelBox
              position={[-0.12, 0.4, 0.148]}
              args={[0.08, 0.28, 0.025]}
              color="#172554"
            />
            <VoxelBox
              position={[0.12, 0.4, 0.148]}
              args={[0.08, 0.28, 0.025]}
              color="#172554"
            />
            {/* Almamater crest badge */}
            <VoxelBox
              position={[0.17, 0.38, 0.152]}
              args={[0.07, 0.07, 0.02]}
              color={palette.topAccent}
            />
          </>
        )}

        {outfit === "kerja" && (
          <>
            {/* Crisp inner dress shirt */}
            <VoxelBox
              position={[0, 0.31, 0.142]}
              args={[0.15, 0.48, 0.02]}
              color={palette.innerShirt}
            />
            {/* V-neck Shirt collar */}
            <VoxelBox
              position={[-0.06, 0.53, 0.148]}
              args={[0.07, 0.06, 0.025]}
              color="#ffffff"
            />
            <VoxelBox
              position={[0.06, 0.53, 0.148]}
              args={[0.07, 0.06, 0.025]}
              color="#ffffff"
            />
            {/* Blazer lapels */}
            <VoxelBox
              position={[-0.12, 0.38, 0.148]}
              args={[0.08, 0.32, 0.025]}
              color="#334155"
            />
            <VoxelBox
              position={[0.12, 0.38, 0.148]}
              args={[0.08, 0.32, 0.025]}
              color="#334155"
            />
            {/* Pocket square accent */}
            <VoxelBox
              position={[0.16, 0.37, 0.15]}
              args={[0.08, 0.03, 0.02]}
              color="#94a3b8"
            />
          </>
        )}

        {/* Right Arm (character's right = -X, shoulder pivot at y = 0.50) */}
        <group ref={rightArmRef} position={[-0.36, 0.5, 0]}>
          <VoxelBox
            position={[0, -0.17, 0]}
            args={[0.18, 0.36, 0.2]}
            color={palette.top}
          />
          {outfit === "sma" && (
            <VoxelBox
              position={[0, -0.02, 0]}
              args={[0.19, 0.06, 0.21]}
              color="#e2e8f0"
            />
          )}
          <VoxelBox
            position={[0, -0.4, 0]}
            args={[0.16, 0.14, 0.18]}
            color={SKIN_COLOR}
          />
          {/* Small pencil in right hand during SMA study */}
          {outfit === "sma" && (
            <group position={[0, -0.44, 0.1]} rotation={[0.4, 0, 0]}>
              <VoxelBox
                position={[0, 0, 0]}
                args={[0.03, 0.03, 0.18]}
                color="#facc15"
              />
              <VoxelBox
                position={[0, 0, 0.1]}
                args={[0.02, 0.02, 0.03]}
                color="#1e293b"
              />
            </group>
          )}
        </group>

        {/* Left Arm (character's left = +X, shoulder pivot at y = 0.50) */}
        <group ref={leftArmRef} position={[0.36, 0.5, 0]}>
          <VoxelBox
            position={[0, -0.17, 0]}
            args={[0.18, 0.36, 0.2]}
            color={palette.top}
          />
          {outfit === "sma" && (
            <VoxelBox
              position={[0, -0.02, 0]}
              args={[0.19, 0.06, 0.21]}
              color="#e2e8f0"
            />
          )}
          <VoxelBox
            position={[0, -0.4, 0]}
            args={[0.16, 0.14, 0.18]}
            color={SKIN_COLOR}
          />
          {/* Voxel Wristwatch for Kuliah & Kerja */}
          {(outfit === "kuliah" || outfit === "kerja") && (
            <group position={[0, -0.32, 0]}>
              <VoxelBox
                position={[0, 0, 0]}
                args={[0.175, 0.045, 0.195]}
                color="#0f172a"
                roughness={0.4}
              />
              <VoxelBox
                position={[0.088, 0, 0]}
                args={[0.02, 0.055, 0.065]}
                color="#cbd5e1"
                roughness={0.25}
                metalness={0.75}
              />
              <VoxelBox
                position={[0.095, 0, 0]}
                args={[0.01, 0.035, 0.045]}
                color={outfit === "kerja" ? "#38bdf8" : "#1e293b"}
              />
            </group>
          )}
        </group>

        {/* Neck */}
        <VoxelBox
          position={[0, 0.58, 0]}
          args={[0.2, 0.08, 0.2]}
          color={SKIN_SHADE}
        />

        {/* Chibi-proportioned Voxel Head (neck pivot at y = 0.60) */}
        <group ref={headRef} position={[0, 0.6, 0]}>
          {/* Head base */}
          <VoxelBox
            position={[0, 0.33, 0]}
            args={[0.66, 0.62, 0.6]}
            color={SKIN_COLOR}
            roughness={0.7}
          />

          {/* Expressive Eyebrows */}
          <VoxelBox
            position={[-0.14, 0.385, 0.306]}
            args={[0.11, 0.028, 0.018]}
            color={HAIR_COLOR}
            roughness={0.8}
          />
          <VoxelBox
            position={[0.14, 0.385, 0.306]}
            args={[0.11, 0.028, 0.018]}
            color={HAIR_COLOR}
            roughness={0.8}
          />

          {/* Eyes + Eye Catchlights */}
          <VoxelBox
            position={[-0.14, 0.3, 0.305]}
            args={[0.08, 0.1, 0.02]}
            color="#111827"
            roughness={0.3}
          />
          <VoxelBox
            position={[0.14, 0.3, 0.305]}
            args={[0.08, 0.1, 0.02]}
            color="#111827"
            roughness={0.3}
          />
          <VoxelBox
            position={[-0.12, 0.33, 0.316]}
            args={[0.026, 0.026, 0.01]}
            color="#ffffff"
          />
          <VoxelBox
            position={[0.16, 0.33, 0.316]}
            args={[0.026, 0.026, 0.01]}
            color="#ffffff"
          />

          {/* Subtle blush cheeks */}
          <VoxelBox
            position={[-0.21, 0.22, 0.302]}
            args={[0.07, 0.04, 0.01]}
            color="#f4a29e"
          />
          <VoxelBox
            position={[0.21, 0.22, 0.302]}
            args={[0.07, 0.04, 0.01]}
            color="#f4a29e"
          />

          {/* Ears + inner ear shade */}
          <VoxelBox
            position={[-0.34, 0.29, 0]}
            args={[0.045, 0.13, 0.1]}
            color={SKIN_COLOR}
          />
          <VoxelBox
            position={[-0.35, 0.29, 0.01]}
            args={[0.03, 0.07, 0.05]}
            color={SKIN_SHADE}
          />
          <VoxelBox
            position={[0.34, 0.29, 0]}
            args={[0.045, 0.13, 0.1]}
            color={SKIN_COLOR}
          />
          <VoxelBox
            position={[0.35, 0.29, 0.01]}
            args={[0.03, 0.07, 0.05]}
            color={SKIN_SHADE}
          />

          {/* Layered Voxel Hair (sculpted top, textured bangs, sideburns, back) */}
          <VoxelBox
            position={[0, 0.63, 0]}
            args={[0.7, 0.12, 0.64]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[-0.06, 0.7, -0.02]}
            args={[0.42, 0.06, 0.42]}
            color={HAIR_HIGHLIGHT}
            roughness={0.85}
          />
          <VoxelBox
            position={[0.14, 0.695, 0.08]}
            args={[0.2, 0.05, 0.2]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          {/* Back hair with layered depth */}
          <VoxelBox
            position={[0, 0.37, -0.3]}
            args={[0.7, 0.56, 0.08]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[0, 0.44, -0.335]}
            args={[0.56, 0.34, 0.04]}
            color={HAIR_HIGHLIGHT}
            roughness={0.85}
          />
          {/* Side hair & sideburns */}
          <VoxelBox
            position={[-0.33, 0.45, -0.04]}
            args={[0.06, 0.36, 0.54]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[0.33, 0.45, -0.04]}
            args={[0.06, 0.36, 0.54]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[-0.325, 0.36, 0.16]}
            args={[0.05, 0.16, 0.12]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[0.325, 0.36, 0.16]}
            args={[0.05, 0.16, 0.12]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          {/* Textured front bangs */}
          <VoxelBox
            position={[0, 0.54, 0.3]}
            args={[0.66, 0.11, 0.08]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[-0.19, 0.46, 0.308]}
            args={[0.16, 0.09, 0.06]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
          <VoxelBox
            position={[0.02, 0.48, 0.312]}
            args={[0.12, 0.07, 0.05]}
            color={HAIR_HIGHLIGHT}
            roughness={0.85}
          />
          <VoxelBox
            position={[0.19, 0.46, 0.308]}
            args={[0.18, 0.08, 0.06]}
            color={HAIR_COLOR}
            roughness={0.85}
          />
        </group>
      </group>
    </group>
  );
}
