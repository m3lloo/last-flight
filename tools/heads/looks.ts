// Prints who looks how, for tools/heads/bake.py
import { NAMES } from '../../src/story/catalog'; import { lookOf } from '../../src/three/human/looks';
const ids = Object.keys(NAMES as object); const o: Record<string, unknown> = {}; for (const id of ids) { try { o[id] = lookOf(id as never).head; } catch { /* not a person */ } } console.log(JSON.stringify(o));
