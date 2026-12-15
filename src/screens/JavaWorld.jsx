import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CharacterTalk from '../components/CharacterTalk';
import GameHUD from '../components/GameHUD';
import PixelPanel from '../components/PixelPanel';
import ChapterCaseFile from '../components/ChapterCaseFile';
import useChapterMission from '../utils/useChapterMission';
import ChapterNavigation from '../components/ChapterNavigation';
import GameButton from '../components/GameButton';
import JavaEditor from '../components/JavaEditor';
import ChapterCompletionModal from '../components/ChapterCompletionModal';
import { finishedChapters } from '../utils/finalChallenge';
import ErrorBoundary from '../components/ErrorBoundary';
import Celebration from '../components/Celebration';
import { JAVA_CURRICULUM, getJavaChapterById } from '../data/javaCurriculum';

import javaEngine from '../services/javaEngine';
import audioManager from '../services/audioManager';
import useStore from '../store/useStore';
import { isDeveloper } from '../utils/userRole';
import { isGuestUser, GUEST_PREVIEW_LIMITS } from '../utils/guestPreview';

const JavaWorld = () => {
  const navigate = useNavigate();
  const { chapterId: routeChapterId } = useParams();
  
  const { 
    completedMissions, 
    completeMission, 
    completeChapter,
    javaProgress,
    updateJavaProgress 
  } = useStore();

  const [activeChapterId, setActiveChapterId] = useState(Number(routeChapterId) || 1);
  const activeChapter = getJavaChapterById(activeChapterId);

  const getResumedMissionIndex = (chapter) => {
    const firstUncompletedIdx = chapter.missions.findIndex(m => !completedMissions.includes(m.id));
    return firstUncompletedIdx === -1 ? chapter.missions.length - 1 : firstUncompletedIdx;
  };

  const [activeMissionIndex, setActiveMissionIndex] = useState(() => getResumedMissionIndex(activeChapter));
  
  // Interactive Mission State
  const [selectedOption, setSelectedOption] = useState(null);
  const [mcFeedback, setMcFeedback] = useState(null);
  const [isMissionSolved, setIsMissionSolved] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const currentMission = useChapterMission('java', activeChapter, activeMissionIndex);

  useEffect(() => {
    if (routeChapterId) {
      const targetCh = Number(routeChapterId);
      setActiveChapterId(targetCh);
      const ch = getJavaChapterById(targetCh);
      setActiveMissionIndex(getResumedMissionIndex(ch));
    }
  }, [routeChapterId]);

  // Reset mission state on mission switch
  useEffect(() => {
    setSelectedOption(null);
    setMcFeedback(null);
    setIsMissionSolved(completedMissions.includes(currentMission.id));
    updateJavaProgress(activeChapterId, activeMissionIndex);
  }, [activeMissionIndex, activeChapterId, currentMission.id, currentMission.example, completedMissions]);

  const handleSelectChapter = (chId) => {
    if ((isGuest && chId > 1) || (!isDev && chId > 1 && !javaCompletedChapters.includes(chId - 1))) {
      audioManager.playDisabled();
      if (isGuest && chId > 1) {
        setShowGuestUnlockModal(true);
      }
      return;
    }
    audioManager.playTabSwitch();
    setActiveChapterId(chId);
    const targetCh = getJavaChapterById(chId);
    setActiveMissionIndex(getResumedMissionIndex(targetCh));
  };


  const handleJavaResult = (userResult, code) => {
    if (!userResult.success) {
      setIsMissionSolved(false);
      return;
    }

    let isCorrect = false;

    if (currentMission.expectedOutput) {
      isCorrect = javaEngine.compareOutputs(userResult.output, currentMission.expectedOutput);
    } else {
      isCorrect = userResult.success && userResult.output.length > 0;
    }

    if (isCorrect) {
      audioManager.playSuccess();
      setIsMissionSolved(true);
      setShowCelebration(true);
      completeMission(currentMission.id, currentMission.xp || 50, currentMission.coins || 20);

      const isLastMission = activeMissionIndex === activeChapter.missions.length - 1;
      if (isLastMission) {
        if (isGuest) {
          setShowGuestUnlockModal(true);
        } else {
          completeChapter(activeChapterId, 3, 'java');
          setShowCompletionModal(true);
        }
      }
    } else {
      audioManager.playWrongSql();
      setIsMissionSolved(false);
    }
  };

  const handleSelectOption = (optIdx) => {
    audioManager.playClick();
    setSelectedOption(optIdx);
    setMcFeedback(null);
  };

  const handleOptionSubmit = () => {
    if (selectedOption === null) return;

    const correctIdx = currentMission.answerIndex !== undefined ? currentMission.answerIndex : 0;
    
    if (selectedOption === correctIdx) {
      audioManager.playSuccess();
      setMcFeedback('correct');
      setIsMissionSolved(true);
      setShowCelebration(true);
      completeMission(currentMission.id, currentMission.xp || 50, currentMission.coins || 20);

      const isLastMission = activeMissionIndex === activeChapter.missions.length - 1;
      if (isLastMission) {
        if (isGuest) {
          setShowGuestUnlockModal(true);
        } else {
          completeChapter(activeChapterId, 3, 'java');
          setShowCompletionModal(true);
        }
      }
    } else {
      audioManager.playError();
      setMcFeedback('wrong');
      setIsMissionSolved(false);
    }
  };


  const handleNextMission = () => {
    audioManager.playContinue();
    if (isGuest && activeMissionIndex >= GUEST_PREVIEW_LIMITS.maxMissionsPerChapter - 1) {
      setShowGuestUnlockModal(true);
      return;
    }

    if (activeMissionIndex < activeChapter.missions.length - 1) {
      const nextIdx = activeMissionIndex + 1;
      setActiveMissionIndex(nextIdx);
      updateJavaProgress(activeChapterId, nextIdx);
    } else {
      if (isGuest) {
        setShowGuestUnlockModal(true);
        return;
      }
      completeChapter(activeChapterId, 3, 'java');
      setShowCompletionModal(true);
    }
  };

  const handlePrevMission = () => {
    audioManager.playBack();
    if (activeMissionIndex > 0) {
      const prevIdx = activeMissionIndex - 1;
      setActiveMissionIndex(prevIdx);
      updateJavaProgress(activeChapterId, prevIdx);
    }
  };

  const handleModalContinue = () => {
    setShowCompletionModal(false);
    if (isGuest) {
      setShowGuestUnlockModal(true);
      return;
    }
    const nextChapterId = activeChapterId + 1;
    if (nextChapterId <= 12) {
      setActiveChapterId(nextChapterId);
      setActiveMissionIndex(0);
      updateJavaProgress(nextChapterId, 0);
    } else {
      navigate('/worlds');
    }
  };

  const javaCompletedChapters = finishedChapters(useStore.getState(), 'java');

  const userEmail = String(useStore.getState().user?.email || '').trim().toLowerCase();
  const isSpecial = userEmail === 'deepkanair8@gmail.com';
  const isDev = isDeveloper(useStore.getState().user);
  const effectiveDev = !isSpecial && isDev;
  const isGuest = isGuestUser(useStore.getState());
  const [showGuestUnlockModal, setShowGuestUnlockModal] = useState(false);

  const isGuestChapterLocked = isGuest && activeChapterId > 1;
  const isCurrentChapterLocked = !effectiveDev && (isGuestChapterLocked || (activeChapterId > 1 && !javaCompletedChapters.includes(activeChapterId - 1)));
  const isCurrentMissionLocked = !effectiveDev && (isGuest ? activeMissionIndex >= GUEST_PREVIEW_LIMITS.maxMissionsPerChapter : (activeMissionIndex > 0 && !completedMissions.includes(activeChapter.missions[activeMissionIndex - 1]?.id)));

  if (isGuestChapterLocked) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0E2526', padding: '4rem 1.5rem', textAlign: 'center', color: '#F6F4EB' }}>
        <PixelPanel style={{ maxWidth: '600px', margin: '0 auto', borderTop: '4px solid #f59e0b', backgroundColor: '#173536' }}>
          <span style={{ fontSize: '3.5rem', display: 'block', marginBottom: '1rem' }}>🔒</span>
          <h2 style={{ color: '#f59e0b', fontFamily: 'var(--font-pixel)', fontSize: '1.4rem', marginBottom: '0.75rem' }}>
            GUEST PREVIEW LIMIT
          </h2>
          <p style={{ color: '#A8B8B4', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            Chapters 2+ are locked for Guest sessions. Create a free detective account or log in to unlock all 12 Java chapters, earn certificates, and save your progress to the cloud!
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <GameButton onClick={() => navigate('/login')} variant="gold">
              CREATE ACCOUNT / LOGIN 🔑
            </GameButton>
            <GameButton onClick={() => { setActiveChapterId(1); setActiveMissionIndex(0); }} variant="secondary">
              RETURN TO CHAPTER 1 📜
            </GameButton>
          </div>
        </PixelPanel>
      </div>
    );
  }

  if (isCurrentChapterLocked || isCurrentMissionLocked) {
    const isChapLock = isCurrentChapterLocked;

    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0E2526', padding: '4rem 1.5rem', textAlign: 'center', color: '#F6F4EB' }}>
        <PixelPanel style={{ maxWidth: '600px', margin: '0 auto', borderTop: '4px solid #ef4444', backgroundColor: '#173536' }}>
          <span style={{ fontSize: '3.5rem', display: 'block', marginBottom: '1rem' }}>🔒</span>
          <h2 style={{ color: '#ef4444', fontFamily: 'var(--font-pixel)', fontSize: '1.5rem', marginBottom: '0.75rem' }}>
            {isChapLock ? `JAVA CHAPTER ${activeChapterId} IS LOCKED` : `JAVA MISSION ${activeMissionIndex + 1} IS LOCKED`}
          </h2>
          <p style={{ color: '#A8B8B4', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            {isChapLock 
              ? `Complete all required missions in Chapter ${activeChapterId - 1} first to unlock Chapter ${activeChapterId}.`
              : `Complete Mission ${activeMissionIndex} (${activeChapter.missions[activeMissionIndex - 1]?.title || 'Previous Mission'}) first to unlock Mission ${activeMissionIndex + 1}.`
            }
          </p>
          <GameButton 
            onClick={() => {
              if (isChapLock) {
                const lastUnlocked = Math.max(1, ...(javaCompletedChapters.map(c => c + 1)), 1);
                setActiveChapterId(lastUnlocked);
                const ch = getJavaChapterById(lastUnlocked);
                setActiveMissionIndex(getResumedMissionIndex(ch));
              } else {
                setActiveMissionIndex(getResumedMissionIndex(activeChapter));
              }
            }}
            variant="gold"
          >
            {isChapLock ? 'RETURN TO UNLOCKED CHAPTER ☕' : 'RETURN TO UNLOCKED MISSION 🎯'}
          </GameButton>
        </PixelPanel>
      </div>
    );
  }


  return (
    <ErrorBoundary>
      <div 
        style={{ 
          minHeight: '100vh',
          backgroundColor: '#0E2526',
          backgroundImage: 'linear-gradient(to bottom, rgba(14,37,38,0.9), rgba(10,14,23,0.95)), url("/assets/worlds/sql_hq.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: '1.5rem 1rem',
          color: '#F6F4EB'
        }}
      >
        <div className="mission-layout">
          {/* Header Bar */}
          <header className="mission-layout__header">
            <div 
              onClick={() => navigate('/worlds')} 
              data-cursor="interaction"
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
            >
              <span style={{ fontSize: '1.4rem' }}>☕</span>
              <div>
                <h2 style={{ color: '#f59e0b', margin: 0, fontSize: '1.4rem', fontFamily: 'var(--font-pixel)', textShadow: '2px 2px 0 #000' }}>
                  JAVA KINGDOM RPG
                </h2>
                <span style={{ fontSize: '0.7rem', color: '#A8D5CE', fontFamily: 'var(--font-pixel)' }}>
                  Chapter {activeChapterId} of 12 • {activeChapter.title}
                </span>
              </div>
            </div>

            <GameHUD />
          </header>

          {/* Chapter Selection Bar */}
          <ChapterNavigation currentChapter={activeChapterId} onSelect={handleSelectChapter}>
            {JAVA_CURRICULUM.map((ch) => {
              const isActive = activeChapterId === ch.id;

              return (
                <button
                  key={ch.id}
                  data-chapter-id={ch.id}
                  data-chapter-title={ch.title}
                  onClick={() => handleSelectChapter(ch.id)}
                  data-cursor="interaction"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.6rem 0.9rem',
                    borderRadius: '8px',
                    backgroundColor: isActive ? '#f59e0b' : '#173536',
                    color: isActive ? '#0E2526' : '#F6F4EB',
                    border: '2px solid',
                    borderColor: isActive ? '#d97706' : '#234a4b',
                    fontFamily: 'var(--font-pixel)',
                    fontSize: '0.65rem',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{ch.icon}</span>
                  <span>CH {ch.id}</span>
                </button>
              );
            })}
          </ChapterNavigation>

          {/* Main Gameplay Layout */}
          <div className="mission-layout__content">
            <PixelPanel style={{ backgroundColor: '#173536', borderColor: '#234a4b', borderTop: `4px solid ${activeChapter.color}` }}>
              <ChapterCaseFile world="java" missionTitle={currentMission.title} missionId={currentMission.id} missionHint={currentMission.hints?.[0]}>
                <section className="chapter-case-file__briefing">
              {/* Mission Card Header */}
              <div className="chapter-case-file__heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-pixel)', color: '#E6A93D' }}>
                    MISSION #{activeChapterId}0{activeMissionIndex + 1} • {currentMission.type.toUpperCase().replace('_', ' ')}
                  </span>
                  <h3 style={{ color: '#F6F4EB', margin: '0.25rem 0 0 0', fontSize: '1.3rem' }}>
                    {currentMission.title}
                  </h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-pixel)', color: '#A8B8B4' }}>
                    Mission {activeMissionIndex + 1} / {activeChapter.missions.length}
                  </span>
                  {isMissionSolved && (
                    <span style={{ color: '#f59e0b', fontFamily: 'var(--font-pixel)', fontSize: '0.75rem' }}>
                      ✓ SOLVED
                    </span>
                  )}
                </div>
              </div>

              {/* Animated Character Dialogue */}
              <div style={{ marginBottom: '1.25rem' }}>
                <CharacterTalk
                  characterId={activeChapterId % 2 === 1 ? 'm1' : 'f2'}
                  dialogText={currentMission.story}
                />
              </div>

              {/* Educational Concept Card (Loaded Immediately) */}
              {currentMission.conceptExplanation && (
                <div className="chapter-case-file__concept" style={{ backgroundColor: '#0E2526', border: '1px solid #2a5a5c', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                  <h4 style={{ color: '#f59e0b', fontSize: '0.8rem', marginBottom: '0.5rem', fontFamily: 'var(--font-pixel)' }}>
                    📖 JAVA BRIEFING & EXPLANATION
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '0.75rem', fontSize: '0.8rem' }}>
                    <div><strong style={{ color: '#E6A93D' }}>WHAT:</strong> {currentMission.conceptExplanation.what}</div>
                    <div><strong style={{ color: '#E6A93D' }}>WHY:</strong> {currentMission.conceptExplanation.why}</div>
                    <div><strong style={{ color: '#E6A93D' }}>WHEN:</strong> {currentMission.conceptExplanation.when}</div>
                    <div><strong style={{ color: '#E6A93D' }}>HOW:</strong> <code style={{ color: '#38bdf8' }}>{currentMission.conceptExplanation.how}</code></div>
                  </div>
                </div>
              )}
                </section>
                <section className="chapter-case-file__solve">
                <h4 className="chapter-case-file__solve-title">Solve the case</h4>
                {currentMission.example && <pre className="mission-example"><code>{currentMission.example}</code></pre>}
                  {/* Interactive Mission Solver */}
              {['multiple_choice', 'code_matching', 'predict_output'].includes(currentMission.type) ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                    {currentMission.options && currentMission.options.map((opt, idx) => {
                      const isOptSelected = selectedOption === idx;
                      const optionLabel = typeof opt === 'string' ? opt : `${opt.text} — (${opt.label})`;

                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectOption(idx)}
                          data-cursor="interaction"
                          style={{
                            padding: '1rem',
                            textAlign: 'left',
                            backgroundColor: isOptSelected ? (mcFeedback === 'correct' ? 'rgba(34, 197, 94, 0.2)' : mcFeedback === 'wrong' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(6, 182, 212, 0.25)') : '#0E2526',
                            color: '#F6F4EB',
                            border: '2px solid',
                            borderColor: isOptSelected ? (mcFeedback === 'correct' ? '#22c55e' : mcFeedback === 'wrong' ? '#ef4444' : '#06b6d4') : '#2a5a5c',
                            borderRadius: '8px',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <strong>{String.fromCharCode(65 + idx)}.</strong> {optionLabel}
                        </button>
                      );
                    })}
                  </div>

                  <GameButton 
                    onClick={handleOptionSubmit}
                      data-show-chapter-feedback
                    disabled={selectedOption === null || isMissionSolved} 
                    variant="gold"
                    style={{ width: '100%', padding: '0.9rem', fontSize: '0.9rem' }}
                  >
                    SUBMIT ANSWER 🚀
                  </GameButton>


                  {mcFeedback && (
                    <div data-chapter-feedback
                      style={{
                        padding: '0.85rem',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        fontFamily: 'var(--font-pixel)',
                        backgroundColor: mcFeedback === 'correct' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        border: `2px solid ${mcFeedback === 'correct' ? '#22c55e' : '#ef4444'}`,
                        color: mcFeedback === 'correct' ? '#22c55e' : '#ef4444'
                      }}
                    >
                      {mcFeedback === 'correct' ? '✓ CORRECT ANSWER! Mission Completed!' : '❌ INCORRECT. Review the clue and try again.'}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <JavaEditor
                    key={currentMission.id}
                    initialCode={currentMission.template || currentMission.buggyCode || ''}
                    onExecuteResult={handleJavaResult}
                    hintList={currentMission.hints || []}
                  />

                  {isMissionSolved && (
                    <div 
                      style={{
                        marginTop: '1rem',
                        padding: '0.85rem',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        fontFamily: 'var(--font-pixel)',
                        backgroundColor: 'rgba(34, 197, 94, 0.2)',
                        border: '2px solid #22c55e',
                        color: '#22c55e'
                      }}
                    >
                      ✓ CORRECT ANSWER! Mission Completed!
                    </div>
                  )}
                </div>
              )}
                </section>
              </ChapterCaseFile>

              {/* Navigation Controls */}
              <div className="mission-layout__actions" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '2px solid #234a4b' }}>
                <GameButton 
                  onClick={handlePrevMission} 
                  disabled={activeMissionIndex === 0} 
                  variant="secondary"
                >
                  ← PREVIOUS
                </GameButton>

                <GameButton 
                  onClick={handleNextMission} 
                  disabled={!isMissionSolved} 
                  variant={isMissionSolved ? 'gold' : 'secondary'}
                >
                  {activeMissionIndex === activeChapter.missions.length - 1 ? 'COMPLETE CHAPTER 🏆' : 'NEXT MISSION →'}
                </GameButton>
              </div>
            </PixelPanel>
          </div>

          {/* Correct Submission Celebration Confetti */}
          {showCelebration && (
            <Celebration onComplete={() => setShowCelebration(false)} />
          )}

          {/* Chapter Completion Modal */}
          {showCompletionModal && (
            <ChapterCompletionModal
              chapter={activeChapter}
              xpEarned={300}
              coinsEarned={150}
              stars={3}
              onContinue={handleModalContinue}
              isWorldComplete={activeChapterId === 12}
              worldId="java"
            />
          )}

          {/* Guest Unlock Modal */}
          {showGuestUnlockModal && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(10, 14, 23, 0.9)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              padding: '1.5rem'
            }}>
              <PixelPanel style={{ maxWidth: '520px', width: '100%', backgroundColor: '#1e293b', borderTop: '4px solid var(--accent-gold)', textAlign: 'center' }}>
                <span style={{ fontSize: '3.5rem', display: 'block', marginBottom: '0.75rem' }}>🔐</span>
                <h2 style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-pixel)', fontSize: '1.3rem', marginBottom: '0.75rem' }}>
                  FULL CODESAGA EXPERIENCE
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                  You are currently exploring the <strong>Guest Preview Mode</strong>. Create your free account to unlock:
                </p>

                <div style={{ backgroundColor: '#0f172a', padding: '1rem', borderRadius: '8px', border: '1px solid #334155', textAlign: 'left', fontSize: '0.85rem', marginBottom: '1.5rem', color: '#f8fafc' }}>
                  <div style={{ marginBottom: '0.4rem' }}>✓ Full Java & Multi-World Programming Chapters</div>
                  <div style={{ marginBottom: '0.4rem' }}>✓ Complete Interactive Detective Missions</div>
                  <div style={{ marginBottom: '0.4rem' }}>✓ XP, Levels & Daily Streaks</div>
                  <div style={{ marginBottom: '0.4rem' }}>✓ Automatic Progress Saving to Database</div>
                  <div>✓ Official Verified CodeSaga Certificate</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <GameButton onClick={() => navigate('/login')} variant="gold">
                    CREATE FREE ACCOUNT 🚀
                  </GameButton>
                  <GameButton onClick={() => setShowGuestUnlockModal(false)} variant="secondary">
                    CONTINUE PREVIEW 👁️
                  </GameButton>
                </div>
              </PixelPanel>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default JavaWorld;

