'use strict';

const get = id => document.getElementById(id);
const groups = {
  // q is the verified first three screenshots of the default Italian listing, v0.8.5, 2026-11-21.
  q: [
    'La prossima sveglia, a colpo d’occhio. La Home mostra le 07:30 per il profilo Ufficio.',
    'Tutto il mese. Un calendario chiaro. La schermata mostra i turni di un mese.',
    'Sveglia e partenza, da rivedere. La schermata di un viaggio mostra gli orari suggeriti.'
  ],
  // l is the November candidate triptych. These IDs are used only in the response email.
  l: [
    'Hai ricevuto i turni? Scegli una foto del prospetto della tua squadra. L’anteprima mostra il foglio e il pulsante Leggi i turni.',
    'Controlla turni e riposi. Mercoledì è cambiato? Correggi quel giorno prima di confermare. Il calendario mostra il 9 come riposo.',
    'Domani 05:30. Mercoledì riposo. La Home mostra la prossima sveglia e il Programma riporta i giorni successivi.'
  ]
};
function chooseOrder() {
  const key = 'auridora-turni-confronto-v1';
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === 'q' || saved === 'l') return saved;
  } catch { /* The same order still holds while this page is open. */ }
  const coin = window.crypto?.getRandomValues
    ? window.crypto.getRandomValues(new Uint8Array(1))[0] % 2
    : Math.floor(Math.random() * 2);
  const first = coin === 0 ? 'q' : 'l';
  try { sessionStorage.setItem(key, first); } catch { /* No storage required. */ }
  return first;
}
const firstGroup = chooseOrder();
const order = [firstGroup, firstGroup === 'q' ? 'l' : 'q'];
const sequenceNames = ['Prima presentazione', 'Seconda presentazione'];
const source = (group, index) => 'immagini/' + group + (index + 1) + '.webp';
const viewer = get('viewer');
let activeGroup = 0;
let activeImage = 0;

function showImage(groupIndex, index) {
  activeGroup = groupIndex;
  activeImage = index;
  const group = order[groupIndex];
  const image = get('full-image');
  image.alt = groups[group][index];
  image.src = source(group, index);
  get('full-link').href = image.src;
  get('image-position').textContent = sequenceNames[groupIndex] + ' · ' + (index + 1) + ' di 3';
  get('previous-image').disabled = index === 0;
  get('next-image').disabled = index === groups[group].length - 1;
  get('viewer-content').scrollTop = 0;
}

function renderGroup(groupIndex) {
  const group = order[groupIndex];
  const gallery = get(groupIndex === 0 ? 'gallery-first' : 'gallery-second');
  groups[group].forEach((caption, index) => {
    const link = document.createElement('a');
    link.className = 'thumbnail';
    link.href = source(group, index);
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', 'Ingrandisci immagine ' + (index + 1) + '. ' + caption);
    const image = document.createElement('img');
    image.src = link.href;
    image.alt = caption;
    image.width = 780;
    image.height = 1694;
    link.append(image);
    link.addEventListener('click', event => {
      if (typeof viewer.showModal !== 'function' || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      showImage(groupIndex, index);
      viewer.showModal();
      get('close-viewer').focus();
    });
    gallery.append(link);
  });
}
function goTo(id) {
  get(id).focus();
  get(id).scrollIntoView({block:'start'});
}
renderGroup(0);
let secondSeen = false;
get('see-second').addEventListener('click', () => {
  if (!secondSeen) {
    renderGroup(1);
    secondSeen = true;
    get('second').hidden = false;
    get('see-second').setAttribute('aria-expanded', 'true');
    invalidate();
  }
  goTo('second-heading');
});
get('continue-app').addEventListener('click', () => {
  get('app-task').open = true;
  goTo('app-heading');
});
for (const link of document.querySelectorAll('.feedback-link')) {
  link.addEventListener('click', event => { event.preventDefault(); goTo('feedback-heading'); });
}
get('previous-image').addEventListener('click', () => { if (activeImage > 0) showImage(activeGroup, activeImage - 1); });
get('next-image').addEventListener('click', () => { if (activeImage < 2) showImage(activeGroup, activeImage + 1); });
get('close-viewer').addEventListener('click', () => viewer.close());
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' && activeImage > 0) { event.preventDefault(); showImage(activeGroup,activeImage - 1); }
  if (event.key === 'ArrowRight' && activeImage < 2) { event.preventDefault(); showImage(activeGroup,activeImage + 1); }
});
function invalidate() {
  get('delivery').hidden = true;
  get('status').textContent = '';
}
function answer(id) { return get(id).value.trim() || '—'; }
get('survey').addEventListener('input', invalidate);
for (const id of ['expect-first','expect-second','preference']) get(id).addEventListener('input', invalidate);
get('survey').addEventListener('submit', event => {
  event.preventDefault();
  const report = [
    'Auridora · Test online',
    'Prima presentazione (codice): ' + order[0],
    'Cosa penso che faccia l’app dopo la prima: ' + answer('expect-first'),
    'Seconda presentazione aperta: ' + (secondSeen ? 'sì' : 'no')
  ];
  if (secondSeen) report.push(
    'Seconda presentazione (codice): ' + order[1],
    'Cosa penso che faccia l’app dopo la seconda: ' + answer('expect-second'),
    'Presentazione più chiara: ' + answer('preference')
  );
  report.push(
    'Lavoro a turni e uso iPhone: ' + answer('audience'),
    'Punto raggiunto dichiarato: ' + answer('stage'),
    'Autonomia: ' + answer('help'),
    'Aspettativa o dubbio: ' + answer('words'),
    'Prossimo cambio turno: ' + answer('next'),
    'Disponibile a una domanda di seguito via email: ' + (get('follow').checked ? 'sì' : 'no')
  );
  const body = report.join('\n');
  get('reply').textContent = body;
  get('mail').href = 'mailto:auridora.app@outlook.com?subject=' + encodeURIComponent('Auridora – test turni online') + '&body=' + encodeURIComponent(body);
  get('delivery').hidden = false;
  get('mail').focus();
});
get('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(get('reply').textContent);
    get('status').textContent = ' Testo copiato.';
  } catch { get('status').textContent = ' Seleziona e copia il testo del riepilogo.'; }
});


document.documentElement.classList.add('interactive');
