import { useLayoutEffect, useRef } from 'react';

export default function ChapterCaseFile({ missionId, children }) {
  const viewport = useRef(null);
  const isApp = document.documentElement.dataset.layout === 'app';

  useLayoutEffect(() => {
    if (isApp) viewport.current.scrollTop = 0;
  }, [isApp, missionId]);

  function revealFeedback(event) {
    if (!isApp || !event.target.closest('[data-show-chapter-feedback]')) return;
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

  return (
    <div ref={viewport} className="mission-layout__body chapter-case-file"
      onClick={revealFeedback} tabIndex={isApp ? 0 : undefined}
      role={isApp ? 'region' : undefined} aria-label={isApp ? 'Mission case file' : undefined}>
      {children}
    </div>
  );
}
