const media = './media/field-workflow/request-to-draft-desktop-narrated-v1';
const mediaURL = media + '.mp4';
const captionsURL = media + '.vtt';

function mount() {
  const demo = document.getElementById('lyrd-demo-template');
  const trust = document.getElementById('lyrd-trust-template');
  const wheel = document.getElementById('how');
  const faq = document.getElementById('faq');
  if (!(demo && trust && wheel && faq)) return false;
  wheel.before(demo.content.cloneNode(true));
  faq.before(trust.content.cloneNode(true));
  initWalkthrough(document.getElementById('walkthrough'));
  return true;
}

function initWalkthrough(root) {
  const frame = root.querySelector('[data-lyrd-frame]');
  const link = root.querySelector('[data-lyrd-frame-link]');
  const count = root.querySelector('[data-lyrd-frame-number]');
  const stages = [...root.querySelectorAll('[data-lyrd-stage]')];
  const jumps = [...root.querySelectorAll('[data-lyrd-jump]')];
  const dialog = root.querySelector('dialog');
  const player = root.querySelector('[data-lyrd-player]');
  const cc = root.querySelector('[data-lyrd-cc]');
  const caption = root.querySelector('[data-lyrd-caption]');
  const close = root.querySelector('[data-lyrd-close]');
  const viewport = window.matchMedia('(min-width:760px)');
  let current = -1, frameRequest = 0, launch, video;
  function activate(index) {
    if (index === current) return;
    current = index;
    jumps.forEach((jump, i) => i === index ? jump.setAttribute('aria-current','step') : jump.removeAttribute('aria-current'));
    if (!viewport.matches) return;
    const still = stages[index].querySelector('img');
    frame.src = still.getAttribute('src');
    frame.alt = still.alt;
    link.href = frame.src;
    count.textContent = String(index + 1).padStart(2,'0') + ' / ' + String(stages.length).padStart(2,'0');
  }
  function updateFrame() {
    frameRequest = 0;
    const line = innerHeight * .48;
    let i = 0;
    stages.forEach((stage, index) => { if (stage.getBoundingClientRect().top <= line) i = index; });
    activate(i);
  }
  const scrollWatch = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      window.addEventListener('scroll', schedule, { passive:true });
      schedule();
    } else window.removeEventListener('scroll', schedule);
  }, { rootMargin:'120px' });
  function schedule() { if (!frameRequest) frameRequest = requestAnimationFrame(updateFrame); }
  scrollWatch.observe(root);
  viewport.addEventListener('change', () => { current = -1; schedule(); });
  window.addEventListener('resize', schedule, { passive:true });
  activate(0);

  function open(start, trigger) {
    launch = trigger;
    video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = mediaURL;
    video.setAttribute('aria-label','LydiaCRM desktop walkthrough');
    const track = document.createElement('track');
    track.kind = 'captions';
    track.srclang = 'en';
    track.label = 'English';
    track.src = captionsURL;
    video.append(track);
    video.addEventListener('loadedmetadata', () => { if (start) video.currentTime = start; }, { once:true });
    track.track.addEventListener('cuechange', () => {
      caption.textContent = [...(track.track.activeCues || [])].map(cue => cue.text).join('\n');
    });
    player.replaceChildren(video);
    dialog.showModal();
    close.focus();
    video.play().catch(() => {});
    cc.onclick = () => {
      const visible = cc.getAttribute('aria-pressed') === 'true';
      cc.setAttribute('aria-pressed', String(!visible));
      cc.textContent = visible ? 'Show captions' : 'Hide captions';
      caption.hidden = visible;
      track.track.mode = visible ? 'disabled' : 'hidden';
    };
  }
  dialog.addEventListener('close', () => {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    player.replaceChildren();
    caption.hidden = true;
    caption.textContent = '';
    cc.setAttribute('aria-pressed','false');
    cc.textContent = 'Show captions';
    launch?.focus({preventScroll:true});
  });
  close.addEventListener('click', () => dialog.close());
  root.querySelector('[data-lyrd-play]').addEventListener('click', function() { open(0,this); });
  root.querySelectorAll('[data-lyrd-chapter]').forEach((button, i) => {
    button.addEventListener('click', () => open(Number(stages[i].dataset.lyrdTime), button));
  });
}

const standalone = document.getElementById('walkthrough');
if (standalone) initWalkthrough(standalone);
else if (!mount()) {
  const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
  observer.observe(document.getElementById('root'), { childList:true, subtree:true });
}
