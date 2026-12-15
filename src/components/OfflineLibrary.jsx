import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getOfflineDownloads } from '../services/offlineStorage';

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
                      {chapter.missions.map(mission => (
                        <div key={mission.id} className="offline-library__mission">
                          <strong>{mission.title}</strong>
                          <span>{mission.story}</span>
                          {mission.example && <pre>{mission.example}</pre>}
                        </div>
                      ))}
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
