/* Add the field-service film to the existing baked Home build.
   This module never changes the product tour, Help Centre or shared bundles. */
const app = document.getElementById('root');
const films = [
  [0, 'Request', 'A customer asks for a deep clean at Oak House.'],
  [4, 'Visit', 'The crew completes the visit and saves its checklist and photos.'],
  [8, 'Report', 'The office reviews the customer copy and issues the service report for that site.'],
  [12, 'Draft', 'The office checks the payer and reviews one draft. Nothing is sent.'],
];
const path = './media/lydiacrm-field-film-20261207.mp4';
function addFilm() {
  const main = app.querySelector('main');
  const hero = main?.querySelector('#top') || main?.firstElementChild;
  if (!hero || app.querySelector('#field-film')) return;
  const section = document.createElement('section');
  section.id = 'field-film';
  section.className = 'ld-film';
  section.setAttribute('aria-labelledby', 'ld-film-title');
  section.innerHTML = `
    <header class="ld-film-heading">
      <div>
        <p class="ld-film-kicker"><span></span> FIELD SERVICE, IN MOTION</p>
        <h2 id="ld-film-title">From service request<br>to draft invoice.</h2>
      </div>
      <p>Follow one cleaning visit from the customer’s request to a report and an invoice draft, ready for the office to review.</p>
    </header>
    <figure class="ld-film-frame">
      <video controls playsinline preload="none" poster="./media/lydiacrm-field-film-20261207.webp"
        aria-label="Illustrated LydiaCRM workflow: request, visit, report and invoice draft">
        <source src="${path}" type="video/mp4">
        <a href="${path}">Open the field-service film</a>
      </video>
      <figcaption>
        <span><strong>Oak House</strong> · Sample workflow</span>
        <span>16 seconds · Captions in video · No audio</span>
      </figcaption>
    </figure>
    <div class="ld-film-chapters" role="group" aria-label="Film chapters">
      ${films.map(([seconds, name], i) => `<button type="button" data-seconds="${seconds}" aria-label="Jump to ${name}"><span>0${i+1}</span>${name}</button>`).join('')}
    </div>
    <div class="ld-film-footer">
      <details><summary>Read the transcript</summary><ol>${films.map(([, n, s]) => `<li><strong>${n}:</strong> ${s}</li>`).join('')}</ol></details>
      <a href="./docs.html#take-a-request-and-plan-the-work">Read the Help Centre guide <span aria-hidden="true">↗</span></a>
    </div>`;
  hero.after(section);
  const video = section.querySelector('video');
  const buttons = [...section.querySelectorAll('[data-seconds]')];
  let pending = null;
  function mark(seconds) {
    const index = Math.min(3, Math.floor(seconds / 4));
    buttons.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'step' : 'false'));
  }
  video.addEventListener('loadedmetadata', () => {
    if (pending !== null) { const seconds = pending; pending = null; video.currentTime = seconds; mark(seconds); }
  });
  video.addEventListener('timeupdate', () => { if (pending === null) mark(video.currentTime); });
  video.addEventListener('seeked', () => mark(video.currentTime));
  video.addEventListener('error', () => {
    if (section.querySelector('.ld-film-error')) return;
    const fallback = document.createElement('p');
    fallback.className = 'ld-film-error';
    fallback.innerHTML = `This player couldn’t load the clip. <a href="${path}">Open the video directly</a> or read the transcript below.`;
    video.after(fallback);
  });
  buttons.forEach(button => button.addEventListener('click', () => {
    pending = Number(button.dataset.seconds);
    mark(pending);
    if (video.readyState >= 1) { video.currentTime = pending; pending = null; }
    video.play().catch(() => {});
  }));
  mark(0);
}
if (app) {
  const watch = new MutationObserver(addFilm);
  watch.observe(app, {childList:true,subtree:true});
  addFilm();
}
