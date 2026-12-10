export function bindViewAngle(slider, output, shortcuts, onAngle) {
  const buttons = new Map();
  for (const [degrees, name] of [[0, '측면'], [45, '사선'], [90, '탑뷰']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name + ' ' + degrees + '°';
    button.onclick = () => onAngle(degrees, false);
    shortcuts.append(button);
    buttons.set(degrees, button);
  }
  slider.oninput = () => onAngle(Number(slider.value), true);
  return function sync(degrees) {
    slider.value = degrees;
    output.textContent = degrees + '°';
    slider.setAttribute('aria-valuetext', buttons.get(degrees)?.textContent ?? output.textContent);
    for (const [angle, button] of buttons) button.setAttribute('aria-pressed', String(angle === degrees));
  };
}
