const cards = Array.from(document.querySelectorAll('#cards .field-card'));
const filters = document.getElementById('filters');
const statusLine = document.getElementById('status');
const kinds = [...new Set(cards.map(card => card.dataset.kind))];
const topics = [...new Set(cards.map(card => card.dataset.topic).filter(Boolean))];
function addFilter(label, matches, selected = false) {
  const button = document.createElement('button');
  button.textContent = label;
  button.type = 'button';
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => {
    for (const other of filters.children) other.setAttribute('aria-pressed', String(other === button));
    for (const card of cards) card.hidden = !matches(card);
    const count = cards.filter(card => !card.hidden).length;
    statusLine.textContent = count + (count === 1 ? ' note' : ' notes');
  });
  filters.append(button);
}
addFilter('All', () => true, true);
for (const kind of kinds) addFilter(kind, card => card.dataset.kind === kind);
for (const topic of topics) addFilter('Topic · ' + topic, card => card.dataset.topic === topic);
filters.hidden = false;
if (!cards.length) statusLine.textContent = 'No fieldnotes published yet.';
