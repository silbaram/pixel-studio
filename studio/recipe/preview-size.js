// Earlier stage packages shifted the fireball path but kept its size only in the handoff.
export function scenarioPreviewSize(scenario,preview) {
  const {width, height} = preview ?? {};
  const valid = n => Number.isInteger(n) && n >= 8 && n <= 1024;
  if (valid(width) && valid(height)) return {width, height};
  const first = scenario?.events[0]?.event;
  if (scenario?.id === 'fireball' && first?.type === 'shot' && first.x === 256 && first.y === 260)
    return {width:768, height:560};
  return {width:400, height:216};
}
