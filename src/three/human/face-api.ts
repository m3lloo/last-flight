// The contract between the face (face.ts, head.ts, hair.ts) and the body (human.ts, body.ts, motion.ts).
import type { CharId, Emotion } from '../../story/catalog';
import type { Mesher } from './mesh';

/** Small head movements that belong to the expression or to the rhythm of speech. The body adds them to its own neck and head turn. Radians, signs as in bone.rotation: nod = x (+ = down), turn = y (+ = character's left), tilt = z. */
export interface HeadHint { nod: number; turn: number; tilt: number }

export interface FaceModel {
  setEmotion(e: Emotion, seconds: number): void;
  /** Speaking without known words. */ setTalking(on: boolean): void;
  /** Lip-sync to these words over this many seconds, then stop. Text comes before timing: 'm', 'b', 'p' close the lips, 'o' rounds them. */ speak(text: string, seconds: number): void;
  /** Where the eyes should point relative to the head, radians (yaw + = character's left, pitch + = up). The face adds saccades, converges the eyes, and moves the lids with them. */
  setGaze(yaw: number, pitch: number): void;
  /** Sleeping, unconscious or dead: eyes closed, muscles slack. */ setAsleep(on: boolean): void;
  /** 0..1 physical effort or panic: faster breath, open mouth, flared nose. */ setStrain(v: number): void;
  /** Advances the face. Writes moved vertices (metres, rest pose, before skinning) into the arrays. Returns true when something was written. `lod` 0 = close-up, 1 = normal, 2 = far (skip fine work). */
  update(dt: number, t: number, lod: 0 | 1 | 2, pos: Float32Array, nor: Float32Array): boolean;
  /** Vertices that update() may write, so only that part is uploaded. `last` is one past the end. */ readonly first: number; readonly last: number;
  /** Where the bones of the head sit in the rest pose, metres. `top` = highest point of the hair. */ readonly anchors: { eyeL: [number, number, number]; eyeR: [number, number, number]; tail: [number, number, number]; top: number };
  readonly hint: HeadHint;
  /** Rotation of each eye bone this frame, radians: rotation.y = yaw, rotation.x = -pitch. */ readonly eyes: { yawL: number; yawR: number; pitch: number };
  /** 0..1 how strongly a word is stressed right now. Hands and chest use it, so gestures land on the important words. */ readonly stress: number;
  /** For the skin material of personMaterial: uFlush = (blush, red eyes, pale, tears), uPupil = pupil. All 0..1, pupil around 1. */ readonly skin: { blush: number; redEyes: number; pale: number; tears: number; pupil: number };
}

/**
 * Writes head, face, eyes, teeth, ears, neck skin and hair of one person into the mesher and returns the living face.
 * `org` = where the chin-level origin of the head sits in the rest pose (metres), `scale` = metres per centimetre of head (0.01 for an adult of normal size).
 * The neck must run down to 9 cm below `org` so collars can cover its edge. Weights: head, neck, chest, eyeL, eyeR, tail.
 */
export type BuildFace = (m: Mesher, id: CharId | `extra${number}`, org: [number, number, number], scale: number) => FaceModel;
