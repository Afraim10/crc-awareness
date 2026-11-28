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
  const quiz = document.querySelector('[data-quiz]');
  if (quiz) {
    const cards = [...quiz.querySelectorAll('[data-question]')];
    const actions = quiz.querySelector('[data-quiz-actions]'), finish = quiz.querySelector('.quiz-finish');
    const next = actions.querySelector('[data-next]'), retry = actions.querySelector('[data-retry]'), progress = quiz.querySelector('progress');
    const num = new Intl.NumberFormat(document.documentElement.lang);
    let index, score;
    function showCard(focus) {
      cards.forEach((card,i)=>{card.hidden = i !== index;});
      next.hidden = true; progress.value = index;
      next.textContent = index === cards.length-1 ? next.dataset.results : next.dataset.continue;
      if (focus) cards[index].querySelector('legend').focus();
    }
    function resetQuiz(focus) {
      index = score = 0; finish.hidden = retry.hidden = true;
      for (const card of cards) {
        for (const button of card.querySelectorAll('[data-option]')) {button.disabled = false; delete button.dataset.picked;}
        card.querySelector('.quiz-feedback').hidden = true;
        delete card.dataset.graded;
      }
      showCard(focus);
    }
    quiz.addEventListener('click',event=>{
      const card = cards[index], selected = event.target.closest('[data-option]');
      if (!selected || !card?.contains(selected) || card.hasAttribute('data-graded')) return;
      const right = selected.hasAttribute('data-right');
      if (right) score++;
      card.dataset.graded = right ? 'yes' : 'no';
      selected.dataset.picked = ''; card.querySelectorAll('[data-option]').forEach(button=>{button.disabled = true;});
      progress.value = index+1;
      card.querySelector('[data-verdict]').textContent = (right ? quiz.dataset.yes : quiz.dataset.no) + '. ';
      const feedback = card.querySelector('.quiz-feedback');
      feedback.hidden = false; next.hidden = false; feedback.focus();
    });
    next.addEventListener('click',()=>{
      if (!cards[index]?.hasAttribute('data-graded')) return;
      cards[index++].hidden = true;
      if (index < cards.length) {showCard(true);return;}
      finish.querySelector('[data-score]').textContent = `${num.format(score)} / ${num.format(cards.length)}`;
      finish.querySelector('[data-percent]').textContent = new Intl.NumberFormat(document.documentElement.lang,{style:'percent'}).format(score/cards.length);
      next.hidden = true; finish.hidden = retry.hidden = false; finish.focus();
    });
    retry.addEventListener('click',()=>resetQuiz(true));
    resets.push(()=>resetQuiz(false));
    resetQuiz(false); actions.hidden = progress.hidden = false;
  }
  for (const button of document.querySelectorAll('[data-play]')) {
    button.hidden = false;
    button.addEventListener('click',()=>{
      const frame = document.createElement('iframe');
      frame.title = button.closest('li').querySelector('h3').textContent;
      frame.className = 'film-screen'; frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
      frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.play}`;
      button.replaceWith(frame); frame.focus();
    },{once:true});
  }
  const viewer = document.querySelector('.print-dialog');
  if (viewer && typeof viewer.showModal === 'function') {
    const image = viewer.querySelector('img');
    for (const a of document.querySelectorAll('[data-print]')) a.addEventListener('click',event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); image.src=a.href; image.alt=a.querySelector('img').alt; viewer.showModal();
    });
    viewer.addEventListener('click',event=>{if(event.target === viewer) viewer.close();});
    viewer.addEventListener('close',()=>image.removeAttribute('src'));
  }
  const bar = document.querySelector('.reading-progress'), topLink=document.querySelector('.to-cover');
  const indexLinks = [...document.querySelectorAll('.index a')];
  const chapters = indexLinks.map(a => document.getElementById(a.hash.slice(1)));
  const position = document.createElement('bdi');
  position.className = 'position';
  document.querySelector('.mast-nav a[href="#contents"]').append(position);
  const chapterNumber = new Intl.NumberFormat(document.documentElement.lang,{minimumIntegerDigits:2});
  let previousChapter = -1;
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(changes => {
      for (const change of changes) if (change.isIntersecting) {
        change.target.classList.add('in-view'); observer.unobserve(change.target);
      }
    });
    for (const id of ['biology','statistics']) observer.observe(document.getElementById(id));
  }
  let scheduled = false;
  const updateReading = () => {
    if (scheduled) return;
    scheduled=true; requestAnimationFrame(()=>{
      const length=document.documentElement.scrollHeight-innerHeight;
      const current = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= Math.min(innerHeight * .35, 220));
      if (current !== previousChapter) {
        indexLinks[previousChapter]?.removeAttribute('aria-current');
        indexLinks[current]?.setAttribute('aria-current','location');
        position.textContent = current < 0 ? '' : chapterNumber.format(current+1);
        previousChapter = current;
      }
      bar.style.transform=`scaleX(${length>0?Math.min(1,Math.max(0,scrollY/length)):0})`;
      topLink.hidden=scrollY<innerHeight; scheduled=false;
    });
  };
  window.addEventListener('scroll',updateReading,{passive:true});window.addEventListener('resize',updateReading);updateReading();
  window.addEventListener('pagehide', () => resets.forEach(fn => fn()));
})();
