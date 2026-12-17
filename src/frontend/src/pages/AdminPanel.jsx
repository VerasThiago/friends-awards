import React, { useState, useEffect, useCallback } from 'react';
import {
    getCategories, addCategory, removeCategory, moveCategory, removeParticipant, setEventDetails,
    startService, revealRound, nextRound, prevRound, startTieBreaker, newEvent, getStatus
} from '../api';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Icon from '../theme/Icon';

const STATUS_LABEL = {
    voting: 'Voting is open',
    tie_breaker: 'Tie-breaker voting',
    revealing: 'Envelope opened',
    completed: 'Winner announced',
};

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
    const errorBox = error && <p className="error-text" role="alert">{error}</p>;

    return (
        <div className="card animate-fade-in host-panel">
            <div className="rc-kicker">Backstage</div>
            <h1>Host Panel</h1>
            <p>This computer runs the show. It doesn't vote and isn't on the ballot.</p>

            {isSetup && (
                <>
                    {joinUrl && (
                        <div className="join-box">
                            <div className="rc-ticket-label"><Icon name="ticket" size={16} /> GUEST ENTRANCE · SAME WI-FI</div>
                            <div className="join-url">{joinUrl}</div>
                        </div>
                    )}

                    <section className="panel-section">
                        <h3><span className="rc-step">1</span> The Event</h3>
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
                            <button type="submit">
                                {eventSaved ? <><Icon name="check" size={18} stroke={2.4} /> Saved</> : 'Save'}
                            </button>
                        </form>
                    </section>

                    <section className="panel-section">
                        <h3><span className="rc-step">2</span> Categories ({categories.length})</h3>
                        <ol className="setup-list">
                            {categories.map((c, i) => (
                                <li key={c.id} style={{ animationDelay: `${i * 0.04}s` }}>
                                    <span className="setup-list-text"><strong>{c.name}</strong>{c.description && <>: {c.description}</>}</span>
                                    <span className="setup-list-actions">
                                        <button title="Move up" aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => run(() => moveCategory(c.id, 'up'))}><Icon name="up" size={16} /></button>
                                        <button title="Move down" aria-label={`Move ${c.name} down`} disabled={i === categories.length - 1} onClick={() => run(() => moveCategory(c.id, 'down'))}><Icon name="down" size={16} /></button>
                                        <button title="Remove" aria-label={`Remove ${c.name}`} onClick={() => run(() => removeCategory(c.id))}><Icon name="close" size={15} /></button>
                                    </span>
                                </li>
                            ))}
                        </ol>
                        <form onSubmit={handleAddCategory}>
                            <input
                                type="text"
                                placeholder="Category name, e.g. Ghost of the Year"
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
                            <button type="submit"><Icon name="plus" size={16} /> Add Category</button>
                        </form>
                    </section>

                    <section className="panel-section">
                        <h3><span className="rc-step">3</span> Who Arrived ({participants.length})</h3>
                        {participants.length === 0 ? (
                            <p className="muted">Nobody on the carpet yet. Share the address above.</p>
                        ) : (
                            <div className="joined-grid">
                                {participants.map(p => (
                                    <div key={p.id} className="joined-person">
                                        <Avatar person={p} size={60} className="rc-ring" />
                                        <div className="joined-name">{p.name}</div>
                                        <button title={`Remove ${p.name}`} aria-label={`Remove ${p.name}`} onClick={() => run(() => removeParticipant(p.id))}><Icon name="close" size={13} /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {errorBox}
                    <button className="rc-btn-gold rc-btn-big rc-btn-wide" onClick={() => handleStart()}>
                        <Icon name="star" size={20} /> Raise the Curtain
                    </button>
                </>
            )}

            {showConflictDialog && (
                <div className="modal-backdrop">
                    <div className="card" style={{ maxWidth: '400px' }}>
                        <h3>Existing Data Found</h3>
                        <p>There are existing rounds in the database. How would you like to proceed?</p>
                        <div className="button-row">
                            <button className="rc-btn-gold" onClick={() => handleStart('backup')}>Backup & Start</button>
                            <button className="rc-btn-velvet" onClick={() => handleStart('overwrite')}>Overwrite</button>
                        </div>
                        <button onClick={() => setShowConflictDialog(false)} style={{ marginTop: '12px', border: 0, background: 'none' }}>
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {service.status === 'started' && activeRound && (
                <section className="panel-section rc-run">
                    <h3 style={{ justifyContent: 'center' }}><Icon name="mic" size={18} /> Run of Show</h3>
                    <ol className="rc-run-list">
                        {categories.map((c, i) => (
                            <li key={c.id} className={i === currentIndex ? 'is-current' : i < currentIndex ? 'is-done' : ''}>
                                <Icon name={i < currentIndex ? 'check' : i === currentIndex ? 'star' : 'envelope'} size={16} />
                                <span style={{ flex: 1 }}>{c.name}</span>
                                {i === currentIndex && <span className="rc-tag">{STATUS_LABEL[activeRound.status] || activeRound.status}</span>}
                            </li>
                        ))}
                    </ol>

                    {errorBox}
                    <div className="rc-stack">
                        {(activeRound.status === 'voting' || activeRound.status === 'tie_breaker') && (() => {
                            const isTieBreaker = activeRound.status === 'tie_breaker';
                            const voteCount = isTieBreaker ? activeRound.tie_break_votes.length : activeRound.votes.length;
                            const totalVoters = participants.length;
                            const allVoted = totalVoters > 0 && voteCount >= totalVoters;
                            return (
                                <>
                                    <div className="rc-count">{voteCount} <small>of {totalVoters} ballots</small></div>
                                    <button className={`rc-btn-gold ${allVoted ? 'rc-pulse' : ''}`} disabled={!allVoted} onClick={() => run(revealRound)}>
                                        <Icon name="envelope" size={18} /> {allVoted ? 'Open the Envelope' : 'Waiting for every ballot…'}
                                    </button>
                                </>
                            );
                        })()}

                        {activeRound.status === 'revealing' && activeRound.result?.winnerId === 'draw' && (
                            <>
                                <p>It's a tie! Run a tie-breaker between the tied nominees.</p>
                                <button className="rc-btn-velvet" onClick={() => run(startTieBreaker)}>
                                    <Icon name="handshake" size={18} /> Start the Tie-breaker
                                </button>
                            </>
                        )}

                        {(activeRound.status === 'completed' || (activeRound.status === 'revealing' && activeRound.result?.winnerId !== 'draw')) && (
                            <button className="rc-btn-gold" onClick={() => run(nextRound)}>
                                {currentIndex === categories.length - 1 ? 'Finish the Show' : 'Next Category'} <Icon name="right" size={18} stroke={2.2} />
                            </button>
                        )}

                        {currentIndex > 0 && (
                            <button onClick={() => run(prevRound)}>
                                <Icon name="left" size={18} /> Previous Category
                            </button>
                        )}

                        <button className="rc-btn-velvet" onClick={() => navigate('/voting')}>
                            <Icon name="tv" size={18} /> Show the Stage on the TV
                        </button>
                    </div>
                </section>
            )}

            {service.status === 'finished' && (
                <section className="panel-section" style={{ textAlign: 'center' }}>
                    <div className="rc-status-icon" style={{ margin: '0 auto' }}><Icon name="trophy" size={28} stroke={1.5} /></div>
                    <h2>That's a Wrap!</h2>
                    {service.archive_id ? (
                        <p className="muted">Results saved in <code>src/api/archives/{service.archive_id}</code></p>
                    ) : (
                        <p className="error-text">The results couldn't be archived. Check the server log.</p>
                    )}
                    {errorBox}
                    <div className="button-row" style={{ marginBottom: '1rem' }}>
                        {service.archive_id && (
                            <button className="rc-btn-gold" onClick={() => navigate(`/retrospective/${service.archive_id}`)}>
                                <Icon name="film" size={18} /> Play the Retrospective
                            </button>
                        )}
                        <button onClick={() => run(prevRound)}>
                            <Icon name="left" size={18} /> Previous Category
                        </button>
                        <button className="rc-btn-velvet" onClick={() => setConfirmNewEvent(true)}>
                            <Icon name="replay" size={18} /> Start a New Event
                        </button>
                    </div>
                </section>
            )}

            {confirmNewEvent && (
                <div className="modal-backdrop">
                    <div className="card" style={{ maxWidth: '420px' }}>
                        <h3>Start a New Event?</h3>
                        <p>This event's results are saved in the archive. The votes are cleared; the participants and categories stay, so you can edit them.</p>
                        <div className="button-row">
                            <button className="rc-btn-gold" onClick={handleNewEvent}>Start a New Event</button>
                            <button onClick={() => setConfirmNewEvent(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
