import { useState } from 'react';
import { ArrowLeft, Award, Flame, LayoutGrid, Pencil, UserRound } from 'lucide-react';
import CharacterPortrait from './CharacterPortrait';

const sections = [
  ['overview', 'Progress', LayoutGrid],
  ['streak', 'Goals', Flame],
  ['achievements', 'Badges', Award],
  ['career', 'Career', UserRound]
];

export default function CompactProfile({
  account, character, stats, worlds, badges, earned, tab, onTab,
  onReturn, onChangePortrait, goals, certificates, career
}) {
  return (
    <main className="compact-profile">
      <header className="compact-profile__header">
        <button type="button" onClick={onReturn}><ArrowLeft size={16} aria-hidden="true" /> Worlds</button>
        <h1>Character sheet</h1>
      </header>

      <section className="compact-profile__identity" aria-label="Player">
        <button className="compact-profile__avatar" type="button" onClick={onChangePortrait} aria-label="Change character">
          <CharacterPortrait character={character} />
          <Pencil size={12} aria-hidden="true" />
        </button>
        <div className="compact-profile__name">
          <h2>{account.name || 'Sleuth'}</h2>
          <p>{character.name} · {character.title}</p>
        </div>
      </section>

      <dl className="compact-profile__stats">
        {stats.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>

      <nav className="compact-profile__tabs" aria-label="Character sheet sections">
        {sections.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>
            <Icon size={14} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>

      <section className="compact-profile__content" aria-label={sections.find(([id]) => id === tab)?.[1]}>
        {tab === 'overview' && (
          <ul className="compact-profile__worlds">
            {worlds.map(world => (
              <li key={world.id}>
                <div><strong>{world.language}</strong><span>{world.completed}/{world.totalChapters}</span></div>
                <progress aria-label={world.language + ' chapter progress'} value={world.completed} max={world.totalChapters}
                  style={{ accentColor: world.color }} />
              </li>
            ))}
          </ul>
        )}
        {tab === 'streak' && (
          <div className="compact-profile__details">
            <div className="compact-profile__row"><strong>Longest streak</strong><span>{goals.longest} days</span></div>
            <div className="compact-profile__row"><strong>Today</strong><span>{goals.today} min</span></div>
            <div className="compact-profile__week" aria-label="Weekly activity">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                <span key={index} data-active={Boolean(goals.week[index])} title={goals.week[index] ? 'Active' : 'Inactive'}>{day}</span>
              ))}
            </div>
            <label className="compact-profile__row">
              <strong>Daily goal</strong>
              <select value={goals.target} onChange={event => goals.onChange(Number(event.target.value))}>
                {[10, 20, 30, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
              </select>
            </label>
          </div>
        )}
        {tab === 'achievements' && <Badges badges={badges} earned={earned} />}
        {tab === 'career' && <Career certificates={certificates} github={career} />}
      </section>
    </main>
  );
}

function Badges({ badges, earned }) {
  const [selected, setSelected] = useState(null);
  return (
    <div className="compact-profile__details">
      <ul className="compact-profile__badges">
        {badges.map(badge => (
          <li key={badge.id}>
            <button type="button" aria-pressed={selected?.id === badge.id}
              data-earned={earned.includes(badge.id)} onClick={() => setSelected(badge)}>
              <span aria-hidden="true">{badge.icon}</span>{badge.title}
            </button>
          </li>
        ))}
      </ul>
      {selected && <p className="compact-profile__hint">{selected.desc}</p>}
    </div>
  );
}

function Career({ certificates, github }) {
  const [view, setView] = useState('certificates');
  const [world, setWorld] = useState(certificates.worlds[0]?.id || '');
  const [repoId, setRepoId] = useState('');
  const repos = github.profile?.repos || [];
  const selectedRepo = repos.find(repo => String(repo.id) === repoId);
  return (
    <div className="compact-profile__details">
      <label className="compact-profile__row">
        <strong>Credentials</strong>
        <select value={view} onChange={event => setView(event.target.value)}>
          <option value="certificates">Certificates</option>
          <option value="github">GitHub</option>
        </select>
      </label>
      {view === 'certificates' ? <>
        <label className="compact-profile__field">
          Certificate name
          <input value={certificates.name} placeholder={certificates.placeholder}
            onChange={event => certificates.onName(event.target.value)} />
        </label>
        {certificates.worlds.length > 0 ? (
          <div className="compact-profile__row compact-profile__form-row">
            <select aria-label="Certificate world" value={world} onChange={event => setWorld(event.target.value)}>
              {certificates.worlds.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
            <button type="button" onClick={() => certificates.onOpen(world)}>{certificates.preview ? 'Preview' : 'View'}</button>
          </div>
        ) : <p className="compact-profile__hint">Complete a world to earn its certificate.</p>}
      </> : github.profile ? <>
        <div className="compact-profile__row"><a href={github.profile.html_url} target="_blank" rel="noreferrer">@{github.profile.login}</a>
          <button type="button" onClick={github.onDisconnect}>Disconnect</button>
        </div>
        {github.publishing ? (
          <form className="compact-profile__details" onSubmit={event => { event.preventDefault(); github.onPublish(); }}>
            <label className="compact-profile__field">Personal access token
              <input type="password" autoComplete="off" value={github.token} onChange={event => github.onToken(event.target.value)} />
            </label>
            <div className="compact-profile__row">
              <button type="button" onClick={() => github.onPublishing(false)}>Cancel</button>
              <button disabled={!github.token.trim() || github.loading}>Publish project</button>
            </div>
          </form>
        ) : (
          <div className="compact-profile__row">
            <button type="button" onClick={github.onRefresh} disabled={github.loading}>Refresh</button>
            <button type="button" onClick={() => github.onPublishing(true)}>Publish project</button>
          </div>
        )}
        {!github.publishing && repos.length > 0 && (
          <div className="compact-profile__row compact-profile__form-row">
            <select aria-label="GitHub repository" value={repoId} onChange={event => setRepoId(event.target.value)}>
              <option value="">Public repositories</option>
              {repos.map(repo => <option key={repo.id} value={repo.id}>{repo.name}</option>)}
            </select>
            {selectedRepo && <a href={selectedRepo.html_url} target="_blank" rel="noreferrer">Open repo</a>}
          </div>
        )}
      </> : (
        <form className="compact-profile__row compact-profile__form-row" onSubmit={event => { event.preventDefault(); github.onConnect(); }}>
          <input aria-label="GitHub username" placeholder="GitHub username" value={github.input} onChange={event => github.onInput(event.target.value)} />
          <button disabled={github.loading || !github.input.trim()}>Connect</button>
        </form>
      )}
      {view === 'github' && (github.error || github.status) && (
        <p className="compact-profile__hint" role="status">
          {github.error || github.status.message}
          {!github.error && github.status?.url && <> <a href={github.status.url} target="_blank" rel="noreferrer">Open repository</a></>}
        </p>
      )}
    </div>
  );
}
