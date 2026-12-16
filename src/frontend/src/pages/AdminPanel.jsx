import React, { useState, useEffect, useCallback } from 'react';
import {
    getCategories, addCategory, removeCategory, moveCategory, removeParticipant, setEventDetails,
    startService, revealRound, nextRound, prevRound, startTieBreaker, newEvent, getStatus
} from '../api';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';

const AdminPanel = ({ user, service, joinUrl, onUpdate }) => {
    const [categories, setCategories] = useState([]);
    const [newCatName, setNewCatName] = useState('');
    const [newCatDesc, setNewCatDesc] = useState('');
    const [eventName, setEventName] = useState(service.name || '');
    const [eventDesc, setEventDesc] = useState(service.description || '');
    const [eventSaved, setEventSaved] = useState(false);
    const [error, setError] = useState('');
    const [activeRound, setActiveRound] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [showConflictDialog, setShowConflictDialog] = useState(false);
    const [confirmNewEvent, setConfirmNewEvent] = useState(false);
    const navigate = useNavigate();

    const loadData = useCallback(async () => {
        try {
            const [cats, status] = await Promise.all([getCategories(), getStatus()]);
            setCategories(cats);
            setActiveRound(status.activeRound);
            setParticipants(status.participants.filter(p => !p.is_admin));
        } catch (err) {
            console.error("Failed to load", err);
        }
    }, []);

    useEffect(() => {
        if (!user || !user.is_admin) {
            navigate('/');
            return;
        }
        const first = setTimeout(loadData, 0);
        const interval = setInterval(loadData, 2000); // Poll for status updates
        return () => { clearTimeout(first); clearInterval(interval); };
    }, [user, navigate, loadData]);

    // Runs a host action, shows its error if it fails, then refreshes.
    const run = async (action) => {
        setError('');
        try {
            await action();
            await loadData();
            onUpdate();
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const handleSaveEvent = async (e) => {
        e.preventDefault();
        if (await run(() => setEventDetails(eventName, eventDesc))) {
            setEventSaved(true);
            setTimeout(() => setEventSaved(false), 2000);
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (await run(() => addCategory(newCatName, newCatDesc))) {
            setNewCatName('');
            setNewCatDesc('');
        }
    };

    const handleStart = async (action = null) => {
        setError('');
        try {
            await startService(action);
            setShowConflictDialog(false);
            onUpdate();
            navigate('/voting');
        } catch (err) {
            if (err.code === 'EXISTING_ROUNDS') {
                setShowConflictDialog(true);
            } else {
                setError(err.message);
            }
        }
    };

    const handleNewEvent = async () => {
        if (await run(newEvent)) setConfirmNewEvent(false);
    };

    const isSetup = service.status === 'not_started';
    const currentIndex = activeRound ? categories.findIndex(c => c.id === activeRound.category_id) : -1;
    const errorBox = error && <p className="error-text">{error}</p>;

    return (
        <div className="card animate-fade-in host-panel">
            <h1>Host Panel</h1>
            <p>This computer runs the show. It doesn't vote and isn't on the ballot.</p>

            {isSetup && (
                <>
                    {joinUrl && (
                        <div className="join-box">
                            Friends join from their phones (same Wi-Fi) at
                            <div className="join-url">{joinUrl}</div>
                        </div>
                    )}

                    <section className="panel-section">
                        <h3>1. The Event</h3>
                        <form onSubmit={handleSaveEvent}>
                            <input
                                type="text"
                                placeholder="Event name, e.g. Friends Awards 2026"
                                value={eventName}
                                onChange={(e) => setEventName(e.target.value)}
                                required
                            />
                            <input
                                type="text"
                                placeholder="Description (optional)"
                                value={eventDesc}
                                onChange={(e) => setEventDesc(e.target.value)}
                            />
                            <button type="submit">{eventSaved ? 'Saved ✓' : 'Save'}</button>
                        </form>
                    </section>

                    <section className="panel-section">
                        <h3>2. Categories ({categories.length})</h3>
                        <ol className="setup-list">
                            {categories.map((c, i) => (
                                <li key={c.id}>
                                    <span className="setup-list-text"><strong>{c.name}</strong>{c.description && <>: {c.description}</>}</span>
                                    <span className="setup-list-actions">
                                        <button title="Move up" disabled={i === 0} onClick={() => run(() => moveCategory(c.id, 'up'))}>▲</button>
                                        <button title="Move down" disabled={i === categories.length - 1} onClick={() => run(() => moveCategory(c.id, 'down'))}>▼</button>
                                        <button title="Remove" onClick={() => run(() => removeCategory(c.id))}>✕</button>
                                    </span>
                                </li>
                            ))}
                        </ol>
                        <form onSubmit={handleAddCategory}>
                            <input
                                type="text"
                                placeholder="Category Name"
                                value={newCatName}
                                onChange={(e) => setNewCatName(e.target.value)}
                                required
                            />
                            <input
                                type="text"
                                placeholder="Description (optional)"
                                value={newCatDesc}
                                onChange={(e) => setNewCatDesc(e.target.value)}
                            />
                            <button type="submit">Add Category</button>
                        </form>
                    </section>

                    <section className="panel-section">
                        <h3>3. Who Joined ({participants.length})</h3>
                        {participants.length === 0 ? (
                            <p className="muted">Nobody yet. Share the address above.</p>
                        ) : (
                            <div className="joined-grid">
                                {participants.map(p => (
                                    <div key={p.id} className="joined-person">
                                        <Avatar person={p} size={56} />
                                        <div className="joined-name">{p.name}</div>
                                        <button title={`Remove ${p.name}`} onClick={() => run(() => removeParticipant(p.id))}>✕</button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}

            {!isSetup && (
                <div style={{ textAlign: 'left', marginBottom: '2rem' }}>
                    <h3>Categories</h3>
                    <ol>
                        {categories.map(c => (
                            <li key={c.id} style={{ opacity: activeRound && c.id === activeRound.category_id ? 1 : 0.6 }}>
                                <strong>{c.name}</strong>{c.description && <>: {c.description}</>}
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            <div style={{ marginTop: '2rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                {errorBox}

                {isSetup && (
                    <button onClick={() => handleStart()} style={{ width: '100%', background: 'rgba(0, 255, 0, 0.2)' }}>
                        Start Awards
                    </button>
                )}

                {showConflictDialog && (
                    <div className="modal-backdrop">
                        <div className="card" style={{ maxWidth: '400px', textAlign: 'center' }}>
                            <h3>Existing Data Found</h3>
                            <p>There are existing rounds in the database. How would you like to proceed?</p>
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
                                <button onClick={() => handleStart('backup')} style={{ background: 'rgba(0, 200, 255, 0.3)' }}>
                                    Backup & Start
                                </button>
                                <button onClick={() => handleStart('overwrite')} style={{ background: 'rgba(255, 50, 50, 0.3)' }}>
                                    Overwrite
                                </button>
                            </div>
                            <button onClick={() => setShowConflictDialog(false)} style={{ marginTop: '10px', background: 'transparent', border: 'none', color: '#aaa' }}>
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {service.status === 'started' && activeRound && (
                    <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
                        <h3>Current Round: {categories[currentIndex]?.name}</h3>
                        <p>Status: <strong>{activeRound.status}</strong></p>

                        {(activeRound.status === 'voting' || activeRound.status === 'tie_breaker') && (() => {
                            const isTieBreaker = activeRound.status === 'tie_breaker';
                            const voteCount = isTieBreaker ? activeRound.tie_break_votes.length : activeRound.votes.length;
                            const totalVoters = participants.length;
                            const allVoted = totalVoters > 0 && voteCount >= totalVoters;
                            return (
                                <div>
                                    <p>Votes: {voteCount} / {totalVoters}</p>
                                    {allVoted ? (
                                        <button onClick={() => run(revealRound)} style={{ background: 'rgba(255, 165, 0, 0.2)' }}>
                                            Reveal Votes
                                        </button>
                                    ) : (
                                        <p style={{ fontStyle: 'italic', color: '#aaa' }}>Waiting for all votes...</p>
                                    )}
                                </div>
                            );
                        })()}

                        {activeRound.status === 'revealing' && activeRound.result?.winnerId === 'draw' && (
                            <>
                                <p>It's a draw! Run a tie breaker between the tied participants.</p>
                                <button onClick={() => run(startTieBreaker)} style={{ background: 'rgba(255, 77, 77, 0.3)' }}>
                                    Start Tie Breaker Round
                                </button>
                            </>
                        )}

                        {(activeRound.status === 'completed' || (activeRound.status === 'revealing' && activeRound.result?.winnerId !== 'draw')) && (
                            <button onClick={() => run(nextRound)} style={{ background: 'rgba(0, 210, 255, 0.2)' }}>
                                {currentIndex === categories.length - 1 ? 'Finish the Awards' : 'Next Category'}
                            </button>
                        )}

                        {currentIndex > 0 && (
                            <button onClick={() => run(prevRound)} style={{ background: 'rgba(255, 255, 255, 0.1)', marginTop: '10px' }}>
                                Previous Category
                            </button>
                        )}

                        <button onClick={() => navigate('/voting')} style={{ marginTop: '10px' }}>Show the Round on the TV</button>
                    </div>
                )}

                {service.status === 'finished' && (
                    <div>
                        <h2>Awards Finished! 🏆</h2>
                        {service.archive_id ? (
                            <p className="muted">Results saved in <code>src/api/archives/{service.archive_id}</code></p>
                        ) : (
                            <p className="error-text">The results couldn't be archived. Check the server log.</p>
                        )}
                        <div className="button-row">
                            {service.archive_id && (
                                <button onClick={() => navigate(`/retrospective/${service.archive_id}`)} style={{ background: 'linear-gradient(45deg, #ff00cc, #3333ff)', border: 'none' }}>
                                    Play the Retrospective 🎬
                                </button>
                            )}
                            <button onClick={() => run(prevRound)} style={{ background: 'rgba(255, 255, 255, 0.1)' }}>
                                Previous Category
                            </button>
                            <button onClick={() => setConfirmNewEvent(true)}>Start a New Event</button>
                        </div>
                    </div>
                )}

                {confirmNewEvent && (
                    <div className="modal-backdrop">
                        <div className="card" style={{ maxWidth: '420px', textAlign: 'center' }}>
                            <h3>Start a New Event?</h3>
                            <p>This event's results are saved in the archive. The votes are cleared; the participants and categories stay, so you can edit them.</p>
                            <div className="button-row">
                                <button onClick={handleNewEvent} style={{ background: 'rgba(0, 255, 0, 0.2)' }}>Start a New Event</button>
                                <button onClick={() => setConfirmNewEvent(false)}>Cancel</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminPanel;
