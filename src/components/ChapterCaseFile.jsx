import { useId, useLayoutEffect, useRef, useState } from 'react';

export default function ChapterCaseFile({ missionId, children }) {
  if (document.documentElement.dataset.layout !== 'app') {
    return <div className="mission-layout__body chapter-case-file">{children}</div>;
  }
  return <MobileCaseFile key={missionId}>{children}</MobileCaseFile>;
}

function MobileCaseFile({ children }) {
  const viewport = useRef(null);
  const [solving, setSolving] = useState(false);
  const panelId = useId();

  useLayoutEffect(() => {
    viewport.current.scrollTop = 0;
  }, [solving]);

  function revealFeedback(event) {
    if (!event.target.closest('[data-show-chapter-feedback]')) return;
    requestAnimationFrame(() => {
      const panel = viewport.current;
      const feedback = panel?.querySelector('[data-chapter-feedback]');
      if (!feedback) return;
      const bounds = panel.getBoundingClientRect();
      const result = feedback.getBoundingClientRect();
      if (result.bottom > bounds.bottom) {
        panel.scrollTop += Math.min(result.top - bounds.top, result.bottom - bounds.bottom) + 6;
      }
    });
  }

  const [briefing, solver] = children;
  return (
    <div className="mission-layout__body chapter-flow">
      <div id={panelId} ref={viewport} className="chapter-case-file"
        onClick={revealFeedback} tabIndex={0} role="region"
        aria-label={solving ? 'Solve the case' : 'Mission briefing'}>
        {!solving && <div>{briefing}</div>}
        <div hidden={!solving}>{solver}</div>
      </div>
      <div className="chapter-flow__controls">
        <span>{solving ? '2 of 2 · Solve' : '1 of 2 · Briefing'}</span>
        <button type="button" aria-controls={panelId} onClick={() => setSolving(!solving)}>
          {solving ? '‹ Back to briefing' : 'Solve case ›'}
        </button>
      </div>
    </div>
  );
}
