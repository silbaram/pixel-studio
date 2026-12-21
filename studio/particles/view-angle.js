// Shortcuts shared by particle editing and the material studies. Keep the
// actual elevation independent of this list, including custom saved values.
const presets = [
  [0, '측면'], [15, '낮게'], [30, '쿼터뷰'],
  [45, '사선'], [60, '높게'], [90, '탑뷰']
];

export function bindViewAngle(slider, output, shortcuts, onAngle) {
  const buttons = new Map();
  for (const [degrees, name] of presets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.angle = String(degrees);
    const label = document.createElement('span');
    label.textContent = name + ' ';
    button.append(label, degrees + '°');
    button.title = name + ' ' + degrees + '°';
    button.setAttribute('aria-label', button.title);
    button.onclick = () => onAngle(degrees, false);
    shortcuts.append(button);
    buttons.set(degrees, button);
  }
  slider.oninput = () => onAngle(Number(slider.value), true);
  return function sync(degrees) {
    if (Number(slider.value) !== degrees) slider.value = degrees;
    output.textContent = degrees + '°';
    slider.setAttribute('aria-valuetext', buttons.get(degrees)?.title ?? output.textContent);
    for (const [angle, button] of buttons) button.setAttribute('aria-pressed', String(angle === degrees));
  };
}
