import React from 'react';
import { useNavigate } from 'react-router-dom';
import GameHUD from '../components/GameHUD';
import { ArrowRight, Code2, Coffee, Database, Globe, LogOut, Server, Terminal } from 'lucide-react';
import GameButton from '../components/GameButton';
import InactivityReminder from '../components/InactivityReminder';
import audioManager from '../services/audioManager';
import useStore from '../store/useStore';

const Dashboard = () => {
  const navigate = useNavigate();
  const { logout, completedChapters, pythonProgress, javaProgress, frontendProgress, cppProgress, backendProgress, sqlProgress: storeSqlProgress } = useStore();

  const handleLogout = () => {
    audioManager.playBack();
    logout();
    navigate('/login');
  };

  const worlds = [
    ['sql-detective', 'Database Detective City', 'SQL', 'Follow the evidence, query the city database, and solve cases.', 14, '#66e4d0', Database, storeSqlProgress, completedChapters],
    ['python-valley', 'Python Valley', 'Python', 'Learn Python fundamentals and build a robot management system.', 12, '#9dde85', Terminal, pythonProgress],
    ['java-kingdom', 'Java Kingdom', 'Java', 'Explore object-oriented programming and build a grade manager.', 12, '#ffcc77', Coffee, javaProgress],
    ['web-creator', 'Web Creator City', 'Frontend', 'Build with HTML, CSS, and JavaScript, from first page to dashboard.', 12, '#8dcfff', Globe, frontendProgress],
    ['cpp-arena', 'C++ Cyber Arena', 'C++', 'Work with pointers, classes, and the STL to build a player manager.', 12, '#c1aaff', Code2, cppProgress],
    ['server-fortress', 'Server Fortress', 'Backend', 'Build APIs with Node.js, Express, databases, and authentication.', 12, '#ffaaa7', Server, backendProgress]
  ];

  return (
    <main className="world-dashboard">
      <header className="world-dashboard__header">
        <div className="world-dashboard__brand">
          <img src="/assets/codesaga-logo-icon.png" alt="" width="42" height="42" />
          <span>CodeSaga</span>
        </div>
        <GameHUD />
        <button className="world-dashboard__logout" onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" /> Logout
        </button>
      </header>

      <InactivityReminder />

      <section aria-labelledby="worlds-title">
        <div className="world-dashboard__hero">
          <h1 id="worlds-title">Choose your world</h1>
          <p>Learn to code by taking on missions in six programming worlds.</p>
        </div>
        <div className="world-dashboard__grid">
          {worlds.map(([route, name, language, description, total, color, Icon, progress, chapters]) => {
            const completed = chapters ?? progress?.completedChapters;
            const count = Math.min(completed?.length ?? 0, total);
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
                    aria-label={(started ? 'Continue ' : 'Start ') + language}
                    onClick={() => {
                      audioManager.playWorldSelected();
                      navigate('/' + route + '/chapter/' + (progress?.currentChapter || 1));
                    }}
                  >
                    {started ? 'Continue' : 'Start learning'} <ArrowRight size={17} aria-hidden="true" />
                  </GameButton>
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
