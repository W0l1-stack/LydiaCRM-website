import { CaptionRail } from './caption-rail-20261208.js';
import { r as React, j as jsxRuntime } from './index-BblA8JY7.js';

const { jsx, jsxs } = jsxRuntime;
const chapters = [
  { label: 'Receive the request', time: 0, guide: 'take-a-request-and-plan-the-work', detail: 'See Riley submit the west-lobby request in the customer portal.' },
  { label: 'Approve the quote', time: 6.44, guide: 'manage-deals-and-quotes', detail: 'Follow the office as it turns the request into a quote and Riley approves it in the portal.' },
  { label: 'Book the visit', time: 17.44, guide: 'schedule-and-complete-a-visit', detail: 'Open the approved job, schedule the west-lobby visit and assign it.' },
  { label: 'Finish the visit', time: 23.48, guide: 'schedule-and-complete-a-visit', detail: 'From My day, complete the visit and leave a staff-only note.' },
  { label: 'Issue the report', time: 28.36, guide: 'issue-a-service-report', detail: 'Review the exact report and make it available to the authorized portal recipient.' },
  { label: 'Open the draft', time: 39.4, guide: 'review-and-send-an-invoice', detail: 'Check the payer and service site before creating one unsent invoice draft.' },
];
const media = {
  file: './media/field-workflow/request-to-draft-desktop-narrated-v1.mp4',
  captions: './media/field-workflow/request-to-draft-desktop-narrated-v1.vtt',
  poster: './media/field-workflow/request-to-draft-desktop-poster-v1.webp',
  width: 1280,
  height: 800,
  seconds: 50.2,
};

function clock(seconds) {
  const display = Math.floor(seconds);
  return Math.floor(display / 60) + ':' + String(display % 60).padStart(2, '0');
}

function chapterAt(seconds) {
  return chapters.reduce((index, chapter, i) => seconds + 0.025 >= chapter.time ? i : index, 0);
}

export function WorkflowFilm({ active, onOpen, onClose, openArticle }) {
  const [selected, setSelected] = React.useState(0);
  const [issue, setIssue] = React.useState('');
  const player = React.useRef(null);
  const watch = React.useRef(null);
  const pending = React.useRef(null);
  const intent = React.useRef(null);
  const restoreFocus = React.useRef(false);
  const current = chapters[selected];

  function seek(node, index) {
    pending.current = index;
    if (node.readyState >= 1) {
      node.currentTime = chapters[index].time;
      pending.current = null;
    }
  }

  function tryStart(node) {
    node.muted = false;
    node.play().catch(error => {
      if (error.name === 'NotAllowedError' && node.isConnected) setIssue('tap-play');
    });
  }

  React.useEffect(() => {
    if (!active) {
      if (restoreFocus.current) watch.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
      return;
    }
    const node = player.current;
    const trigger = intent.current;
    intent.current = null;
    if (!node) return;
    if (pending.current !== null) seek(node, pending.current);
    if (trigger) tryStart(node);
    if (trigger === 'watch') {
      node.scrollIntoView({ block: 'nearest' });
      node.focus({ preventScroll: true });
    }
    return () => node.pause();
  }, [active]);

  function start(index, trigger) {
    setIssue('');
    setSelected(index);
    pending.current = index;
    intent.current = trigger;
    if (!active) onOpen();
  }

  function chooseChapter(event) {
    const index = Number(event.target.value);
    if (!active || !player.current) {
      start(index, 'chapter');
      return;
    }
    setSelected(index);
    seek(player.current, index);
  }

  function close(returnFocus = true) {
    pending.current = null;
    intent.current = null;
    restoreFocus.current = returnFocus;
    player.current?.pause();
    onClose();
  }

  function retry() {
    const node = player.current;
    if (!node) return;
    setIssue('');
    pending.current = selected;
    node.load();
    tryStart(node);
  }

  return jsxs('section', {
    className: 'docs-guide workflow-film workflow-desktop',
    'aria-labelledby': 'workflow-guide',
    style: { '--workflow-frame-ratio': media.width + ' / ' + media.height },
    onKeyDown: event => {
      if (active && event.key === 'Escape' && !event.target.closest('select')) {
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
        jsx('span', { className: 'docs-chip', children: 'Desktop app · Demo data' }),
      ] }),
      jsxs('div', { className: 'workflow-film-layout', children: [
        jsxs('div', { className: 'workflow-film-view', children: [
          active ? jsx('video', {
            id: 'workflow-desktop-player',
            ref: player,
            className: 'workflow-film-player',
            controls: true,
            playsInline: true,
            preload: 'metadata',
            tabIndex: 0,
            src: media.file,
            poster: media.poster,
            'aria-label': 'Desktop request-to-draft walkthrough with narration and English captions',
            onLoadedMetadata: event => {
              if (pending.current !== null) seek(event.currentTarget, pending.current);
            },
            onTimeUpdate: event => {
              const node = event.currentTarget;
              if (pending.current === null && !node.seeking) {
                setSelected(chapterAt(node.currentTime));
              }
            },
            onError: () => setIssue('load'),
            onPlay: () => setIssue(''),
            children: 'Video unavailable in this browser. You can still read the linked steps.',
          }) : jsxs('button', {
            ref: watch,
            type: 'button',
            className: 'workflow-film-poster',
            onClick: () => start(0, 'watch'),
            'aria-label': 'Play desktop request-to-draft walkthrough with sound',
            children: [
              jsx('img', { src: media.poster, alt: '', width: media.width, height: media.height, loading: 'lazy', decoding: 'async' }),
              jsxs('span', { className: 'workflow-film-play', children: [
                jsx('svg', { viewBox: '0 0 12 12', width: 13, height: 13, 'aria-hidden': true, focusable: false, children: jsx('path', { d: 'M3 2l7 4-7 4V2z', fill: 'currentColor' }) }),
                ' Play walkthrough',
              ] }),
            ],
          }),
          active && jsx(CaptionRail, { source: media.captions, player }),
          jsx('p', { className: 'workflow-film-note', children: clock(media.seconds) + ' · Voice narration · English captions' }),
          active && jsx('button', { type: 'button', className: 'docs-button workflow-film-close', onClick: () => close(), children: 'Close video' }),
          issue === 'tap-play' && jsx('p', { className: 'workflow-film-note', role: 'status', children: 'Tap Play in the video controls to start with sound.' }),
          issue === 'load' && jsxs('p', { className: 'workflow-film-error', role: 'status', children: [
            'The video couldn’t load. ',
            jsx('button', { type: 'button', className: 'docs-button', onClick: retry, children: 'Try again' }),
          ] }),
        ] }),
        jsxs('div', { className: 'workflow-film-chapters', children: [
          jsx('label', { htmlFor: 'workflow-desktop-chapter', className: 'workflow-chapter-label', children: 'Jump to a step' }),
          jsx('select', {
            id: 'workflow-desktop-chapter',
            className: 'workflow-chapter-select',
            value: selected,
            'aria-controls': active ? 'workflow-desktop-player' : undefined,
            onChange: chooseChapter,
            children: chapters.map((chapter, index) =>
              jsx('option', { value: index, children: clock(chapter.time) + ' · ' + chapter.label }, chapter.label)),
          }),
          jsxs('div', { className: 'workflow-film-detail', children: [
            jsx('p', { children: current.detail }),
            jsx('a', {
              href: '#' + current.guide,
              onClick: event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) close(false); openArticle(event, current.guide); },
              children: 'Read the full steps',
            }),
          ] }),
        ] }),
      ] }),
    ],
  });
}
