import { useId, useLayoutEffect, useRef, useState } from 'react';
import MissionTutor from './MissionTutor';
import WorldDifficulty from './WorldDifficulty';

export default function ChapterCaseFile({ world, missionId, missionTitle, missionHint, children }) {
  const tutor = <div className="chapter-assistance">
    <WorldDifficulty key={world} world={world} />
    <MissionTutor key={missionId} world={world} missionTitle={missionTitle} missionHint={missionHint} />
  </div>;
  if (document.documentElement.dataset.layout !== 'app') {
    return <div className="mission-layout__body chapter-case-file">{tutor}{children}</div>;
  }
  return <MobileCaseFile key={missionId} tutor={tutor}>{children}</MobileCaseFile>;
}

function MobileCaseFile({ children, tutor }) {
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
        {tutor}
        <button type="button" aria-controls={panelId} onClick={() => setSolving(!solving)}>
          {solving ? '‹ Back to briefing' : 'Solve case ›'}
        </button>
      </div>
    </div>
  );
}
