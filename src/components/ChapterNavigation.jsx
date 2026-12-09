export default function ChapterNavigation({ currentChapter, onSelect, children }) {
  if (document.documentElement.dataset.layout !== 'app') {
    return <div className="mission-layout__chapters" aria-label="Chapters">{children}</div>;
  }

  return (
    <label className="mission-layout__chapter-picker">
      <span>Chapter</span>
      <select value={currentChapter} onChange={event => onSelect(Number(event.target.value))}>
        {children.map(({ props }) => (
          <option key={props['data-chapter-id']} value={props['data-chapter-id']} disabled={props.disabled}>
            {props['data-chapter-id']} · {props['data-chapter-title']}
          </option>
        ))}
      </select>
    </label>
  );
}
