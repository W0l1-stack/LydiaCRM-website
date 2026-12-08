import { CaptionRail } from './caption-compact-20261208.js';
import { r as React, j as jsxRuntime } from './index-BblA8JY7.js';

const { jsx, jsxs } = jsxRuntime;
const media = {
  file: './media/field-workflow/request-to-draft-desktop-narrated-v1.mp4',
  captions: './media/field-workflow/request-to-draft-desktop-narrated-v1.vtt',
  poster: './media/field-workflow/request-to-draft-desktop-poster-v1.webp',
};

export function WorkflowFilm({ active, onOpen, onClose, openArticle }) {
  const player = React.useRef(null);
  const launch = React.useRef(null);
  const restoreFocus = React.useRef(false);
  const [issue, setIssue] = React.useState('');

  function tryPlay(video) {
    video.muted = false;
    video.play().catch(error => {
      if (error.name === 'NotAllowedError' && video.isConnected) setIssue('tap-play');
    });
  }

  React.useEffect(() => {
    if (!active) {
      if (restoreFocus.current) launch.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
      return;
    }
    const video = player.current;
    if (!video) return;
    tryPlay(video);
    video.focus({ preventScroll: true });
    return () => video.pause();
  }, [active]);

  function close(returnFocus = true) {
    restoreFocus.current = returnFocus;
    player.current?.pause();
    onClose();
  }

  const guide = jsx('a', {
    className: 'workflow-clean-guide',
    href: '#take-a-request-and-plan-the-work',
    onClick: event => {
      if (active && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) close(false);
      openArticle(event, 'take-a-request-and-plan-the-work');
    },
    children: 'Read the written guide',
  });

  return jsxs('section', {
    className: 'docs-guide workflow-film workflow-clean',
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
        jsx('span', { className: 'docs-chip', children: '0:50 · Narrated walkthrough' }),
      ] }),
      active ? jsx('video', {
        ref: player, className: 'workflow-film-player', controls: true, playsInline: true,
        preload: 'metadata', tabIndex: 0, src: media.file, poster: media.poster,
        'aria-label': 'From request to draft invoice, narrated desktop walkthrough',
        onError: () => setIssue('load'),
        onPlay: () => setIssue(''),
        children: 'This browser cannot play the video. Use the written guide below.',
      }) : jsxs('button', {
        ref: launch, type: 'button', className: 'workflow-film-poster',
        onClick: () => { setIssue(''); onOpen(); },
        'aria-label': 'Play desktop request-to-draft walkthrough with sound',
        children: [
          jsx('img', { src: media.poster, alt: '', width: 1280, height: 800, loading: 'lazy', decoding: 'async' }),
          jsxs('span', { className: 'workflow-film-play', children: [
            jsx('svg', { viewBox: '0 0 12 12', width: 13, height: 13, 'aria-hidden': true, focusable: false, children: jsx('path', { d: 'M3 2l7 4-7 4V2z', fill: 'currentColor' }) }),
            ' Play walkthrough',
          ] }),
        ],
      }),
      active ? jsxs(CaptionRail, {
        source: media.captions, player,
        children: [
          guide,
          jsx('button', { type: 'button', className: 'workflow-clean-close', onClick: () => close(), children: 'Close video' }),
        ],
      }) : jsx('div', { className: 'workflow-clean-footer', children: guide }),
      issue === 'tap-play' && jsx('p', { className: 'workflow-film-note', role: 'status', children: 'Tap Play in the video controls to start with sound.' }),
      issue === 'load' && jsxs('p', { className: 'workflow-film-error', role: 'status', children: [
        'The video couldn’t load. ',
        jsx('button', { type: 'button', className: 'docs-button', onClick: () => {
          if (!player.current) return;
          setIssue('');
          player.current.load();
          tryPlay(player.current);
        }, children: 'Try again' }),
      ] }),
    ],
  });
}
