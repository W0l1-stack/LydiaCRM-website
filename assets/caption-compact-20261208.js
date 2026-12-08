import { r as React, j as jsxRuntime } from './index-BblA8JY7.js';

const { jsx, jsxs } = jsxRuntime;
const clock = /^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})$/;
const cueTimes = /^(\S+)\s+-->\s+(\S+)/;

function toSeconds(value) {
  const match = clock.exec(value);
  if (!match) return NaN;
  return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
}

export function parseCaptions(source) {
  const input = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!/^WEBVTT(?:\s|$)/.test(input)) return [];
  return input.split(/\n[ \t]*\n/).flatMap(block => {
    const lines = block.trim().split('\n');
    if (/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) return [];
    const where = lines.findIndex(line => cueTimes.test(line.trim()));
    if (where < 0) return [];
    const times = cueTimes.exec(lines[where].trim());
    const start = toSeconds(times[1]);
    const end = toSeconds(times[2]);
    const text = lines.slice(where + 1).join('\n').trim();
    return Number.isFinite(start) && Number.isFinite(end) && end > start && text ? [{ start, end, text }] : [];
  }).sort((a, b) => a.start - b.start);
}

export function CaptionRail({ source, player, children }) {
  const id = React.useId();
  const [enabled, setEnabled] = React.useState(false);
  const [clockTime, setClockTime] = React.useState(null);
  const [loaded, setLoaded] = React.useState({ source: null, cues: [], error: false });
  React.useEffect(() => {
    if (!enabled || loaded.source === source) return;
    const abort = new AbortController();
    fetch(source, { signal: abort.signal, credentials: 'same-origin' })
      .then(response => {
        if (!response.ok) throw new Error('Captions unavailable');
        return response.text();
      })
      .then(text => {
        const cues = parseCaptions(text);
        if (!cues.length) throw new Error('Captions empty');
        if (!abort.signal.aborted) setLoaded({ source, cues, error: false });
      }).catch(() => {
        if (!abort.signal.aborted) setLoaded({ source, cues: [], error: true });
      });
    return () => abort.abort();
  }, [source, enabled, loaded.source]);

  React.useEffect(() => {
    const video = player.current;
    if (!video || !enabled) return;
    function sync() {
      setClockTime(video.ended || video.seeking || video.readyState < 1 ? null : video.currentTime);
    }
    const events = ['loadedmetadata', 'play', 'pause', 'seeking', 'seeked', 'timeupdate', 'ended', 'emptied'];
    events.forEach(event => video.addEventListener(event, sync));
    sync();
    return () => events.forEach(event => video.removeEventListener(event, sync));
  }, [player, enabled]);

  const current = clockTime === null || loaded.source !== source ? [] :
    loaded.cues.filter(cue => clockTime >= cue.start && clockTime < cue.end);
  const text = current.map(cue => cue.text.replace(/\s+/g, ' ')).join(' ');
  const unavailable = loaded.source === source && loaded.error;

  return jsxs('div', { className: 'caption-rail', children: [
    jsxs('div', { className: 'caption-rail-bar', children: [
      jsx('button', {
        type: 'button',
        className: 'caption-rail-toggle',
        'aria-controls': id,
        'aria-pressed': enabled,
        'aria-label': 'English closed captions',
        title: 'English closed captions',
        onClick: () => setEnabled(current => !current),
        children: 'CC',
      }),
      children && jsxs('div', { className: 'caption-rail-actions', children }),
    ] }),
    jsx('p', {
      id,
      className: 'caption-rail-text',
      hidden: !enabled || (!text && !unavailable),
      'aria-live': 'off',
      children: unavailable ? 'Captions unavailable. The written guide is still available.' : text,
    }),
  ] });
}
