import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getOfflineDownloads } from '../services/offlineStorage';
import sqlEngine from '../services/sqlEngine';
import pythonEngine from '../services/pythonEngine';
import javaEngine from '../services/javaEngine';
import cppEngine from '../services/cppEngine';
import backendEngine from '../services/backendEngine';
import frontendEngine from '../services/frontendEngine';

export default function OfflineLibrary() {
  const downloads = Object.values(getOfflineDownloads());
  const [openWorld, setOpenWorld] = useState(downloads[0]?.world || '');

  return (
    <main className="offline-library">
      <header className="offline-library__header">
        <Link to="/worlds" className="offline-library__back">‹ Worlds</Link>
        <div>
          <p className="offline-library__eyebrow">NO-INTERNET CASE FILES</p>
          <h1>Offline library</h1>
          <p>Read downloaded CodeSaga worlds without a connection.</p>
        </div>
      </header>
      {downloads.length === 0 ? (
        <section className="offline-library__empty">
          <span aria-hidden="true">📥</span>
          <h2>Nothing downloaded yet</h2>
          <p>Return to Worlds and tap Download world on any programming world.</p>
          <Link to="/worlds" className="offline-library__button">Browse worlds</Link>
        </section>
      ) : (
        <div className="offline-library__grid">
          {downloads.map(download => (
            <section key={download.world} className="offline-library__world">
              <button type="button" className="offline-library__world-button"
                onClick={() => setOpenWorld(openWorld === download.world ? '' : download.world)}>
                <span>{download.name}</span>
                <small>{download.chapters.length} chapters {openWorld === download.world ? '⌃' : '⌄'}</small>
              </button>
              {openWorld === download.world && (
                <div className="offline-library__chapters">
                  {download.chapters.map(chapter => (
                    <article key={chapter.id} className="offline-library__chapter">
                      <h2>Chapter {chapter.id}: {chapter.title}</h2>
                      {chapter.description && <p>{chapter.description}</p>}
                      {chapter.missions.map(mission => <OfflineMission key={mission.id} world={download.world} mission={mission} />)}
                    </article>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

function OfflineMission({ world, mission }) {
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const options = Array.isArray(mission.options) ? mission.options : [];

  function optionText(option) {
    if (typeof option === 'string') return option;
    return option?.text || String(option ?? '');
  }

  function submit() {
    if (selected === null || !options.length) return;
    const correctIndex = mission.answerIndex ?? mission.correctPair ?? mission.correctOption;
    setResult(selected === correctIndex ? 'correct' : 'wrong');
  }

  return (
    <div className="offline-library__mission">
      <strong>{mission.title}</strong>
      <span>{mission.story}</span>
      {mission.example && <pre>{mission.example}</pre>}
      {options.length > 0 && (
        <div className="offline-library__mcq" aria-label="Offline multiple choice question">
          {options.map((option, index) => (
            <button key={index} type="button"
              className={selected === index ? 'offline-library__option offline-library__option--selected' : 'offline-library__option'}
              onClick={() => { setSelected(index); setResult(null); }}>
              <b>{String.fromCharCode(65 + index)}.</b> {optionText(option)}
            </button>
          ))}
          <button type="button" className="offline-library__submit" disabled={selected === null} onClick={submit}>
            {result === 'correct' ? '✓ Correct' : 'Check answer'}
          </button>
          {result === 'wrong' && <span className="offline-library__wrong">Not quite. Try another option.</span>}
        </div>
      )}
      {options.length === 0 && <OfflineCodeEditor world={world} mission={mission} />}
    </div>
  );
}

function OfflineCodeEditor({ world, mission }) {
  const initialCode = mission.template || mission.buggyQuery || mission.buggyCode || mission.initialCode || '';
  const [code, setCode] = useState(initialCode);
  const [output, setOutput] = useState(null);

  function runCode() {
    try {
      let result;
      if (world === 'sql') result = sqlEngine.execute(code);
      else if (world === 'python') result = pythonEngine.execute(code);
      else if (world === 'java') result = javaEngine.execute(code);
      else if (world === 'cpp') result = cppEngine.execute(code);
      else if (world === 'backend') result = backendEngine.execute(code);
      else if (world === 'frontend') result = frontendEngine.execute(code, '', '');
      else result = { success: false, error: 'Offline engine unavailable for this world.' };
      setOutput(result);
    } catch (error) {
      setOutput({ success: false, error: error.message || 'Could not run this code offline.' });
    }
  }

  return (
    <div className="offline-library__editor">
      <label htmlFor={`offline-code-${mission.id}`}>Offline code editor</label>
      <textarea id={`offline-code-${mission.id}`} value={code} onChange={event => setCode(event.target.value)}
        placeholder="Write your solution here…" spellCheck="false" />
      <button type="button" className="offline-library__submit" onClick={runCode}>▶ Run offline</button>
      {output && <pre className={output.success ? 'offline-library__output' : 'offline-library__output offline-library__output--error'}>
        {output.success ? (Array.isArray(output.output) ? output.output.join('\n') : String(output.output ?? 'Code executed successfully.')) : (output.error || 'Execution failed.')}
      </pre>}
    </div>
  );
}
