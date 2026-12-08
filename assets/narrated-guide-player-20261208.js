import { X as CloseIcon, r as React, j as jsxRuntime } from './index-BblA8JY7.js';
import { P as PlayIcon } from './play-C9BvxyNZ.js';

const { jsx, jsxs } = jsxRuntime;
const asset = name => './media/help/' + name;

export function NarratedGuidePlayer({ topic, recording, active, open, close }) {
  const launchButton = React.useRef(null);
  const closeButton = React.useRef(null);
  const player = React.useRef(null);
  const recoverFocus = React.useRef(false);
  const userRequestedPlay = React.useRef(false);
  const [retryCount, setRetryCount] = React.useState(0);
  const [issue, setIssue] = React.useState('');
  const time = Math.floor(recording.seconds / 60) + ':' + String(recording.seconds % 60).padStart(2, '0');

  React.useEffect(() => {
    if (!active) {
      if (recoverFocus.current) launchButton.current?.focus({ preventScroll: true });
      recoverFocus.current = false;
      return;
    }
    closeButton.current?.focus({ preventScroll: true });
    const video = player.current;
    if (!video) return;
    if (!userRequestedPlay.current) return () => video.pause();
    userRequestedPlay.current = false;
    let alive = true;
    video.muted = false;
    video.play().catch(error => {
      if (alive && error.name === 'NotAllowedError') setIssue('tap-play');
    });
    return () => { alive = false; video.pause(); };
  }, [active, retryCount]);

  function watch() {
    userRequestedPlay.current = true;
    setIssue('');
    open();
  }

  function stop() {
    recoverFocus.current = true;
    userRequestedPlay.current = false;
    player.current?.pause();
    close();
  }

  function retry() {
    userRequestedPlay.current = true;
    setIssue('');
    setRetryCount(current => current + 1);
  }

  const title = recording.title || 'Video walkthrough';
  return jsxs('section', {
    className: 'docs-recording',
    'aria-labelledby': topic.id + '-recording',
    onKeyDown: event => {
      if (active && event.key === 'Escape') {
        event.stopPropagation();
        stop();
      }
    },
    children: [
      jsxs('div', { className: 'docs-recording-bar', children: [
        jsxs('div', { children: [
          jsx('h3', { id: topic.id + '-recording', children: title }),
          jsx('p', { children: 'Recorded in LydiaCRM with demo data · ' + time + ' · Voice narration' }),
        ] }),
        active ? jsxs('button', {
          type: 'button',
          ref: closeButton,
          className: 'docs-button',
          onClick: stop,
          children: [jsx(CloseIcon, { size: 16, 'aria-hidden': true }), ' Close video'],
        }) : jsxs('button', {
          type: 'button',
          ref: launchButton,
          className: 'docs-button docs-button-primary',
          'aria-label': 'Open video for ' + topic.short,
          onClick: watch,
          children: [jsx(PlayIcon, { size: 16, 'aria-hidden': true }), ' Watch'],
        }),
      ] }),
      active && jsxs(React.Fragment, { children: [
        jsxs('video', {
          className: 'docs-recording-video' + (recording.portrait ? ' docs-recording-portrait' : ''),
          ref: player,
          controls: true,
          playsInline: true,
          preload: 'metadata',
          'aria-label': 'Video: ' + topic.title,
          src: asset(recording.file),
          onError: () => setIssue('load'),
          onPlay: () => setIssue(''),
          children: [
            jsx('track', { kind: 'captions', label: 'English', srcLang: 'en', src: asset(recording.captions), default: true }),
            'Your browser cannot play this video. The written steps are below.',
          ],
        }, retryCount),
        issue === 'load' ? jsxs('div', { className: 'docs-recording-error', role: 'status', children: [
          jsx('p', { children: 'The video couldn’t load. You can retry or use the written steps below.' }),
          jsx('button', { type: 'button', className: 'docs-button', onClick: retry, children: 'Retry video' }),
        ] }) : issue === 'tap-play' ? jsx('p', {
          className: 'docs-recording-note',
          role: 'status',
          children: 'Tap Play in the video controls to hear the narration.',
        }) : jsx('p', {
          className: 'docs-recording-note',
          children: 'English captions are available in the player.',
        }),
      ] }),
    ],
  });
}
