import React, { useState, useEffect, useRef } from 'react';
import { getCategories, vote, getStatus, revealRound, nextRound, prevRound, startTieBreaker } from '../api';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Icon from '../theme/Icon';
import { CountUp, Envelope, GoldConfetti, LetterDrop, Marquee, Sunburst } from '../theme/Decor';

// The reveal, step by step (ms from the moment the host opens the envelope).
const ENVELOPE_OPENS = 1900;
const REEL_STARTS = 3000;
const REEL_SPIN = 5200;
const RESULT_SHOWN = REEL_STARTS + REEL_SPIN + 700;

const CARD_WIDTH = 160; // .rc-reel-card: 150px wide + 5px margin each side
const WINNER_INDEX = 45;

// ---------- Pieces ----------

const CategoryPlate = ({ category, number, total, isTieBreaker }) => (
    <Marquee className="rc-plate" key={`${category?.id}-${isTieBreaker}`}>
        <div className="rc-kicker">
            {isTieBreaker ? <span className="rc-tag"><Icon name="handshake" size={14} /> Tie-breaker</span> : <>Category {number} of {total}</>}
        </div>
        <h1>{category ? category.name : '…'}</h1>
        {category?.description && <p className="rc-plate-desc">{category.description}</p>}
    </Marquee>
);

const Ballot = ({ candidates, myVote, onVote }) => (
    <>
        <div className="rc-nominees-title rc-rise" style={{ animationDelay: '0.3s' }}>The nominees are</div>
        <div className={`rc-ballot ${myVote ? 'has-pick' : ''}`}>
            {candidates.map((p, i) => {
                const picked = myVote === p.id;
                return (
                    <button
                        key={p.id}
                        className={`rc-nominee ${picked ? 'is-picked' : ''}`}
                        style={{ animationDelay: `${0.45 + i * 0.07}s` }}
                        onClick={() => onVote(p.id)}
                        aria-pressed={picked}
                    >
                        <Avatar person={p} size={76} className={picked ? 'rc-ring-gold' : 'rc-ring'} />
                        <div className="rc-nominee-name">{p.name}</div>
                        {picked && <div className="rc-seal" key={`seal-${p.id}`}><Icon name="check" size={22} stroke={3} /></div>}
                    </button>
                );
            })}
        </div>
        {myVote && (
            <div className="rc-sealed-bar" key={myVote}>
                <div className="rc-mini-envelope" />
                <div>
                    <strong>Your vote is sealed</strong>
                    <span>Changed your mind? Tap someone else before the envelope opens.</span>
                </div>
            </div>
        )}
    </>
);

const HostBoard = ({ voteCount, totalVoters, onReveal }) => {
    const allIn = totalVoters > 0 && voteCount >= totalVoters;
    return (
        <div className="rc-board">
            <div className="rc-kicker" style={{ color: 'var(--gold-pale)' }}>Ballots in</div>
            <div className="rc-bulbs" role="img" aria-label={`${voteCount} of ${totalVoters} ballots in`}>
                {Array.from({ length: totalVoters }, (_, i) => (
                    <div key={`${i}-${i < voteCount}`} className={`rc-bulb ${i < voteCount ? 'is-lit' : ''}`} />
                ))}
            </div>
            <div className="rc-count">{voteCount} <small>of {totalVoters}</small></div>
            <p className="muted">{allIn ? 'Everyone has voted. The envelope is ready.' : 'Votes stay secret until the envelope opens.'}</p>
            <button className={`rc-btn-gold rc-btn-big ${allIn ? 'rc-pulse' : ''}`} onClick={onReveal} disabled={!allIn}>
                <Icon name="envelope" size={20} /> Open the envelope
            </button>
        </div>
    );
};

const RevealSequence = ({ phase, items, transform, transition }) => (
    <div className="rc-reveal">
        <div className="rc-reveal-kicker"><LetterDrop text="And the award goes to" step={0.04} /></div>
        {phase !== 'reel' ? (
            <div className={`rc-envelope-stage ${phase === 'envelope' ? 'is-trembling' : ''}`}>
                <Envelope open={phase === 'open'}>
                    <Icon name="star" size={34} stroke={1.4} />
                </Envelope>
            </div>
        ) : (
            <div className="rc-reel">
                <div className="rc-reel-frame" />
                <div
                    className="rc-reel-track"
                    style={{ transform: `translateX(calc(50% - ${CARD_WIDTH / 2}px + ${transform}px))`, transition }}
                >
                    {items.map(item => (
                        <div key={item.uniqueId} className="rc-reel-card">
                            <Avatar person={item} size={84} className="rc-ring" />
                            <div>{item.name}</div>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
);

const WinnerReveal = ({ round, participants }) => {
    const winner = participants.find(p => p.id === round.result.winnerId) || { id: round.result.winnerId, name: 'Unknown' };
    const stats = Object.entries(round.result.stats || {})
        .map(([id, count]) => ({ person: participants.find(p => p.id === id) || { id, name: 'Unknown' }, count }))
        .sort((a, b) => b.count - a.count);
    const total = stats.reduce((sum, r) => sum + r.count, 0);
    const max = Math.max(1, ...stats.map(r => r.count));
    const winnerVotes = (round.result.stats || {})[winner.id] || 0;

    return (
        <div className="rc-winner">
            <div className="rc-spot" />
            <GoldConfetti delay={0.5} />
            <div className="rc-reveal-kicker rc-rise">And the award goes to</div>
            <div className="rc-winner-portrait">
                <div className="rc-rays" />
                <Avatar person={winner} size={220} className="rc-ring-gold" />
            </div>
            <div className="rc-winner-name"><LetterDrop text={winner.name} delay={0.9} step={0.06} /></div>
            <div className="rc-winner-votes">
                <CountUp to={winnerVotes} delay={1600} ms={900} /> of {total} votes
            </div>

            <div className="rc-breakdown">
                <h3>The count</h3>
                {stats.map((r, i) => (
                    <div key={r.person.id} className="rc-bar-row">
                        <Avatar person={r.person} size={30} />
                        <div className="rc-bar-name">{r.person.name}</div>
                        <div className="rc-bar-track">
                            <div className="rc-bar-fill" style={{ '--w': `${(r.count / max) * 100}%`, animationDelay: `${2.3 + i * 0.12}s` }} />
                        </div>
                        <div className="rc-bar-votes">{r.count}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const DrawReveal = ({ round, participants, isHost, onTieBreaker }) => (
    <div className="rc-winner">
        <div className="rc-spot" />
        <div className="rc-status-icon rc-pop" style={{ margin: '1.6rem auto 0' }}><Icon name="handshake" size={30} stroke={1.5} /></div>
        <div className="rc-winner-name" style={{ fontSize: 'clamp(2rem, 7vw, 3.6rem)' }}><LetterDrop text="It's a tie!" delay={0.3} /></div>
        <p className="rc-rise" style={{ animationDelay: '0.8s' }}>Too close to call. The tied nominees go to a tie-breaker.</p>
        <div className="rc-draw-people">
            {round.tie_break_participants.map((id, i) => {
                const p = participants.find(part => part.id === id) || { id, name: 'Unknown' };
                return (
                    <div key={id} style={{ animationDelay: `${1 + i * 0.18}s` }}>
                        <Avatar person={p} size={96} className="rc-ring-gold" />
                        <div>{p.name}</div>
                    </div>
                );
            })}
        </div>
        {isHost && (
            <button className="rc-btn-velvet rc-btn-big rc-pulse" onClick={onTieBreaker}>
                <Icon name="handshake" size={20} /> Start the tie-breaker
            </button>
        )}
    </div>
);

// ---------- The page ----------

const Voting = ({ user }) => {
    const [categories, setCategories] = useState([]);
    const [activeRound, setActiveRound] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [myVote, setMyVote] = useState(null);
    const [error, setError] = useState('');
    const [showResult, setShowResult] = useState(false);
    const [revealPhase, setRevealPhase] = useState(null); // 'envelope' | 'open' | 'reel'
    const [reelItems, setReelItems] = useState([]);
    const [reelTransform, setReelTransform] = useState(0);
    const [reelTransition, setReelTransition] = useState('none');
    const navigate = useNavigate();

    // Track the previous status so each animation plays once per change.
    const prevStatusRef = useRef(null);
    const prevRoundIdRef = useRef(null);
    const timersRef = useRef([]);

    const later = (fn, ms) => timersRef.current.push(setTimeout(fn, ms));
    const clearTimers = () => {
        timersRef.current.forEach(clearTimeout);
        timersRef.current = [];
    };

    const flashError = (message) => {
        setError(message);
        setTimeout(() => setError(''), 3500);
    };

    const startRevealAnimation = (round, allParticipants) => {
        clearTimers();
        setShowResult(false);
        const winnerId = round.result.winnerId;
        const candidates = allParticipants.filter(p => !p.is_admin);
        const winner = winnerId === 'draw'
            ? { id: 'draw', name: 'A tie!' }
            : allParticipants.find(p => p.id === winnerId);

        if (!winner || candidates.length === 0) {
            setShowResult(true);
            return;
        }

        // The film reel: random nominees, with the winner where it stops.
        const items = Array.from({ length: 50 }, (_, i) => {
            if (i === WINNER_INDEX) return { ...winner, uniqueId: `winner-${i}` };
            const p = candidates[Math.floor(Math.random() * candidates.length)];
            return { ...p, uniqueId: `${p.id}-${i}` };
        });
        setReelItems(items);
        setReelTransition('none');
        setReelTransform(0);

        setRevealPhase('envelope');
        later(() => setRevealPhase('open'), ENVELOPE_OPENS);
        later(() => setRevealPhase('reel'), REEL_STARTS);
        later(() => {
            // Land near, not exactly on, the middle of the winner's frame.
            const offset = Math.floor(Math.random() * 70) - 35;
            setReelTransition(`transform ${REEL_SPIN}ms cubic-bezier(0.1, 0, 0.2, 1)`);
            setReelTransform(-WINNER_INDEX * CARD_WIDTH + offset);
        }, REEL_STARTS + 120);
        later(() => {
            setRevealPhase(null);
            setShowResult(true);
        }, RESULT_SHOWN);
    };

    const pollStatus = async () => {
        try {
            const status = await getStatus();
            setParticipants(status.participants);
            const round = status.activeRound;

            if (!round) {
                setActiveRound(null);
                return;
            }

            if (round.id !== prevRoundIdRef.current) {
                // A new round started.
                clearTimers();
                setMyVote(null);
                setShowResult(false);
                setRevealPhase(null);
                prevRoundIdRef.current = round.id;
                // Forget the last round's status, or a round that is already
                // revealing when we first see it would never animate.
                prevStatusRef.current = null;
            }

            if (round.status !== prevStatusRef.current) {
                if (round.status === 'revealing') {
                    startRevealAnimation(round, status.participants);
                } else if (round.status === 'completed') {
                    clearTimers();
                    setRevealPhase(null);
                    setShowResult(true);
                } else if (round.status === 'tie_breaker') {
                    clearTimers();
                    setRevealPhase(null);
                    setShowResult(false);
                    setMyVote(null); // A fresh ballot for the tie-breaker.
                }
                prevStatusRef.current = round.status;
            }

            setActiveRound(round);
        } catch (err) {
            console.error('Polling error', err);
        }
    };

    useEffect(() => {
        const first = setTimeout(async () => {
            setCategories(await getCategories());
            pollStatus();
        }, 0);
        const interval = setInterval(pollStatus, 2000);
        return () => {
            clearTimeout(first);
            clearInterval(interval);
            clearTimers();
        };
        // pollStatus only uses setters and refs, so it never goes stale.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const run = async (action) => {
        try {
            await action();
        } catch (err) {
            flashError(err.message);
        }
    };

    const handleNext = async () => {
        try {
            await nextRound();
            const index = categories.findIndex(c => c.id === activeRound?.category_id);
            if (index === categories.length - 1) navigate('/');
        } catch (err) {
            flashError(err.message);
        }
    };

    const handleVote = async (votedForId) => {
        if (!activeRound) return;
        try {
            await vote(activeRound.id, votedForId);
            setMyVote(votedForId);
        } catch (err) {
            flashError(err.message);
        }
    };

    if (!activeRound) {
        return (
            <div className="rc-home">
                <div className="rc-status">
                    <div className="rc-status-icon"><Icon name="clapper" size={28} stroke={1.5} /></div>
                    <h2>Intermission</h2>
                    <p>Waiting for the next category…</p>
                </div>
            </div>
        );
    }

    const isHost = user.is_admin;
    const index = categories.findIndex(c => c.id === activeRound.category_id);
    const category = categories[index];
    const isTieBreaker = activeRound.status === 'tie_breaker';
    const isVoting = activeRound.status === 'voting' || isTieBreaker;
    const isDraw = activeRound.result?.winnerId === 'draw';
    const isLast = index === categories.length - 1;

    const candidates = participants.filter(p => {
        if (p.id === user.id || p.is_admin) return false; // Nobody votes for themselves or the host.
        if (isTieBreaker) return activeRound.tie_break_participants.includes(p.id);
        return true;
    });

    const voteCount = isTieBreaker ? activeRound.tie_break_votes.length : activeRound.votes.length;
    const totalVoters = participants.filter(p => !p.is_admin).length;
    const canGoNext = activeRound.status === 'completed' || (activeRound.status === 'revealing' && showResult && !isDraw);

    return (
        <div className="rc-vote">
            {(isVoting || revealPhase) && <Sunburst />}
            <CategoryPlate category={category} number={index + 1} total={categories.length} isTieBreaker={isTieBreaker} />

            {error && <p className="error-text" role="alert">{error}</p>}

            {isVoting && (isHost
                ? <HostBoard voteCount={voteCount} totalVoters={totalVoters} onReveal={() => run(revealRound)} />
                : <Ballot candidates={candidates} myVote={myVote} onVote={handleVote} />)}

            {activeRound.status === 'revealing' && !showResult && revealPhase && (
                <RevealSequence phase={revealPhase} items={reelItems} transform={reelTransform} transition={reelTransition} />
            )}

            {showResult && activeRound.result && !isTieBreaker && (isDraw
                ? <DrawReveal round={activeRound} participants={participants} isHost={isHost} onTieBreaker={() => run(startTieBreaker)} />
                : <WinnerReveal key={activeRound.result.winnerId} round={activeRound} participants={participants} />)}

            {isHost && (
                <div className="rc-host-controls">
                    <div>
                        {index > 0 && (
                            <button onClick={() => run(prevRound)}>
                                <Icon name="left" size={18} /> Previous category
                            </button>
                        )}
                    </div>
                    <div>
                        {canGoNext && (
                            <button className="rc-btn-gold rc-pulse" onClick={handleNext}>
                                {isLast ? 'Finish the show' : 'Next category'} <Icon name="right" size={18} stroke={2.2} />
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Voting;
