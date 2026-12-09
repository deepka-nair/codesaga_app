import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { getCharacterById } from '../data/characterSprites';
import CharacterPortrait from './CharacterPortrait';
import PortraitPicker from './PortraitPicker';

const worlds = [
  ['SQL', 'sqlProgress', 14],
  ['Python', 'pythonProgress', 12],
  ['Java', 'javaProgress', 12],
  ['Frontend', 'frontendProgress', 12],
  ['C++', 'cppProgress', 12],
  ['Backend', 'backendProgress', 12]
];

export default function MobileProfile({ earnedCertCount }) {
  const navigate = useNavigate();
  const state = useStore();
  const portrait = getCharacterById(state.character);
  const [tab, setTab] = useState('Overview');

  return (
    <main className="mobile-profile">
      <header className="mobile-profile__header">
        <button type="button" onClick={() => navigate('/worlds')}>‹ Worlds</button>
        <h1>Profile</h1>
      </header>
      <nav className="mobile-profile__tabs" aria-label="Profile sections">
        {['Overview', 'Progress', 'Portraits'].map(label => (
          <button key={label} type="button" aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>
        ))}
      </nav>
      <section className="mobile-profile__panel" aria-label={tab}>
        {tab === 'Overview' && <>
          <div className="mobile-profile__identity">
            <button type="button" aria-label="Choose portrait" onClick={() => setTab('Portraits')}>
              <CharacterPortrait character={portrait} />
            </button>
            <div><h2>{state.user?.name || 'Guest Sleuth'}</h2><p>{portrait.name} · {portrait.title}</p></div>
          </div>
          <div className="mobile-profile__stats">
            {[[state.level, 'Level'], [state.xp, 'XP'], [state.coins, 'Coins'], [state.streak, 'Streak']].map(([value, label]) => (
              <div key={label}><strong>{value ?? 0}</strong><span>{label}</span></div>
            ))}
          </div>
          <button type="button" className="mobile-profile__certificate" onClick={() => navigate('/certificate')}>
            Certificates <span>{earnedCertCount} earned ›</span>
          </button>
          <label className="mobile-profile__goal">
            Daily goal
            <select value={state.dailyGoalMinutes} onChange={event => state.setDailyGoalMinutes(Number(event.target.value))}>
              {[10, 20, 30, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
            </select>
          </label>
        </>}
        {tab === 'Progress' && (
          <ul className="mobile-profile__progress">
            {worlds.map(([label, key, total]) => {
              const completed = key === 'sqlProgress' ? state.completedChapters : state[key]?.completedChapters;
              return <li key={key}><strong>{label}</strong><span>{completed?.length ?? 0} / {total} chapters</span></li>;
            })}
          </ul>
        )}
        {tab === 'Portraits' && (
          <PortraitPicker selected={state.character} onSelect={id => {
            state.updateCharacter(id);
            setTab('Overview');
          }} />
        )}
      </section>
    </main>
  );
}
