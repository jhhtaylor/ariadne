// Renders README.md or CHANGELOG.md from the repo, so these pages always match the source.
// On localhost (python3 -m http.server from the repo root) it reads the local files instead.
(async () => {
  const REPO = 'jhhtaylor/ariadne';
  const file = document.currentScript.dataset.file;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const src = local ? '../' + file : `https://raw.githubusercontent.com/${REPO}/main/${file}`;
  const content = document.getElementById('content');
  let md;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(res.status);
    md = await res.text();
  } catch {
    content.innerHTML = `<p>Could not load ${file}. Read it <a href="https://github.com/${REPO}/blob/main/${file}">on GitHub</a>.</p>`;
    return;
  }

  // The docs page starts at the first section and leaves out the parts that only make sense on the extension page.
  const SKIP = ['Watch the tour', 'Support the creator', 'Release Notes'];
  if (file === 'README.md') {
    const sections = md.slice(md.indexOf('\n## ') + 1).split(/^(?=## )/m);
    md = '# Docs\n\n' + sections.filter(s => !SKIP.some(t => s.startsWith('## ' + t))).join('');
  }

  content.innerHTML = marked.parse(md);
  if (file === 'CHANGELOG.md') {
    const intro = content.querySelector('h1 + p');
    if (intro) intro.className = 'lead';
  }

  // Relative links and images point into the repo.
  const blob = `https://github.com/${REPO}/blob/main/`, raw = `https://raw.githubusercontent.com/${REPO}/main/`;
  content.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (!/^(https?:|#|mailto:)/.test(h)) a.href = blob + h;
  });
  content.querySelectorAll('img[src]').forEach(img => {
    const s = img.getAttribute('src');
    if (!/^https?:/.test(s)) img.src = raw + s;
  });

  const slug = t => t.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  content.querySelectorAll('h2, h3').forEach(h => { h.id = slug(h.textContent); });

  const toc = document.getElementById('toc');
  if (toc) {
    content.querySelectorAll('h2').forEach(h => {
      const a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent;
      toc.appendChild(a);
    });
    const links = [...toc.querySelectorAll('a')];
    const heads = [...content.querySelectorAll('h2')];
    const mark = () => {
      const i = heads.findLastIndex(h => h.getBoundingClientRect().top < 120);
      links.forEach((a, k) => a.classList.toggle('on', k === Math.max(i, 0)));
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
