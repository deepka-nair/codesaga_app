import React from 'react';
import { useNavigate } from 'react-router-dom';
import GameHUD from '../components/GameHUD';
import { ArrowRight, Code2, Coffee, Database, Globe, LogOut, Server, Terminal } from 'lucide-react';
import GameButton from '../components/GameButton';
import InactivityReminder from '../components/InactivityReminder';
import audioManager from '../services/audioManager';
import useStore from '../store/useStore';
import { finalUnlocked, finishedChapters } from '../utils/finalChallenge';
import { getOfflineDownloads, saveOfflineWorld, removeOfflineWorld } from '../services/offlineStorage';
import { SQL_CURRICULUM } from '../data/sqlCurriculum';
import { PYTHON_CURRICULUM } from '../data/pythonCurriculum';
import { JAVA_CURRICULUM } from '../data/javaCurriculum';
import { FRONTEND_CURRICULUM } from '../data/frontendCurriculum';
import { CPP_CURRICULUM } from '../data/cppCurriculum';
import { BACKEND_CURRICULUM } from '../data/backendCurriculum';
import { assignChapterMission } from '../services/worldPractice';

const Dashboard = () => {
  const navigate = useNavigate();
  const state = useStore();
  const { logout } = state;
  const [downloads, setDownloads] = React.useState(() => getOfflineDownloads());

  const handleLogout = () => {
    audioManager.playBack();
    logout();
    navigate('/login');
  };

  const worlds = [
    ['sql', 'sql-detective', 'Database Detective City', 'SQL', 'Follow the evidence, query the city database, and solve cases.', 14, '#66e4d0', Database, SQL_CURRICULUM],
    ['python', 'python-valley', 'Python Valley', 'Python', 'Learn Python fundamentals and build a robot management system.', 12, '#9dde85', Terminal, PYTHON_CURRICULUM],
    ['java', 'java-kingdom', 'Java Kingdom', 'Java', 'Explore object-oriented programming and build a grade manager.', 12, '#ffcc77', Coffee, JAVA_CURRICULUM],
    ['frontend', 'web-creator', 'Web Creator City', 'Frontend', 'Build with HTML, CSS, and JavaScript, from first page to dashboard.', 12, '#8dcfff', Globe, FRONTEND_CURRICULUM],
    ['cpp', 'cpp-arena', 'C++ Cyber Arena', 'C++', 'Work with pointers, classes, and the STL to build a player manager.', 12, '#c1aaff', Code2, CPP_CURRICULUM],
    ['backend', 'server-fortress', 'Server Fortress', 'Backend', 'Build APIs with Node.js, Express, databases, and authentication.', 12, '#ffaaa7', Server, BACKEND_CURRICULUM]
  ];

  function personalizedOfflineCurriculum(world, curriculum) {
    const difficulty = state.worldDifficulties?.[world] || 'Beginner';
    const account = state.user?.id || state.user?.email || 'offline-learner';
    const savedQuestions = state.worldPlans?.[world]?.questions || {};
    return curriculum.map(chapter => ({
      ...chapter,
      missions: chapter.missions.map(mission => {
        const saved = savedQuestions[mission.id];
        if (saved) return { ...mission, ...saved, conceptExplanation: undefined };
        return assignChapterMission(world, difficulty, account, mission, chapter.id);
      })
    }));
  }

  return (
    <main className="world-dashboard">
      <header className="world-dashboard__header">
        <div className="world-dashboard__brand">
          <img src="/assets/codesaga-logo-icon.png" alt="" width="42" height="42" />
          <span>CodeSaga</span>
        </div>
        <GameHUD />
        <div className="world-dashboard__actions">
          <a className="world-dashboard__offline" href="/offline">📥 Offline library</a>
          <button className="world-dashboard__logout" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" /> Logout
          </button>
        </div>
      </header>

      <InactivityReminder />

      <section aria-labelledby="worlds-title">
        <div className="world-dashboard__hero">
          <h1 id="worlds-title">Choose your world</h1>
          <p>Learn to code by taking on missions in six programming worlds.</p>
        </div>
        <div className="world-dashboard__grid">
          {worlds.map(([world, route, name, language, description, total, color, Icon, curriculum]) => {
            const progress = state[world + 'Progress'];
            const count = finishedChapters(state, world).length;
            const canOpenFinal = finalUnlocked(state, world);
            const started = count > 0 || progress?.currentMissionIndex > 0;
            return (
              <article key={route} className="world-card" style={{ '--world-accent': color }}>
                <div className="world-card__heading">
                  <span className="world-card__icon" aria-hidden="true"><Icon size={23} /></span>
                  <div>
                    <p className="world-card__language">{language}</p>
                    <h2>{name}</h2>
                  </div>
                </div>
                <p className="world-card__description">{description}</p>
                <div className="world-card__footer">
                  <div className="world-card__progress">
                    <span>{count} of {total} chapters complete</span>
                    <progress aria-label={name + ' chapter progress'} value={count} max={total} />
                  </div>
                  <GameButton
                    className="world-card__action"
                    aria-label={(canOpenFinal ? 'Final case ' : started ? 'Continue ' : 'Start ') + language}
                    onClick={() => {
                      audioManager.playWorldSelected();
                      navigate(canOpenFinal ? '/final/' + world : '/' + route + '/chapter/' + (progress?.currentChapter || 1));
                    }}
                  >
                    {canOpenFinal ? 'Final case' : started ? 'Continue' : 'Start learning'} <ArrowRight size={17} aria-hidden="true" />
                  </GameButton>
                  <button type="button" className="world-card__offline"
                    onClick={() => {
                      const next = downloads[world]
                        ? removeOfflineWorld(world)
                        : saveOfflineWorld(world, name, personalizedOfflineCurriculum(world, curriculum));
                      setDownloads(next);
                    }}>
                    {downloads[world] ? '✓ Downloaded' : '⬇ Download world'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};

export default Dashboard;
