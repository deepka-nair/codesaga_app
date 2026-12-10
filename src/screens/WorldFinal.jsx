import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import GameButton from '../components/GameButton';
import PixelPanel from '../components/PixelPanel';
import { interviews, projects, interviewOptions, interviewScore } from '../data/worldFinals';
import { WORLD_CERTIFICATES } from '../utils/worldCertificates';
import { finalUnlocked } from '../utils/finalChallenge';
import { publishCapstoneToGithub } from '../services/githubService';
import useStore from '../store/useStore';

const passScore = 7;

export default function WorldFinal() {
  const { world } = useParams();
  const state = useStore();
  if (!Object.hasOwn(projects, world) || !finalUnlocked(state, world)) {
    return (
      <main className="world-final"><PixelPanel>
        <h1>Final case locked</h1>
        <p>Sign in and finish every chapter in this world to open the interview.</p>
        <Link to="/worlds">Return to worlds</Link>
      </PixelPanel></main>
    );
  }

  return <FinalCase key={world + state.user.id} world={world}
    record={state.finalChallenges?.[world] || {}}
    save={updates => state.saveFinalChallenge(world, updates)} />;
}

function FinalCase({ world, record, save }) {
  const [answers, setAnswers] = useState([]);
  const [review, setReview] = useState(false);
  const [showProject, setShowProject] = useState(Boolean(record.answers && interviewScore(world, record.answers) >= passScore));
  const questions = interviews[world];
  const index = answers.length;
  const current = questions[index];
  const score = interviewScore(world, record.answers || []);

  function choose(answer) {
    const next = [...answers, answer];
    setAnswers(next);
    if (next.length === questions.length) {
      save({ answers: next });
      setReview(true);
    }
  }

  return (
    <main className="world-final">
      <header><Link to="/worlds">‹ Worlds</Link><span>{WORLD_CERTIFICATES[world].name}</span></header>
      <PixelPanel className="world-final__panel">
        {showProject ? <Project world={world} record={record} save={save} /> : <>
          <h1>Final interview</h1>
          {review ? <>
            <p role="status">{score}/{questions.length} correct. {score >= passScore ? 'Interview passed.' : 'Score at least 7 to unlock the project.'}</p>
            {score >= passScore
              ? <GameButton variant="gold" onClick={() => setShowProject(true)}>Open project brief</GameButton>
              : <GameButton onClick={() => { setAnswers([]); setReview(false); }}>Retry interview</GameButton>}
          </> : <>
            <p className="world-final__note">Original practice inspired by public interview guides from Amazon and Microsoft. Pass with 7 out of 10.</p>
            <p>Question {index + 1} of {questions.length}</p>
            <h2>{current[0]}</h2>
            <div className="world-final__options">
              {interviewOptions(current, index).map((option, id) => <GameButton key={option} variant="secondary" onClick={() => choose(id)}>{option}</GameButton>)}
            </div>
          </>}
        </>}
      </PixelPanel>
    </main>
  );
}

function Project({ world, record, save }) {
  const project = projects[world];
  const [tab, setTab] = useState('brief');
  const [name, setName] = useState('codesaga-' + world + '-capstone');
  const [token, setToken] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const source = record.source ?? project.starter;
  const edited = Boolean(source.trim() && source.trim() !== project.starter.trim());

  async function publish(event) {
    event.preventDefault();
    if (!edited || loading || record.repository) return;
    setLoading(true);
    setError('');
    try {
      const repository = await publishCapstoneToGithub({
        token: token.trim(), name, title: project.title, filename: project.file, source,
        isPrivate, target, onCreated: setTarget
      });
      save({ repository });
      setToken('');
    } catch (problem) {
      setError(problem.message);
    } finally {
      setLoading(false);
    }
  }

  function downloadSource() {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = project.file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <h1>{project.title}</h1>
    <nav className="world-final__tabs" aria-label="Project steps">
      {[['brief', 'Brief'], ['build', 'Build'], ['publish', 'Publish']].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
      )}
    </nav>
    {tab === 'brief' && <>
      <ul>{project.tasks.map(task => <li key={task}>{task}</li>)}</ul>
      <p>{project.run}</p>
      <GameButton variant="gold" onClick={() => setTab('build')}>Open editor</GameButton>
    </>}
    {tab === 'build' && <>
      <label className="world-final__field">{project.file}
        <textarea value={source} maxLength={7500} spellCheck={false} rows={7}
          onChange={event => save({ source: event.target.value })} />
      </label>
      <div className="world-final__tabs">
        {document.documentElement.dataset.layout !== 'app' && <GameButton variant="secondary" onClick={downloadSource}>Download source</GameButton>}
        <GameButton variant="gold" onClick={() => setTab('publish')}>Open publishing</GameButton>
      </div>
    </>}
    {tab === 'publish' && (record.repository ? (
      <a href={record.repository} target="_blank" rel="noreferrer">Open published project on GitHub ↗</a>
    ) : (
      <form className="world-final__form" onSubmit={publish}>
        {!edited && <p>Write your application in Build before publishing.</p>}
        <label className="world-final__field">Repository name
          <input required pattern="[A-Za-z0-9_.\-]+" maxLength={100} disabled={Boolean(target) || loading}
            value={name} onChange={event => setName(event.target.value)} />
        </label>
        <label className="world-final__field">GitHub personal access token
          <input type="password" required autoComplete="off" disabled={loading} value={token} onChange={event => setToken(event.target.value)} />
        </label>
        <label><input type="checkbox" checked={isPrivate} disabled={Boolean(target) || loading} onChange={event => setIsPrivate(event.target.checked)} /> Private repository</label>
        {error && <p role="alert">{error} {target && <>Repository created. Retry to upload the source.</>}</p>}
        <GameButton type="submit" variant="gold" disabled={!edited || loading || !token.trim()}>
          {loading ? 'Publishing…' : target ? 'Retry source upload' : 'Publish to GitHub'}
        </GameButton>
      </form>
    ))}
  </>;
}
