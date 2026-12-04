// Acordeón animado: conserva <details> como alternativa nativa sin JavaScript.
(() => {
  const stack = document.querySelector('.architecture-stack');
  if (!stack) return;
  const layers = [...stack.querySelectorAll('.architecture-layer')];
  const animations = new Map();
  // Los elementos que salen de la tarjeta viven fuera del panel animado:
  // así el recorte del acordeón no corta ni la tipografía ni la imagen.
  layers.forEach(layer => {
    const shell = document.createElement('div');
    shell.className = 'architecture-layer-shell';
    shell.style.setProperty('--layer', layer.style.getPropertyValue('--layer'));
    layer.before(shell);
    shell.append(layer);
    const popouts = document.createElement('div');
    popouts.className = 'architecture-popouts';
    popouts.setAttribute('aria-hidden', 'true');
    popouts.innerHTML = '<div class="architecture-popouts-clip"><div class="architecture-popouts-layout"><span class="architecture-pop-number"></span><span class="architecture-pop-name"></span><figure class="architecture-pop-image"><img alt="" width="512" height="512"><figcaption></figcaption></figure></div></div>';
    popouts.querySelector('img').src = `assets/arquitectura/${layer.dataset.layerName.toLowerCase()}-icono.png`;
    popouts.querySelector('.architecture-pop-number').textContent = layer.dataset.layerNumber;
    popouts.querySelector('.architecture-pop-name').textContent = layer.dataset.layerName;
    popouts.querySelector('figcaption').textContent = layer.dataset.layerName;
    shell.append(popouts);
  });

  function setExpanded(layer, expanded) {
    const summary = layer.querySelector('summary');
    const body = layer.querySelector('.architecture-layer-body');
    const from = layer.getBoundingClientRect().height;
    const previous = animations.get(layer);
    if (previous) { previous.onfinish = null; previous.cancel(); }
    layer.style.height = '';
    if (expanded) layer.open = true;
    layer.classList.toggle('is-expanded', expanded);
    layer.parentElement.classList.toggle('is-expanded', expanded);
    summary.setAttribute('aria-expanded', String(expanded));
    body.inert = !expanded;
    const border = parseFloat(getComputedStyle(layer).borderTopWidth) + parseFloat(getComputedStyle(layer).borderBottomWidth);
    const to = summary.getBoundingClientRect().height + (expanded ? body.getBoundingClientRect().height : 0) + border;
    const finish = () => {
      layer.open = expanded;
      layer.style.height = '';
      layer.style.overflow = '';
      animations.delete(layer);
    };
    if (!layer.animate) { finish(); return; }
    layer.style.overflow = 'hidden';
    const animation = layer.animate([{height: `${from}px`}, {height: `${to}px`}], {
      duration: 500, easing: 'cubic-bezier(.22,.85,.2,1)'
    });
    animations.set(layer, animation);
    animation.onfinish = finish;
  }

  layers.forEach(layer => {
    const summary = layer.querySelector('summary');
    layer.classList.toggle('is-expanded', layer.open);
    layer.parentElement.classList.toggle('is-expanded', layer.open);
    summary.setAttribute('aria-expanded', String(layer.open));
    layer.querySelector('.architecture-layer-body').inert = !layer.open;
    summary.addEventListener('click', event => {
      event.preventDefault();
      const expanded = !layer.classList.contains('is-expanded');
      layers.forEach(other => {
        if (other !== layer && other.classList.contains('is-expanded')) setExpanded(other, false);
      });
      setExpanded(layer, expanded);
    });
  });

  if ('IntersectionObserver' in window) {
    stack.classList.add('architecture-enter');
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        stack.classList.add('is-visible');
        observer.disconnect();
      }
    }, {threshold: .08});
    observer.observe(stack);
  }
})();

(() => {
  const main = document.querySelector('main');
  if (!main || !('IntersectionObserver' in window)) return;
  const cardGroups = [
    '.definition-cards', '.challenge-grid', '.criterion-track', '.teaching-route',
    '.programs-track', '.milestones-grid', '.rollout-route', '.results-terrs',
    '.results-kpis', '.results-grid', '.results-evg', '.press-cols', '.trust-ley',
    '.trust-chk', '.privacy-pal-cards', '.history-track', '.history-awards', '.horizon-pillars'
  ];
  const chartSelector = '.teaching-chart, .results-chart';
  const numberGroups = [
    '.results-kpis b', '.results-tcard small', '.results-tcard p',
    '.results-pok-heading b', '.results-pok-description span', '.teaching-stat strong',
    '.teaching-stat p', '.history-lead', '.milestone-copy p', '.challenge-grid p',
    '.teaching-step'
  ];
  const counts = new Map();

  function registerFigures() {
    const visited = new Set();
    for (const element of main.querySelectorAll(numberGroups.join(','))) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        if (visited.has(node)) continue;
        visited.add(node);
        const text = node.textContent;
        const values = [...text.matchAll(/(?<![\p{L}\d.,])\d+(?:\.\d{3})*(?:,\d+)?(?:K)?\+?(?![\p{L}\dºª])/gu)]
          .filter(match => !/^(?:19|20)\d{2}$/.test(match[0]));
        if (!values.length) continue;
        const fragment = document.createDocumentFragment();
        let previous = 0;
        for (const match of values) {
          const original = match[0];
          const parsed = /^(\d[\d.]*)(?:,(\d+))?(K?\+?)$/.exec(original);
          if (!parsed) continue;
          const [, whole, fraction, suffix] = parsed;
          const decimals = fraction?.length ?? 0;
          const goal = Number(whole.replaceAll('.', '') + (fraction ? '.' + fraction : ''));
          const format = new Intl.NumberFormat('es-AR', {
            minimumFractionDigits: decimals, maximumFractionDigits: decimals,
            minimumIntegerDigits: /^0\d/.test(whole) ? whole.length : 1,
            useGrouping: whole.includes('.')
          });
          const span = document.createElement('site-figure');
          span.className = 'site-count';
          span.dataset.countOriginal = original;
          const visual = document.createElement('site-figure-value');
          visual.setAttribute('aria-hidden', 'true');
          visual.textContent = original;
          const accessible = document.createElement('site-figure-accessible');
          accessible.className = 'site-count-accessible';
          accessible.textContent = original;
          span.append(visual, accessible);
          fragment.append(text.slice(previous, match.index), span);
          previous = match.index + original.length;
          counts.set(span, { visual, original, goal, decimals, format, suffix });
        }
        fragment.append(text.slice(previous));
        node.replaceWith(fragment);
      }
    }
  }

  function countUp(entry, delay) {
    const { visual, original, goal, decimals, format, suffix } = entry;
    const scale = 10 ** decimals;
    const start = performance.now() + delay;
    function tick(now) {
      if (now - start >= 1250) {
        visual.textContent = original;
        return;
      }
      const progress = Math.max(0, (now - start) / 1250);
      const value = Math.floor(goal * (1 - (1 - progress) ** 3) * scale) / scale;
      visual.textContent = format.format(value) + suffix;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const cards = new Map();
  for (const group of main.querySelectorAll(cardGroups.join(','))) {
    [...group.children].forEach((item, index) => cards.set(item, Math.min(index, 6) * 85));
  }
  const headings = main.querySelectorAll('section h2[id], .results-evp h3, .results-voices-band h3, .trust-mt2');
  const observer = new IntersectionObserver((entries, watching) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      watching.unobserve(target);
      if (target.matches(chartSelector)) {
        target.classList.add('motion-bars-visible');
        continue;
      }
      if (counts.has(target)) {
        countUp(counts.get(target), 70);
        continue;
      }
      if (!target.animate) continue;
      if (cards.has(target)) {
        const options = { duration: 660, delay: cards.get(target), easing: 'cubic-bezier(.2,.7,.24,1)', fill: 'backwards' };
        target.animate([{ opacity: .12 }, { opacity: 1 }], options);
        target.animate([{ transform: 'translateY(23px)' }, { transform: 'translateY(0)' }], { ...options, composite: 'add' });
        continue;
      }
      target.animate([
        { opacity: .15, clipPath: 'inset(-.2em 96% -.25em -.15em)' },
        { opacity: 1, clipPath: 'inset(-.2em -.2em -.25em -.15em)' }
      ], { duration: 800, easing: 'cubic-bezier(.25,.73,.24,1)' });
    }
  }, { threshold: .06 });

  const chapterNumbers = new Map();
  const chapterRuns = new WeakMap();
  const chapterObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const { number, label } = chapterNumbers.get(target);
      if (!isIntersecting) {
        chapterRuns.delete(number);
        number.textContent = label;
        continue;
      }
      const goal = Number(label);
      const run = {};
      chapterRuns.set(number, run);
      const start = performance.now() + 140;
      const duration = 1100;
      const paint = value => { number.textContent = String(value).padStart(label.length, '0'); };
      paint(0);
      number.animate?.([
        { opacity: .3, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 440, easing: 'cubic-bezier(.2,.7,.24,1)' });

      function frame(now) {
        if (chapterRuns.get(number) !== run) return;
        const progress = Math.max(0, Math.min(1, (now - start) / duration));
        paint(Math.floor(goal * progress));
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: .18 });

  for (const number of main.querySelectorAll('.chapter-number')) {
    const label = number.textContent.trim();
    if (!/^\d+$/.test(label)) continue;
    const heading = number.closest('.chapter-heading') ?? number;
    chapterNumbers.set(heading, { number, label });
    chapterObserver.observe(heading);
  }

  registerFigures();
  counts.forEach((_, counter) => observer.observe(counter));
  cards.forEach((_, card) => observer.observe(card));
  headings.forEach(heading => observer.observe(heading));
  main.querySelectorAll(chartSelector).forEach(chart => {
    const bars = chart.querySelectorAll('.teaching-chart > li, .results-chart > i');
    bars.forEach((bar, index) => bar.style.setProperty('--motion-delay', `${index * 105}ms`));
    chart.classList.add('motion-bars-ready');
    observer.observe(chart);
  });
})();