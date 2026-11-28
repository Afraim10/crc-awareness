(() => {
  'use strict';
  const link = document.querySelector('[data-language]');
  const languageKey = 'jcb-language';
  // Only carry known chapter anchors, never visitor input or query strings.
  function chapterHash() {
    const section = document.getElementById(location.hash.slice(1));
    return section?.matches('section, nav, main') ? location.hash : '';
  }
  try {
    if (document.documentElement.lang === 'ar-EG' && localStorage.getItem(languageKey) === 'en') {
      location.replace('./en.html' + chapterHash());
      return;
    }
  } catch { /* Storage may be blocked; the ordinary language link still works. */ }
  link.addEventListener('click', () => {
    try { localStorage.setItem(languageKey, link.dataset.language); } catch { /* Optional preference. */ }
    link.hash = chapterHash();
  });

  const resets = [];
  for (const guide of document.querySelectorAll('[data-guide]')) {
    const start = guide.querySelector('.guide-start');
    const choices = [...start.querySelectorAll('[data-choice]')];
    const answers = [...guide.querySelectorAll('[data-answer]')];
    let previous = 0;
    function reset(focus) {
      start.hidden = false;
      answers.forEach(a => { a.hidden = true; });
      if (focus) choices[previous].focus();
      previous = 0;
    }
    reset(false);
    resets.push(() => reset(false));
    guide.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-choice')) {
        previous = choices.indexOf(button);
        start.hidden = true;
        answers[previous].hidden = false;
        answers[previous].querySelector('h3').focus();
      } else {
        if (button.hasAttribute('data-reset')) previous = 0;
        reset(true);
      }
    });
  }
  document.documentElement.classList.add('enhanced');
  window.addEventListener('pagehide', () => resets.forEach(fn => fn()));
  document.querySelectorAll('[data-video]').forEach(button => button.addEventListener('click', () => {
    const player = document.createElement('video');
    player.controls = true;
    player.preload = 'none';
    player.playsInline = true;
    player.src = button.dataset.video;
    player.setAttribute('aria-label', button.textContent);
    button.replaceWith(player);
    player.focus();
  }));
})();
