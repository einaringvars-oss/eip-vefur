const EN = document.documentElement.lang === 'en';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Nav: gegnsæ á forsíðu, ljós á undirsíðum
const nav = $('.nav');
if (document.body.classList.contains('home')) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Farsímavalmynd
const toggle = $('.menu-toggle');
if (toggle) toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('menu-open');
  toggle.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
});

// Birtast þegar skrunað er að
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
$$('.reveal').forEach(el => io.observe(el));

// Portfolio síur (styður líka portfolio.html#barna)
const filters = $$('.filter');
function applyFilter(f) {
  const btn = filters.find(b => b.dataset.filter === f) || filters[0];
  filters.forEach(b => b.classList.toggle('active', b === btn));
  $$('.g-item').forEach(item => item.classList.toggle('hidden', btn.dataset.filter !== 'all' && item.dataset.cat !== btn.dataset.filter));
}
if (filters.length) {
  filters.forEach(b => b.addEventListener('click', () => {
    applyFilter(b.dataset.filter);
    history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '#' + b.dataset.filter);
  }));
  applyFilter(location.hash.slice(1) || 'all');
}

// Lightbox
const lb = $('.lightbox');
if (lb) {
  const inner = $('.lb-inner', lb);
  $$('.g-item').forEach(item => item.addEventListener('click', () => {
    inner.innerHTML = '';
    const clone = $('.media', item).cloneNode(true);
    const im = $('img', clone);
    if (im && im.dataset.full) { im.src = im.dataset.full; im.removeAttribute('loading'); }
    inner.appendChild(clone);
    lb.hidden = false;
  }));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-close')) lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });
}

// Verðskrá flipar (styður verdskra.html#brudkaup)
const tabs = $$('.tab');
function showTab(id) {
  const tab = tabs.find(t => t.dataset.tab === id) || tabs[0];
  tabs.forEach(t => t.classList.toggle('active', t === tab));
  $$('.price-panel').forEach(p => p.classList.toggle('active', p.id === tab.dataset.tab));
}
if (tabs.length) {
  tabs.forEach(t => t.addEventListener('click', () => { showTab(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); }));
  showTab(location.hash.slice(1));
  if (tabs.some(t => t.dataset.tab === location.hash.slice(1))) requestAnimationFrame(() => window.scrollTo(0, 0));
}

// Bókunarform: forfylla úr slóð (boka.html?tegund=Barna&pakki=Stúdíó II)
if ($('#booking-form')) {
  const params = new URLSearchParams(location.search);
  if (params.get('tegund')) $('#tegund').value = params.get('tegund');
  if (params.get('pakki')) $('#pakki').value = params.get('pakki');
}

// Gjafabréf: "Velja" hnapparnir fylla út formið
$$('[data-gift]').forEach(b => b.addEventListener('click', () => {
  const sel = $('#g-gjof');
  if (sel) sel.value = b.dataset.gift;
}));

// Könnun: forfylla úr slóð (konnun.html?nafn=Anna&tegund=Fjölskyldu)
const survey = $('#survey-form');
if (survey) {
  new URLSearchParams(location.search).forEach((v, k) => {
    const el = survey.elements[k];
    if (el && !(el instanceof RadioNodeList)) el.value = v;
  });
}

// Öll form send til Formspree
$$('form[data-form]').forEach(form => {
  const status = $('.form-status', form);
  const btn = $('button[type=submit]', form);
  const label = btn.textContent;
  const show = (msg, type) => { status.textContent = msg; status.className = 'form-status ' + type; status.hidden = false; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.action.includes('SETJA_INN_KODA')) {
      show(EN ? 'This form is not connected yet.' : 'Formið er ekki tengt enn.', 'error');
      return;
    }
    btn.disabled = true;
    btn.textContent = EN ? 'Sending…' : 'Sendi…';
    status.hidden = true;
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !(data.ok === true || String(data.success) === 'true')) throw new Error(data.message || data.error || res.status);
      form.reset();
      $$('.field-row, .field, .check, button[type=submit]', form).forEach(el => el.hidden = true);
      if (form.dataset.thanks) {
        // Sérstakur þakkarskjár (könnun): fela form og inngang, sýna þakkir
        form.hidden = true;
        if (form.dataset.hide) $$(form.dataset.hide).forEach(el => el.hidden = true);
        const thanks = $(form.dataset.thanks);
        thanks.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        thanks.focus({ preventScroll: true });
        return;
      }
      if (form.dataset.success) show(form.dataset.success, 'success'); else
      show(EN ? 'Thank you! Your message has arrived and I’ll be in touch soon. 📸' : 'Takk fyrir! Skilaboðin eru komin til mín og ég hef samband fljótlega. 📸', 'success');
    } catch {
      show(EN ? 'Oops, something went wrong. Please try again or message me on Instagram.' : 'Úps, eitthvað fór úrskeiðis. Reyndu aftur eða hafðu samband á Instagram.', 'error');
      btn.disabled = false;
      btn.textContent = label;
    }
  });
});

// Árstíðaborði á forsíðu: gjafabréf fyrir jól, fermingar á vorin
const banner = $('.season-banner');
if (banner) {
  const now = new Date(), m = now.getMonth() + 1, d = now.getDate();
  let msg = null, href = null;
  if (m === 11 || (m === 12 && d <= 23)) { msg = '🎁 Gjafabréf í jólapakkann'; href = 'gjafabref.html'; }
  else if (m >= 1 && m <= 4) { msg = 'Fermingarmyndatökur vorsins, bókaðu tímanlega'; href = 'verdskra.html#ferming'; }
  if (msg) { $('span', banner).textContent = msg; banner.href = href; banner.hidden = false; }
}

const desktopMotion = () => matchMedia('(min-width: 801px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Parallax ----------
const px = $('.parallax');
if (px) {
  const media = $('.parallax-media', px);
  const move = () => {
    if (!desktopMotion()) return;
    const r = px.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const offset = (r.top + r.height / 2 - window.innerHeight / 2) * -0.15;
    media.style.transform = `translate3d(0,${offset}px,0)`;
  };
  window.addEventListener('scroll', () => requestAnimationFrame(move), { passive: true });
  move();
}

// ---------- Umsagnir (heimasíða) ----------
const slides = $$('.slide');
if (slides.length) {
  const dotsWrap = $('.dots');
  let current = 0, timer;
  const dots = slides.map((_, i) => {
    const d = document.createElement('button');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', (EN ? 'Review ' : 'Umsögn ') + (i + 1));
    d.addEventListener('click', () => go(i));
    dotsWrap.appendChild(d);
    return d;
  });
  function go(i) {
    slides[current].classList.remove('active'); dots[current].classList.remove('active');
    current = (i + slides.length) % slides.length;
    slides[current].classList.add('active'); dots[current].classList.add('active');
    clearInterval(timer); timer = setInterval(() => go(current + 1), 7000);
  }
  $('.prev').addEventListener('click', () => go(current - 1));
  $('.next').addEventListener('click', () => go(current + 1));
  go(0);
}

// ---------- Instagram-reitir ----------
const INSTA_POOL = [
  ["brudkaup-gestir", "Brúðhjón og sápukúlur, svarthvít mynd", "Bride and groom among bubbles, black and white"],
  ["brudkaup-gardur", "Brúðhjón ganga saman í garði", "Bride and groom walking in a garden", "50% 30%"],
  ["hundur-brudkaup", "Glaður hundur með bindi í brúðkaupi", "A happy dog wearing a tie at a wedding"],
  ["systkini-fjara", "Stóra systir heldur á litla bróður í fjörunni", "Big sister holding her little brother on the beach"],
  ["par-fjara", "Brúðgumi lyftir brúði sinni í fjörunni", "Groom lifting his bride on the beach", "50% 0%"],
  ["studio-kottur", "Stelpa heldur á ketti", "Girl holding her cat"],
  ["fjolskylda-knus", "Foreldrar og dóttir knúsast", "Parents hugging their daughter"],
  ["ferming-gitar", "Fermingardrengur með gítar", "Confirmation portrait of a boy with a guitar"],
  ["barn-svarthvitt", "Brosandi ungbarn, svarthvít mynd", "Smiling baby, black and white"],
  ["ferming-hundur", "Fermingarstelpa með hundinn sinn", "Confirmation girl with her dog"],
  ["barn-studio", "Brosandi strákur í stúdíói", "Smiling little boy in the studio"],
  ["bumba-sonar", "Verðandi foreldrar með sónarmynd", "Expecting parents holding an ultrasound photo"],
  ["studio-bikar", "Ung kona með verðlaunabikar", "Young woman holding a trophy"],
  ["ferming-fotbolti", "Fermingardrengur með fótbolta", "Confirmation portrait of a boy with a football"],
  ["studio-kjoll", "Ung kona snýst í bláum kjól", "Young woman twirling in a blue dress"],
  ["fjolskylda-jol", "Fjölskylda í jólanáttfötum", "Family in matching Christmas pyjamas"],
  ["par-regnhlif", "Brúðhjón undir glærri regnhlíf", "Bride and groom under a clear umbrella"],
  ["barn-skrid", "Brosandi barn að skríða", "Smiling baby crawling"],
  ["barn-stoll", "Barn stendur við hvítan stól", "Baby standing up by a white chair"],
  ["nyfaett", "Nýfætt barn sefur", "Sleeping newborn"],
  ["fjolskylda-hundur", "Systkini með hundinn sinn úti í náttúrunni", "Siblings with their dog outdoors"],
  ["systkini", "Systkini horfast í augu", "Brother and sister face to face"],
  ["jol-barn", "Lítil stelpa með jólasveinahúfu", "Little girl in a Santa hat"],
  ["brudkaup-slor", "Brúður með langt slör í skógi", "Bride with a long veil in the woods"],
  ["systkini-studio", "Fjögur systkini í stúdíói", "Four siblings in the studio"],
  ["studio-portrett", "Brosandi ungur maður", "Smiling young man"],
  ["utskrift-kjoll", "Nýstúdent í bleikum kjól", "New graduate in a pink dress"],
  ["utskrift-foreldrar", "Nýstúdent með foreldrum sínum", "New graduate with her parents"],
  ["brudkaup-jokull-svarthvitt", "Brúðhjón kyssast við jökullón, svarthvít mynd", "Couple kissing by a glacier lagoon, black and white"],
  ["brudkaup-jokulsarlon", "Brúðhjón við Jökulsárlón", "Bride and groom at Jökulsárlón glacier lagoon", "68% 20%"],
  ["fjolskylda-brudkaup", "Brúðhjón með dætrum sínum", "Bride and groom with their daughters"],
  ["brudkaup-fjoll", "Brúðhjón með fjöll í baksýn", "Bride and groom with mountains behind them"],
  ["systkini-hvitt", "Systkini knúsast í stúdíói", "Siblings hugging in the studio"],
  ["utskrift-thjodbuningur", "Nýstúdent í þjóðbúningi", "New graduate in Icelandic national costume"],
  ["barn-gaera", "Hlæjandi barn á gæru", "Laughing baby on a sheepskin"],
  ["utskrift-skirteini", "Nýstúdent með skírteinið, svarthvít mynd", "New graduate with her diploma, black and white"],
  ["barn-tunga", "Lítil stelpa rekur út úr sér tunguna", "A baby girl sticking out her tongue"],
  ["systkini-knus", "Þrjú systkini knúsast í stúdíói", "Three siblings hugging in the studio", "50% 15%"],
  ["jol-rugguhestur", "Lítil stelpa með jólahúfu á rugguhesti", "A little girl in a Santa hat on a rocking horse", "50% 15%"],
  ["barn-hundur", "Strákur með hvítan hund", "Boy with a white puppy"],
  ["brudkaup-pylsuvagn", "Brúðhjón kyssast við pylsuvagn", "Bride and groom kissing at a hot dog stand", "80% 20%"],
  ["nyfaett-skuggamynd", "Skuggamynd af foreldrum með nýfætt barn", "Silhouette of parents with a newborn"],
  ["bumba-tilkynning", "Par með sónarmyndir", "Couple with ultrasound photos"]
];
// Instagram-reitir: sex handahófsmyndir í hvert skipti sem síða opnast.
// Fjórði reiturinn í línu (valfrjáls) stillir hvaða hluti myndarinnar sést, svo hausar skerist ekki.
const strip = $('.insta-strip');
if (strip) {
  const pool = INSTA_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const pre = EN ? '../' : '';
  $$('.media img', strip).forEach((img, k) => {
    const [slug, altIs, altEn, pos] = pool[k];
    img.src = `${pre}myndir/sm/${slug}.jpg`;
    img.alt = EN ? altEn : altIs;
    img.style.objectPosition = pos || '';
  });
}

$$('.year').forEach(el => el.textContent = new Date().getFullYear());
