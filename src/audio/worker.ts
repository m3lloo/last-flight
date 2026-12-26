// Renders sounds on another thread, one at a time, in the order they are asked for.
import { render, type Take } from './render';
import { impulse, type RoomId } from './rooms';
export interface Job { key: string; id: string; take: number; /** Only for echoes: the sample rate they must match. */ sr?: number }
export type Done = { key: string; take: Take | null };

const scope = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage(m: Done, t: Transferable[]): void };
scope.onmessage = ({ data: j }) => {
  let take: Take | null = null;
  try {
    if (j.sr) take = impulse(j.id as RoomId, j.sr);
    else { const g = render(j.id, j.take); let r = g.next(); while (!r.done) r = g.next(); take = r.value; }
  } catch { /* the bank marks this sound as missing */ }
  scope.postMessage({ key: j.key, take }, take ? take.ch.map((c) => c.buffer) : []);
};
