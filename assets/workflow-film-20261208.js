import { r as React, j as jsxRuntime } from './index-BblA8JY7.js';

const { jsx, jsxs } = jsxRuntime;
const chapters = [
  { label: 'Receive the request', time: 0, clock: '0:00', guide: 'take-a-request-and-plan-the-work', detail: 'Follow the email into Inbox, then see Riley submit the request from the customer portal.' },
  { label: 'Book the visit', time: 36.833, clock: '0:37', guide: 'schedule-and-complete-a-visit', detail: 'Open the approved job, schedule the west-lobby visit and assign Casey.' },
  { label: 'Finish the visit', time: 46.750, clock: '0:47', guide: 'schedule-and-complete-a-visit', detail: 'From My day, complete the visit and leave a staff-only note.' },
  { label: 'Issue the report', time: 55.833, clock: '0:56', guide: 'issue-a-service-report', detail: 'Review the exact report and make it available to the authorized portal recipient.' },
  { label: 'Open the draft', time: 69.333, clock: '1:09', guide: 'review-and-send-an-invoice', detail: 'Check the payer and service site before creating one unsent invoice draft.' },
];
const media = {
  file: './media/field-workflow/request-to-draft-narrated-v1.mp4',
  captions: './media/field-workflow/request-to-draft-narrated-v1.vtt',
  poster: './media/field-workflow/request-to-draft-poster-v1.webp',
};

function chapterAt(seconds) {
  return chapters.reduce((index, chapter, i) => seconds >= chapter.time ? i : index, 0);
}

export function WorkflowFilm({ active, onOpen, onClose, openArticle }) {
  const [selected, setSelected] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [needsPlay, setNeedsPlay] = React.useState(false);
  const player = React.useRef(null);
  const watch = React.useRef(null);
  const pending = React.useRef(null);
  const restoreFocus = React.useRef(false);
  const current = chapters[selected];

  function seekAndPlay(node, index) {
    const time = chapters[index].time;
    node.muted = false;
    if (node.readyState >= 1) {
      pending.current = null;
      node.currentTime = time;
    } else {
      pending.current = index;
    }
    node.play().then(() => setNeedsPlay(false), () => setNeedsPlay(true));
    node.scrollIntoView({ block: 'nearest' });
    node.focus({ preventScroll: true });
  }

  React.useEffect(() => {
    if (active && player.current && pending.current !== null) {
      seekAndPlay(player.current, pending.current);
    } else if (!active && restoreFocus.current) {
      restoreFocus.current = false;
      watch.current?.focus({ preventScroll: true });
    }
  }, [active]);

  function playChapter(index) {
    setFailed(false);
    setNeedsPlay(false);
    setSelected(index);
    pending.current = index;
    if (active && player.current) {
      if (player.current.error) player.current.load();
      seekAndPlay(player.current, index);
    } else {
      onOpen();
    }
  }

  function close() {
    pending.current = null;
    restoreFocus.current = true;
    onClose();
  }

  return jsxs('section', {
    className: 'docs-guide workflow-film',
    'aria-labelledby': 'workflow-guide',
    onKeyDown: event => {
      if (active && event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    },
    children: [
      jsxs('header', { className: 'docs-guide-head', children: [
        jsxs('div', { children: [
          jsx('p', { className: 'eyebrow', children: 'Video walkthrough' }),
          jsx('h2', { id: 'workflow-guide', children: 'From request to draft invoice' }),
        ] }),
        jsx('span', { className: 'docs-chip', children: 'Real app · Demo data' }),
      ] }),
      jsxs('div', { className: 'workflow-film-layout', children: [
        jsxs('div', { className: 'workflow-film-view', children: [
          active ? jsxs('video', {
            ref: player,
            className: 'workflow-film-player',
            controls: true,
            playsInline: true,
            preload: 'none',
            muted: false,
            tabIndex: 0,
            src: media.file,
            poster: media.poster,
            'aria-label': 'From request to draft invoice with narration and English captions',
            onLoadedMetadata: event => {
              if (pending.current !== null) {
                const intended = pending.current;
                pending.current = null;
                event.currentTarget.currentTime = chapters[intended].time;
              }
            },
            onTimeUpdate: event => {
              if (pending.current === null && !event.currentTarget.seeking) {
                setSelected(chapterAt(event.currentTarget.currentTime));
              }
            },
            onError: () => setFailed(true),
            children: [
              jsx('track', { kind: 'captions', src: media.captions, srcLang: 'en', label: 'English', default: true }),
              'Video unavailable in this browser. You can still read the linked steps.',
            ],
          }) : jsxs('button', {
            ref: watch,
            type: 'button',
            className: 'workflow-film-poster',
            onClick: () => playChapter(0),
            'aria-label': 'Play request-to-draft walkthrough with sound',
            children: [
              jsx('img', { src: media.poster, alt: '', width: 416, height: 844, loading: 'lazy', decoding: 'async' }),
              jsxs('span', { className: 'workflow-film-play', children: [
                jsx('svg', { viewBox: '0 0 12 12', width: 13, height: 13, 'aria-hidden': true, focusable: false, children: jsx('path', { d: 'M3 2l7 4-7 4V2z', fill: 'currentColor' }) }),
                ' Play walkthrough',
              ] }),
            ],
          }),
          jsx('p', { className: 'workflow-film-note', children: '1:19 · Voice narration · English captions' }),
          active && jsx('button', { type: 'button', className: 'docs-button workflow-film-close', onClick: close, children: 'Close video' }),
          needsPlay && !failed && jsx('p', { className: 'workflow-film-note', role: 'status', children: 'Tap Play in the video controls to start with sound.' }),
          failed && jsxs('p', { className: 'workflow-film-error', role: 'status', children: [
            'The video couldn’t load. ',
            jsx('button', { type: 'button', className: 'docs-button', onClick: () => playChapter(selected), children: 'Try again' }),
          ] }),
        ] }),
        jsxs('div', { className: 'workflow-film-chapters', children: [
          jsx('h3', { children: 'Jump to a step' }),
          jsx('ol', { className: 'docs-step-list', 'aria-label': 'Video chapters', children: chapters.map((chapter, index) =>
            jsx('li', { children: jsxs('button', {
              type: 'button',
              'aria-current': selected === index ? 'step' : undefined,
              onClick: () => playChapter(index),
              children: [jsx('span', { className: 'workflow-film-time', 'aria-hidden': true, children: chapter.clock }), chapter.label],
            }) }, chapter.label),
          ) }),
          jsxs('div', { className: 'workflow-film-detail', children: [
            jsx('p', { children: current.detail }),
            jsx('a', {
              href: '#' + current.guide,
              onClick: event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) close(); openArticle(event, current.guide); },
              children: 'Read the full steps',
            }),
          ] }),
        ] }),
      ] }),
    ],
  });
}
