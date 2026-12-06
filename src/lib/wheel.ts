// Where the pointer sits on a spinner. Slice 0 starts at the top and the slices run clockwise; the pointer is at the
// top. Pure maths, shared by the wheel and its tests.

/** The slice under the pointer when the wheel has turned `degrees` clockwise. */
export function sliceAt(degrees: number, count: number) {
  // Turning the wheel clockwise brings round what was that many degrees before the pointer.
  const before = (((-degrees) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(before / (360 / count)));
}

/** How far the wheel has to turn clockwise (never less than `from` plus `turns` full turns) to bring slice `index`
    under the pointer. `offset` moves where in the slice it stops: 0 is the middle, -0.5 the start, 0.5 the end. */
export function landing(index: number, count: number, from: number, turns: number, offset = 0) {
  const target = (((-(index + 0.5 + offset) * (360 / count)) % 360) + 360) % 360;
  const more = (((target - from) % 360) + 360) % 360;
  // Only whole turns count: a fraction of a turn would move where the wheel stops.
  return from + Math.floor(turns) * 360 + more;
}
