const noLineStart = /^[、。，．！？：；％…‥）］｝〉》」』】〕〗〙〛’”.,!?;:%)\]}]/u;
const noLineEnd = /[（［｛〈《「『【〔〖〘〚‘“(\[{]$/u;
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' })
  : null;

function textUnits(text) {
  const units = [];
  const segments = segmenter ? segmenter.segment(text) : Array.from(text, (segment) => ({ segment }));
  for (const { segment } of segments) {
    const last = units.at(-1);
    const joinsWord = last && /^[\p{Script=Latin}\d]$/u.test(segment) && /[\p{Script=Latin}\d]$/u.test(last);
    if (last && (noLineEnd.test(last) || noLineStart.test(segment) || joinsWord)) {
      units[units.length - 1] += segment;
    } else {
      units.push(segment);
    }
  }
  return units;
}

export function renderCardText(element, text) {
  const fragment = document.createDocumentFragment();
  for (const unit of textUnits(text)) {
    if (!noLineStart.test(unit.slice(-1)) && !noLineEnd.test(unit[0])) {
      fragment.append(unit);
      continue;
    }
    const span = document.createElement('span');
    span.className = 'card-no-break';
    span.textContent = unit;
    fragment.append(span);
  }
  fragment.normalize();
  element.replaceChildren(fragment);
}

export function wrapCardText(text, maxWidth, measure) {
  const groups = [[]];
  const widthOf = (parts) => measure(parts.join('').trim());
  for (const unit of textUnits(text)) {
    const line = groups.at(-1);
    if (line.length && widthOf([...line, unit]) > maxWidth) groups.push([unit]);
    else line.push(unit);
  }

  const tail = groups.at(-1);
  const beforeTail = groups.at(-2);
  // Give a very short last line enough weight without changing the line count.
  if (beforeTail && widthOf(tail) < maxWidth * .32) {
    while (beforeTail.length > 1 && widthOf(tail) < maxWidth * .32 &&
      widthOf([beforeTail.at(-1), ...tail]) <= maxWidth) {
      tail.unshift(beforeTail.pop());
    }
  }
  return groups.map((line) => line.join('').trim());
}
