// Stage transforms live on the binding, never on the shared effect asset.
// The pivot is in source pixels relative to the center of the authored canvas.
export const defaultPlacement = Object.freeze({scale:1, rotation:0, pivotX:0, pivotY:0});
export const placementLimits = Object.freeze({
  scale:[.1, 4], rotation:[-180, 180], pivotX:[-512, 512], pivotY:[-512, 512]
});

export function validatePlacement(value) {
  if (value === undefined) return;
  if (!value || typeof value !== 'object' || Array.isArray(value)
      || ![Object.prototype, null].includes(Object.getPrototypeOf(value))
      || Reflect.ownKeys(value).length !== 4) throw Error('Invalid cue placement');
  for (const [key, [min, max]] of Object.entries(placementLimits)) {
    const number = Object.getOwnPropertyDescriptor(value, key)?.value;
    if (!Number.isFinite(number) || number < min || number > max) throw Error('Invalid placement ' + key);
  }
}

export function placementMatrix(x, y, angle, stretch, placement = defaultPlacement) {
  const radians = (angle + placement.rotation) * Math.PI / 180;
  const c = Math.cos(radians), s = Math.sin(radians);
  const scaleX = stretch * placement.scale, scaleY = placement.scale;
  return {
    x, y, c, s, scaleX, scaleY,
    cx:x - placement.pivotX * scaleX * c + placement.pivotY * scaleY * s,
    cy:y - placement.pivotX * scaleX * s - placement.pivotY * scaleY * c
  };
}
