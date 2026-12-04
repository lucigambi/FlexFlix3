(() => {
  const carousel = document.querySelector('.paccc-carousel');
  if (!carousel) return;
  const tabs = [...carousel.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  let current = 0;

  function select(index, focus = false) {
    current = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, position) => {
      const active = position === current;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    if (focus) tabs[current].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      const destinations = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      select(destinations[event.key], true);
    });
  });
  carousel.querySelectorAll('[data-paccc-direction]').forEach(button => {
    button.addEventListener('click', () => select(current + Number(button.dataset.pacccDirection)));
  });
})();