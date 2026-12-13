// Project the current screen normal onto the starting screen's axes. Unlike
// subtracting Euler angles, this still works near vertical and across 0°.
type Pose = Pick<DeviceOrientationEvent, "alpha" | "beta" | "gamma">;
export type Tilt = { x: number; y: number };
const rad = Math.PI / 180;
const { sin, cos, abs, sign } = Math;
const response = (value: number) =>
  sign(value) * Math.min(1, Math.max(0, abs(value) - 0.009) / sin(19 * rad));

export function calibrateTilt() {
  let origin: { a: number; b: number; g: number; screen: number } | undefined;
  return ({ alpha, beta, gamma }: Pose, screen: number, output: Tilt) => {
    if (beta == null || gamma == null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return false;
    const a = alpha != null && Number.isFinite(alpha) ? alpha * rad : 0;
    const b = beta * rad, g = gamma * rad;
    if (!origin || origin.screen !== screen) origin = { a, b, g, screen };
    const heading = a - origin.a;
    const dx = cos(heading) * sin(g) + sin(heading) * sin(b) * cos(g);
    const dy = sin(heading) * sin(g) - cos(heading) * sin(b) * cos(g);
    const dz = cos(b) * cos(g);
    const u = dx * cos(origin.g) + (dy * sin(origin.b) - dz * cos(origin.b)) * sin(origin.g);
    const v = dy * cos(origin.b) + dz * sin(origin.b);
    const angle = screen * rad;
    output.x = response(u * cos(angle) - v * sin(angle));
    output.y = response(u * sin(angle) + v * cos(angle));
    return true;
  };
}

// One calibrated sample for every currently visible renderer, independent of
// React's refresh cycle. Renderers smooth this value in their own frame loops.
export const siteTilt = { x: 0, y: 0, enabled: false };
const listeners = new Set<() => void>();

export function onTiltChange(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function publishTilt(sample: Tilt | null) {
  const x = sample?.x ?? 0;
  const y = sample?.y ?? 0;
  const enabled = sample !== null;
  if (enabled === siteTilt.enabled && x === siteTilt.x && y === siteTilt.y) return;
  Object.assign(siteTilt, { x, y, enabled });
  for (const listener of listeners) listener();
}
