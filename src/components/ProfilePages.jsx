import { useLayoutEffect, useRef, useState } from 'react';

export default function ProfilePages({ children }) {
  if (document.documentElement.dataset.layout !== 'app') return children;
  return <PagedProfile>{children}</PagedProfile>;
}

function PagedProfile({ children }) {
  const viewport = useRef(null);
  const content = useRef(null);
  const [position, setPosition] = useState({ page: 1, total: 1 });

  function measure() {
    const panel = viewport.current;
    if (!panel?.clientHeight) return;
    const step = Math.max(1, panel.clientHeight - 32);
    const maxOffset = Math.max(0, panel.scrollHeight - panel.clientHeight);
    const total = Math.ceil(maxOffset / step) + 1;
    const page = panel.scrollTop >= maxOffset - 1 ? total : Math.floor(panel.scrollTop / step) + 1;
    setPosition(previous => previous.page === page && previous.total === total ? previous : { page, total });
  }

  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(viewport.current);
    observer.observe(content.current);
    measure();
    return () => observer.disconnect();
  }, []);

  function changePage(page) {
    const panel = viewport.current;
    panel.scrollTop = (page - 1) * Math.max(1, panel.clientHeight - 32);
    measure();
  }

  return (
    <div className="profile-pages">
      <div className="profile-pages__viewport" ref={viewport} onScroll={measure}>
        <div ref={content}>{children}</div>
      </div>
      {position.total > 1 && (
        <nav className="profile-pages__controls" aria-label="Profile pages">
          <button type="button" disabled={position.page === 1} onClick={() => changePage(position.page - 1)}>
            ‹ Back
          </button>
          <span aria-live="polite">{position.page} of {position.total}</span>
          <button type="button" disabled={position.page === position.total} onClick={() => changePage(position.page + 1)}>
            Next ›
          </button>
        </nav>
      )}
    </div>
  );
}
