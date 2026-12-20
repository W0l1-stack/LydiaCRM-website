import { CaptionRail } from './caption-compact-20261208.js';
import { r as React, j as runtime } from './index-BblA8JY7.js';
import { P as PlayIcon } from './play-C9BvxyNZ.js';

const { jsx, jsxs } = runtime;
const media = name => './media/help/' + name;

export function chapterAt(chapters, time) {
  for (let i = chapters.length - 1; i >= 0; i--) if (time >= chapters[i].start) return i;
  return 0;
}

function StepButtons({ chapters, steps, current, seek }) {
  return jsx('ol', { className: 'help-tour-chapters', 'aria-label': 'Video steps', children:
    chapters.map((chapter, i) => jsx('li', { children:
      jsxs('button', { type: 'button', onClick: () => seek(i), 'aria-current': current === i ? 'step' : undefined,
        children: [
          jsx('span', { className: 'help-tour-count', 'aria-hidden': true, children: i + 1 }),
          jsx('span', { className: 'help-tour-step-name', children: steps[i][0] }),
          jsx('span', { className: 'help-tour-time', 'aria-hidden': true, children: '0:' + String(Math.floor(chapter.seek)).padStart(2, '0') }),
        ],
      }),
    }, i)),
  });
}

export function GuidedFixVideo({ topic, recording, frame, chapters, active, open, close }) {
  const video = React.useRef(null);
  const watchRef = React.useRef(null);
  const closeRef = React.useRef(null);
  const pending = React.useRef(null);
  const shouldPlay = React.useRef(false);
  const focusOrigin = React.useRef(null);
  const [time, setTime] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [issue, setIssue] = React.useState('');
  const [indicators, setIndicators] = React.useState(true);
  const chapter = chapterAt(chapters, time);
  const mark = chapters[chapter].mark;
  const visible = active && ready && indicators && mark && time >= mark[0] && time < mark[1];

  function launch(autoplay, index, origin) {
    focusOrigin.current = origin;
    pending.current = index === null ? null : chapters[index].seek;
    shouldPlay.current = autoplay;
    setTime(pending.current ?? 0);
    setReady(false);
    setIssue('');
    open();
  }

  React.useEffect(() => {
    if (!active) return;
    closeRef.current?.focus({ preventScroll: true });
    const el = video.current;
    if (!el) return;
    if (shouldPlay.current) {
      shouldPlay.current = false;
      let cancelled = false;
      el.play().catch(error => {
        if (!cancelled && error.name === 'NotAllowedError') setIssue('tap');
      });
      return () => { cancelled = true; el.pause(); };
    }
    return () => el.pause();
  }, [active]);

  function sync() {
    const el = video.current;
    if (el) setTime(el.currentTime);
  }

  function loaded() {
    const el = video.current;
    if (!el) return;
    if (pending.current !== null) {
      el.currentTime = pending.current;
      pending.current = null;
    }
    sync();
  }

  function jump(index) {
    const el = video.current;
    if (!active || !el) {
      launch(false, index, document.activeElement);
      return;
    }
    const target = chapters[index].seek;
    if (el.readyState >= 1) {
      el.currentTime = target;
    } else {
      pending.current = target;
    }
    setTime(target);
  }

  function stop() {
    video.current?.pause();
    close();
    const origin = focusOrigin.current;
    requestAnimationFrame(() => {
      if (origin?.isConnected) origin.focus({ preventScroll: true });
      else watchRef.current?.focus({ preventScroll: true });
    });
  }

  return jsxs('section', {
    className: 'help-tour',
    'aria-labelledby': topic.id + '-tour-title',
    onKeyDown: event => {
      if (active && event.key === 'Escape' && document.fullscreenElement === null) {
        event.stopPropagation(); stop();
      }
    },
    children: [
      jsxs('header', { className: 'help-tour-head', children: [
        jsxs('div', { children: [
          jsx('p', { className: 'help-tour-kicker', children: 'Guided walkthrough' }),
          jsx('h3', { id: topic.id + '-tour-title', children: 'See where to click' }),
          jsx('p', { className: 'help-tour-sub', children: 'Demo workspace · ' + chapters.length + ' steps · Narrated' }),
        ] }),
        active
          ? jsx('button', { type: 'button', className: 'docs-button help-tour-close', ref: closeRef, onClick: stop, children: 'Close video' })
          : jsxs('button', { type: 'button', ref: watchRef, className: 'docs-button docs-button-primary help-tour-open',
              'aria-label': 'Watch ' + topic.short + ' with indicators',
              onClick: event => launch(true, null, event.currentTarget),
              children: [jsx(PlayIcon, { size: 17, 'aria-hidden': true }), ' Watch with indicators'],
            }),
      ] }),
      jsxs('div', { className: 'help-tour-stage', children: [
        active
          ? jsx('video', {
              ref: video, className: 'help-tour-video', controls: true, playsInline: true, preload: 'metadata',
              poster: frame.src, src: media(recording.file), 'aria-label': 'Video: ' + topic.title,
              onLoadedMetadata: loaded, onLoadedData: () => setReady(!video.current?.seeking),
              onTimeUpdate: sync, onSeeking: () => { setReady(false); sync(); },
              onSeeked: () => { sync(); setReady(true); }, onEnded: sync,
              onPlay: () => setIssue(''), onError: () => { setReady(false); setIssue('load'); },
              children: 'Your browser cannot play this video. Use the written steps below.',
            })
          : jsx('img', {
              className: 'help-tour-poster', src: frame.src, alt: frame.alt, width: frame.width, height: frame.height,
              loading: 'lazy', decoding: 'async',
            }),
        visible && jsxs('span', { className: 'help-tour-pointer', 'aria-hidden': true, 'data-near-top': mark[3] < 12 ? 'true' : undefined,
          style: { left: mark[2] + '%', top: mark[3] + '%' }, children: [
            jsx('span', { className: 'help-tour-target' }),
            jsx('span', { className: 'help-tour-pointer-number', children: chapter + 1 }),
          ],
        }),
      ] }),
      jsxs('div', { className: 'help-tour-body', children: [
        active && jsx(CaptionRail, { source: media(recording.captions), player: video, children:
          jsx('button', { type: 'button', className: 'help-tour-indicators', 'aria-pressed': indicators,
            onClick: () => setIndicators(value => !value), children: 'On-screen indicators',
          }),
        }),
        active && issue === 'load' && jsx('p', { className: 'help-tour-note', role: 'status',
          children: 'This video couldn’t open. The numbered steps below cover the same process.',
        }),
        active && issue === 'tap' && jsx('p', { className: 'help-tour-note', role: 'status',
          children: 'Tap Play in the video controls to start the narration.',
        }),
        active && jsx('p', { className: 'help-tour-now', children: 'Step ' + (chapter + 1) + ' of ' + chapters.length + ' · ' + topic.steps[chapter][0] }),
        jsx(StepButtons, { chapters, steps: topic.steps, current: active ? chapter : null, seek: jump }),
        jsx('p', { className: 'help-tour-note', children: 'Choose any step to jump to the relevant part of the recording.' }),
      ] }),
    ],
  });
}
