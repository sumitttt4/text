export interface PhysicsChar {
  id: number;
  char: string;
  // Physics
  x: number;
  y: number;
  prevX: number;
  prevY: number; // for Verlet
  vx: number;
  vy: number;
  rotation: number;
  angularVel: number;
  mass: number;
  // Layout
  homeX: number;
  homeY: number;
  width: number;
  height: number;
  // State
  freed: boolean;
  frozen: boolean;
  connected: boolean; // part of string chain
  opacity: number;
  scale: number;
  color: string;
  // Trail
  trail: Array<{ x: number; y: number; opacity: number }>;
  // Idle animation
  idleOffset: number;
  idlePhase: number;
  // Spring
  springVx: number;
  springVy: number;
  returning: boolean;
}

export interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  opacity: number;
  size: number;
  life: number;
}

export interface PhysicsConfig {
  gravity: number;
  bounciness: number;
  friction: number;
  mouseRadius: number;
  constraintIterations: number;
  stringStiffness: number;
  stringDamping: number;
  windEnabled: boolean;
  windStrength: number;
}

export type InteractionMode =
  | "string"
  | "gravity"
  | "explode"
  | "magnet"
  | "vortex"
  | "freeze"
  | "wind";

export interface Constraint {
  a: number; // index of char a
  b: number; // index of char b
  restLength: number;
  stiffness: number;
}

export interface PhysicsState {
  chars: PhysicsChar[];
  constraints: Constraint[];
  dust: DustParticle[];
  dragIndex: number; // index of the drag handle char (-1 = none)
  mode: InteractionMode;
  config: PhysicsConfig;
}
