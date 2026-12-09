import { useId, useLayoutEffect, useRef, useState } from 'react';

export default function ChapterPages({ missionId, children }) {
  const isApp = document.documentElement.dataset.layout === 'app';
  return isApp
    ? <AppChapterPages key={missionId}>{children}</AppChapterPages>
    : <div className="mission-layout__body">{children}</div>;
}

function AppChapterPages({ children }) {
  const [section, setSection] = useState(0);
  const [position, setPosition] = useState({ current: 1, total: 1 });
  const viewport = useRef(null);
  const id = useId();
  const labels = ['Briefing', 'Solve'];

  function measure() {
    const panel = viewport.current;
    if (!panel || !panel.clientHeight) return;
    const step = Math.max(1, panel.clientHeight - 20);
    const max = Math.max(0, panel.scrollHeight - panel.clientHeight);
    const total = Math.ceil(max / step) + 1;
    const current = panel.scrollTop >= max - 1
      ? total
      : Math.floor(panel.scrollTop / step) + 1;
    setPosition(previous => previous.current === current && previous.total === total
      ? previous : { current, total });
  }

  useLayoutEffect(() => {
    const panel = viewport.current;
    panel.scrollTop = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    for (const pane of panel.children) observer.observe(pane);
    measure();
    return () => observer.disconnect();
  }, [section]);

  function goToPage(page) {
    const panel = viewport.current;
    panel.scrollTop = (page - 1) * Math.max(1, panel.clientHeight - 20);
    measure();
  }

  function revealFeedback(event) {
    if (!event.target.closest('[data-show-chapter-feedback]')) return;
    requestAnimationFrame(() => {
      const panel = viewport.current;
      const feedback = panel?.querySelector('[data-chapter-feedback]:not([hidden])');
      if (!feedback || !feedback.getClientRects().length) return;
      const viewportBottom = panel.getBoundingClientRect().bottom;
      if (feedback.getBoundingClientRect().bottom <= viewportBottom) return;
      panel.scrollTop += feedback.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      measure();
    });
  }

  return (
    <div className="mission-layout__body chapter-pages">
      <nav className="chapter-pages__tabs" aria-label="Mission sections">
        {labels.map((label, index) => (
          <button key={label} type="button" aria-pressed={section === index}
            aria-controls={id + index} onClick={() => setSection(index)}>
            {label}
          </button>
        ))}
      </nav>
      <div className="chapter-pages__viewport" ref={viewport} onScroll={measure} onClick={revealFeedback}>
        {children.map((pane, index) => (
          <div key={labels[index]} id={id + index} hidden={section !== index}>{pane}</div>
        ))}
      </div>
      {position.total > 1 && (
        <nav className="chapter-pages__pagination" aria-label={labels[section] + ' pages'}>
          <button type="button" onClick={() => goToPage(position.current - 1)} disabled={position.current === 1}>
            ‹ Back
          </button>
          <span aria-live="polite">{position.current} / {position.total}</span>
          <button type="button" onClick={() => goToPage(position.current + 1)} disabled={position.current === position.total}>
            More ›
          </button>
        </nav>
      )}
    </div>
  );
}
