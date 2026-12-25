/** Which slat each token has taken. A token's id picks its slot, and the oldest token picks first,
 * so a token nearly always keeps its picture when others come and go. */
export function tokenSlots(
  tokens: readonly { id: string; created_at: string }[],
  count: number,
): Map<string, number> {
  const slots = new Map<string, number>();
  const taken = new Set<number>();
  const oldestFirst = [...tokens].sort(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
  );
  for (const { id } of oldestFirst) {
    let slot = Number.parseInt(id.slice(0, 8), 16) % count || 0;
    // Past `count` tokens, pictures are shared.
    while (taken.has(slot) && taken.size < count) slot = (slot + 1) % count;
    taken.add(slot);
    slots.set(id, slot);
  }
  return slots;
}

/** The slots from `left` on, for a row that shows `left` of ten still standing. */
export const slotsFrom = (left: number, count: number) =>
  new Set(Array.from({ length: Math.max(0, count - left) }, (_, i) => left + i));
