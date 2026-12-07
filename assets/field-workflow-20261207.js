/* Native page enhancement only. All copy, links and controls work without it. */
const section = document.getElementById('field-workflow');
const menu = document.querySelector('.lv-mobile-menu');
if (menu) {
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
}

if (section) {
  const chapters = [...section.querySelectorAll('.lfw-chapter')];
  const links = [...section.querySelectorAll('[data-chapter]')];
  const figures = [...section.querySelectorAll('.lfw-sticky .lfw-figure')];
  if (chapters.length && chapters.length === links.length && links.length === figures.length) {
    section.setAttribute('data-enhanced','');
    const desktop = matchMedia('(min-width: 980px) and (min-height: 680px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let active = -1, current = 0, frame = 0, hover = null, keyboard = null;
    function render(index) {
      if (index === active) return;
      links.forEach((link, i) => {
        const selected = i === index;
        if (selected) link.setAttribute('aria-current','step');
        else link.removeAttribute('aria-current');
        chapters[i].toggleAttribute('data-active',selected);
        figures[i].hidden = !selected;
        figures[i].toggleAttribute('data-active',selected);
      });
      active = index;
    }
    function update() {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      if (bounds.top > innerHeight || bounds.bottom < 0) return;
      const line = innerHeight * (desktop.matches ? .47 : .44);
      current = 0;
      for (let i=0;i<chapters.length;i++) {
        if (chapters[i].getBoundingClientRect().top <= line) current = i;
      }
      render(keyboard ?? hover ?? current);
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const clearHoverAndSchedule = () => { hover = null; schedule(); };
    addEventListener('scroll', clearHoverAndSchedule, {passive:true});
    addEventListener('resize', clearHoverAndSchedule, {passive:true});
    addEventListener('hashchange', schedule);
    desktop.addEventListener('change', () => {hover = null; keyboard = null; schedule();});
    motion.addEventListener('change', () => {hover = null; keyboard = null; schedule();});
    links.forEach((link,i) => {
      link.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && desktop.matches && !motion.matches) {
          hover = i;
          render(keyboard ?? hover);
        }
      });
      link.addEventListener('pointerleave', () => {hover = null; render(keyboard ?? current);});
      link.addEventListener('focus', () => {
        if (desktop.matches && !motion.matches && link.matches(':focus-visible')) {
          keyboard = i;
          render(keyboard);
        }
      });
      link.addEventListener('blur', () => {keyboard = null; render(hover ?? current);});
      link.addEventListener('click', () => {
        hover = null;
        keyboard = null;
        render(i);
        // Keep native hash/history semantics while focusing the destination.
        requestAnimationFrame(() => chapters[i].focus({preventScroll:true}));
      });
    });
    render(0);
    schedule();
  }
}

const proofDialog = document.getElementById('lv-image-detail');
if (proofDialog && typeof proofDialog.showModal === 'function') {
  const canvas = proofDialog.querySelector('img');
  const heading = proofDialog.querySelector('h2');
  let trigger = null;
  for (const control of document.querySelectorAll('[data-proof-image]')) {
    control.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = control;
      heading.textContent = control.getAttribute('aria-label').replace(/^Enlarge /,'');
      canvas.alt = control.querySelector('img').alt;
      canvas.src = control.href;
      proofDialog.showModal();
    });
  }
  proofDialog.addEventListener('close', () => {
    trigger?.focus({preventScroll:true});
  });
}

/* A verified real-screen film is optional. An empty data attribute must not
   create a visible CTA or make any request. See the deployment notes. */
const filmSource = document.body.dataset.workflowFilm;
const filmCaptions = document.body.dataset.workflowCaptions;
const heroCopy = document.querySelector('.lv-hero-copy');
if (filmSource && heroCopy && typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function') {
  const safeMedia = (path, extension) => {
    if (!path) return null;
    try {
      const url = new URL(path, document.baseURI);
      const parent = new URL('./media/', document.baseURI);
      return url.origin === parent.origin && url.pathname.startsWith(parent.pathname) &&
        url.pathname.endsWith(extension) ? url.href : null;
    } catch {
      return null;
    }
  };
  const src = safeMedia(filmSource, '.mp4');
  const captions = safeMedia(filmCaptions, '.vtt');
  if (src) {
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'lv-film-cta';
    cta.textContent = 'Watch the real email-to-invoice journey';
    const dialog = document.createElement('dialog');
    dialog.className = 'lv-image-dialog lv-film-dialog';
    dialog.setAttribute('aria-labelledby','lv-workflow-film-title');
    dialog.innerHTML = '<div class="lv-image-dialog-bar"><h2 id="lv-workflow-film-title">First email to draft invoice</h2><form method="dialog"><button>Close <span aria-hidden="true">×</span></button></form></div><video controls playsinline preload="metadata" aria-labelledby="lv-workflow-film-title"></video><p>Recorded in LydiaCRM with fictional test data. <a href="#field-workflow">Read the written workflow.</a></p>';
    const video = dialog.querySelector('video');
    const transcript = dialog.querySelector('a');
    let ready = false;
    cta.addEventListener('click', () => {
      if (!ready) {
        video.src = src;
        if (captions) {
          const track = document.createElement('track');
          track.kind = 'captions';
          track.label = 'English';
          track.srclang = 'en';
          track.src = captions;
          track.default = true;
          video.append(track);
        }
        ready = true;
      }
      dialog.showModal();
      // The visitor chooses Play with the normal native controls.
    });
    transcript.addEventListener('click', () => dialog.close('transcript'));
    dialog.addEventListener('close', () => {
      video.pause();
      if (dialog.returnValue !== 'transcript') cta.focus({preventScroll:true});
      dialog.returnValue = '';
    });
    const storyLink = heroCopy.querySelector('.lfw-hero-link');
    if (storyLink) storyLink.before(cta); else heroCopy.append(cta);
    document.body.append(dialog);
  }
}
