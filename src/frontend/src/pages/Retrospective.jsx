import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getArchive, getArchives } from '../api';
import { buildRetrospective } from '../retrospective/buildRetrospective';
import Slide from '../retrospective/Slides';
import '../retrospective/retrospective.css';
import Icon from '../theme/Icon';

// Plays the retrospective: auto-advances, and can be driven with the keyboard
// (→ / ← / space / F for fullscreen / Esc) or by clicking (left third = back).
const Player = ({ retro, onExit }) => {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const stageRef = useRef(null);
    const slide = retro.slides[index];
    const last = retro.slides.length - 1;

    const go = useCallback((delta) => setIndex(i => Math.min(last, Math.max(0, i + delta))), [last]);

    useEffect(() => {
        if (paused || !slide.duration) return;
        const timer = setTimeout(() => go(1), slide.duration);
        return () => clearTimeout(timer);
    }, [index, paused, slide.duration, go]);

    const toggleFullscreen = useCallback(() => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (stageRef.current && stageRef.current.requestFullscreen) stageRef.current.requestFullscreen();
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'ArrowRight') go(1);
            else if (e.key === 'ArrowLeft') go(-1);
            else if (e.key === ' ') { e.preventDefault(); setPaused(p => !p); }
            else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
            else if (e.key === 'Escape' && !document.fullscreenElement) onExit();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [go, toggleFullscreen, onExit]);

    const onStageClick = (e) => {
        const { left, width } = e.currentTarget.getBoundingClientRect();
        go(e.clientX - left < width / 3 ? -1 : 1);
    };

    return (
        <div className={`retro-stage ${paused ? 'retro-paused' : ''}`} ref={stageRef}>
            <div className="retro-progress">
                <div
                    key={index}
                    className="retro-progress-fill"
                    style={slide.duration
                        ? { animationDuration: `${slide.duration}ms`, left: 0 }
                        : { width: '100%', animation: 'none' }}
                />
                <div className="retro-progress-done" style={{ width: `${(index / last) * 100}%` }} />
            </div>

            <div className="retro-viewport" onClick={onStageClick}>
                <Slide key={index} retro={retro} slide={slide} onReplay={() => setIndex(0)} onExit={onExit} />
            </div>

            <div className="retro-controls" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => go(-1)} disabled={index === 0} title="Previous (←)" aria-label="Previous"><Icon name="left" size={18} /></button>
                <button onClick={() => setPaused(p => !p)} title="Pause / play (space)" aria-label={paused ? 'Play' : 'Pause'}><Icon name={paused ? 'play' : 'pause'} size={18} /></button>
                <button onClick={() => go(1)} disabled={index === last} title="Next (→)" aria-label="Next"><Icon name="right" size={18} /></button>
                <span className="retro-counter-text">{index + 1} / {retro.slides.length}</span>
                <button onClick={toggleFullscreen} title="Fullscreen (F)" aria-label="Fullscreen"><Icon name="expand" size={18} /></button>
                <button onClick={onExit} title="Exit (Esc)" aria-label="Exit"><Icon name="close" size={18} /></button>
            </div>
        </div>
    );
};

const formatDate = (iso) => iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const Retrospective = () => {
    const { archiveId } = useParams();
    const navigate = useNavigate();
    const [archives, setArchives] = useState(null);
    const [fileDb, setFileDb] = useState(null);
    // The loaded archive, remembered with its id so a stale one is never shown.
    const [loaded, setLoaded] = useState({ id: null, data: null, error: '' });
    const [error, setError] = useState('');

    // Saved events, for the chooser.
    useEffect(() => {
        if (archiveId) return;
        getArchives().then(setArchives).catch(err => setError(err.message));
    }, [archiveId]);

    // A saved event, when the URL names one.
    useEffect(() => {
        if (!archiveId) return;
        getArchive(archiveId)
            .then(data => setLoaded({ id: archiveId, data, error: '' }))
            .catch(err => setLoaded({ id: archiveId, data: null, error: err.message }));
    }, [archiveId]);

    const current = loaded.id === archiveId ? loaded : { data: null, error: '' };
    const archiveDb = current.data;
    const db = archiveId ? archiveDb : fileDb;
    const loadError = archiveId ? current.error : error;
    const retro = useMemo(() => {
        if (!db) return null;
        try {
            return buildRetrospective(db);
        } catch (err) {
            return { error: err.message };
        }
    }, [db]);

    const exit = useCallback(() => {
        if (document.fullscreenElement) document.exitFullscreen();
        setFileDb(null);
        navigate('/retrospective');
    }, [navigate]);

    const openFile = (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        setError('');
        file.text()
            .then(text => setFileDb(JSON.parse(text)))
            .catch(() => setError(`${file.name} isn't valid JSON.`));
    };

    if (retro && !retro.error) return <Player retro={retro} onExit={exit} />;

    return (
        <div className="card animate-fade-in retro-chooser">
            <div className="rc-status-icon" style={{ margin: '0 auto' }}><Icon name="film" size={28} stroke={1.5} /></div>
            <h1>Retrospective</h1>
            <p>Relive a past awards night as a show made for the TV.</p>

            {(loadError || (retro && retro.error)) && <p className="error-text">{loadError || retro.error}</p>}
            {archiveId && !archiveDb && !loadError && <p>Loading...</p>}

            {!archiveId && (
                <>
                    <h3>Saved events</h3>
                    {archives === null ? (
                        <p>Loading...</p>
                    ) : archives.length === 0 ? (
                        <p className="muted">
                            None yet. Events are saved automatically when the host finishes them.
                            Import an older database with <code>npm run import-db -- file.json</code>.
                        </p>
                    ) : (
                        <div className="retro-archive-list">
                            {archives.map((a, i) => (
                                <button key={a.id} className="retro-archive" style={{ animationDelay: `${i * 0.08}s` }} onClick={() => navigate(`/retrospective/${a.id}`)}>
                                    <Icon name="film" size={22} />
                                    <div>
                                        <strong>{a.name}</strong>
                                        <span>{formatDate(a.event_date)} · {a.participants} friends · {a.categories} awards</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    <h3>Or open a database file</h3>
                    <p className="muted">Any Friends Awards <code>settings.json</code> or archive. Photos that can't be found show initials.</p>
                    <label className="file-button">
                        <Icon name="folder" size={18} /> Choose a .json file
                        <input type="file" accept=".json,application/json" onChange={openFile} hidden />
                    </label>
                </>
            )}

            <div style={{ marginTop: '2rem' }}>
                <button onClick={() => navigate(archiveId ? '/retrospective' : '/')}><Icon name="left" size={18} /> Back</button>
            </div>
        </div>
    );
};

export default Retrospective;
