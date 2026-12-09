import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GameButton from '../components/GameButton';
import CompactProfile from '../components/CompactProfile';
import PortraitPicker from '../components/PortraitPicker';
import ErrorBoundary from '../components/ErrorBoundary';
import { getCharacterById } from '../data/characterSprites';
import audioManager from '../services/audioManager';
import useStore from '../store/useStore';
import { fetchRealGithubProfile, publishProjectToGithub } from '../services/githubService';
import { isDeveloper } from '../utils/userRole';
import { WORLD_CERTIFICATES, isWorldCompleted } from '../utils/worldCertificates';

const Profile = () => {
  const navigate = useNavigate();
  const storeState = useStore();
  const worldKeys = Object.keys(WORLD_CERTIFICATES);
  const {
    user, isGuest, character, xp, level, coins, streak, longestStreak,
    weeklyActivity, dailyGoalMinutes, todayActivityMinutes, setDailyGoalMinutes,
    completedChapters, completedMissions, pythonProgress, javaProgress, frontendProgress,
    cppProgress, backendProgress, earnedAchievements, certificateName, updateCertificateName,
    githubProfile, setGithubStatus, setGithubProfile, disconnectGithub
  } = storeState;

  const isDev = isDeveloper(user);

  const activeChar = getCharacterById(character || 'm1');

  const [activeTab, setActiveTab] = useState('overview');
  const [pickingPortrait, setPickingPortrait] = useState(false);

  const [githubInput, setGithubInput] = useState('');
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubLocalError, setGithubLocalError] = useState(null);
  const [publishStatus, setPublishStatus] = useState(null); // { type: 'success'|'error'|'info', message: string, url?: string }
  const [patInput, setPatInput] = useState('');
  const [showPublishModal, setShowPublishModal] = useState(false);

  const handleConnectGithub = async () => {
    if (!githubInput.trim()) return;
    audioManager.playClick();
    setGithubLoading(true);
    setGithubLocalError(null);
    setGithubStatus('CONNECTING');

    try {
      const profile = await fetchRealGithubProfile(githubInput);
      setGithubProfile(profile);
      setGithubInput('');
      audioManager.playSuccess();
    } catch (err) {
      setGithubLocalError(err.message);
      setGithubStatus('ERROR', err.message);
      audioManager.playError();
    } finally {
      setGithubLoading(false);
    }
  };

  const handlePublishProject = async () => {
    if (!patInput.trim()) {
      setPublishStatus({ type: 'error', message: 'GitHub Personal Access Token (PAT) with "repo" scope is required to publish.' });
      return;
    }

    const activeGhUser = githubProfile?.login || 'user';
    setGithubLoading(true);
    setPublishStatus({ type: 'info', message: `Creating repository ${activeGhUser}/codesaga & committing project files... ⏳` });
    audioManager.playClick();

    try {
      const res = await publishProjectToGithub(patInput.trim(), 'codesaga', false, {
        xp,
        level,
        completedMissions,
        completedChapters
      });

      audioManager.playSuccess();
      setPublishStatus({ 
        type: 'success', 
        message: `Project published successfully to GitHub! ✓ Repository: ${res.name}`,
        url: res.html_url
      });
      setShowPublishModal(false);
      setPatInput('');
    } catch (err) {
      audioManager.playError();
      setPublishStatus({ type: 'error', message: err.message });
    } finally {
      setGithubLoading(false);
    }
  };


  const handleRefreshGithub = async () => {
    if (!githubProfile?.login) return;
    audioManager.playClick();
    setGithubLoading(true);
    setGithubLocalError(null);

    try {
      const profile = await fetchRealGithubProfile(githubProfile.login);
      setGithubProfile(profile);
      audioManager.playSuccess();
    } catch (err) {
      setGithubLocalError(err.message);
    } finally {
      setGithubLoading(false);
    }
  };

  const handleDisconnectGithub = () => {
    audioManager.playBack();
    disconnectGithub();
    setGithubLocalError(null);
  };

  const handleChangeCharacter = () => {
    audioManager.playClick();
    setPickingPortrait(true);
  };

  const handleTabSwitch = (tab) => {
    audioManager.playTabSwitch();
    setActiveTab(tab);
  };

  const account = user || { name: 'Guest Sleuth' };
  const progressByWorld = {
    sql: completedChapters,
    python: pythonProgress?.completedChapters,
    java: javaProgress?.completedChapters,
    frontend: frontendProgress?.completedChapters,
    cpp: cppProgress?.completedChapters,
    backend: backendProgress?.completedChapters
  };
  const colors = { sql: '#a8d5ce', python: '#22c55e', java: '#f59e0b', frontend: '#0ea5e9', cpp: '#a855f7', backend: '#ef4444' };
  const labels = { sql: 'SQL', python: 'Python', java: 'Java', frontend: 'Frontend', cpp: 'C++', backend: 'Backend' };
  const worldsProgress = worldKeys.map(id => ({
    id, language: labels[id], color: colors[id],
    totalChapters: WORLD_CERTIFICATES[id].totalChapters,
    completed: progressByWorld[id]?.length ?? 0
  }));

  const achievementsList = [
    { id: 'c1_m1', title: 'FIRST CASE', icon: '🕵️', desc: 'Complete your first SQL detective mission.', unlockCondition: '1 Mission Completed' },
    { id: 'c1_chapter', title: 'CASE SOLVED', icon: '🔎', desc: 'Solve your first complete SQL chapter.', unlockCondition: '1 Chapter Completed' },
    { id: 'week_warrior', title: 'WEEK WARRIOR', icon: '🔥', desc: 'Maintain a 7-day learning streak.', unlockCondition: '7-Day Streak' },
    { id: 'tech_round', title: 'TECHNICAL ROUND', icon: '🎯', desc: 'Pass your first technical interview round.', unlockCondition: 'Technical Quiz Passed' },
    { id: 'python_exp', title: 'PYTHON EXPLORER', icon: '🐍', desc: 'Complete Python Valley adventure.', unlockCondition: 'Python World Completed' },
    { id: 'java_knight', title: 'JAVA CODE KNIGHT', icon: '☕', desc: 'Forge your skills in Java Kingdom.', unlockCondition: 'Java World Completed' },
    { id: 'web_builder', title: 'WEB BUILDER', icon: '🌐', desc: 'Rebuild Web Creator City.', unlockCondition: 'Frontend World Completed' },
    { id: 'server_engineer', title: 'SERVER ENGINEER', icon: '⚙️', desc: 'Defend Server Fortress.', unlockCondition: 'Backend World Completed' },
    { id: 'first_push', title: 'FIRST PUSH', icon: '🚀', desc: 'Publish your first verified project to GitHub.', unlockCondition: 'GitHub Connected' },
    { id: 'verified_builder', title: 'VERIFIED BUILDER', icon: '🏆', desc: 'Complete and verify your first project.', unlockCondition: '1 Verified Project' },
    { id: 'codesaga_certified', title: 'CODE SAGA CERTIFIED', icon: '🎓', desc: 'Earn your first official CodeSaga certificate.', unlockCondition: 'Certificate Issued' },
  ];

  return (
    <ErrorBoundary>
      {pickingPortrait && (
        <div className="profile-portrait-overlay" role="dialog" aria-modal="true" aria-label="Choose portrait">
          <div className="profile-portrait-overlay__card">
            <header><h2>Choose your portrait</h2><GameButton onClick={() => setPickingPortrait(false)} variant="secondary">Close</GameButton></header>
            <PortraitPicker selected={character} onSelect={id => {
              storeState.updateCharacter(id);
              setPickingPortrait(false);
            }} />
          </div>
        </div>
      )}
      <CompactProfile
        account={account}
        character={activeChar}
        stats={[['Level', level ?? 1], ['XP', xp ?? 0], ['Coins', coins ?? 0], ['Streak', streak ?? 0]]}
        worlds={worldsProgress}
        badges={achievementsList}
        earned={earnedAchievements || []}
        tab={activeTab}
        onTab={handleTabSwitch}
        onReturn={() => navigate('/worlds')}
        onChangePortrait={handleChangeCharacter}
        goals={{ longest: longestStreak ?? 0, today: todayActivityMinutes ?? 0, week: weeklyActivity || [], target: dailyGoalMinutes || 20, onChange: setDailyGoalMinutes }}
        certificates={{
          name: certificateName || '',
          placeholder: account.name,
          preview: isGuest,
          worlds: (isGuest ? ['sql'] : worldKeys.filter(id => isDev || isWorldCompleted(id, storeState)))
            .map(id => ({ id, label: labels[id] })),
          onName: updateCertificateName,
          onOpen: id => navigate(`/certificate?world=${id}`)
        }}
        career={{
          profile: githubProfile, input: githubInput, loading: githubLoading, error: githubLocalError,
          publishing: showPublishModal, token: patInput, status: publishStatus,
          onInput: setGithubInput, onConnect: handleConnectGithub, onDisconnect: handleDisconnectGithub,
          onRefresh: handleRefreshGithub, onPublish: handlePublishProject,
          onPublishing: setShowPublishModal, onToken: setPatInput
        }}
      />
    </ErrorBoundary>
  );
};

export default Profile;
