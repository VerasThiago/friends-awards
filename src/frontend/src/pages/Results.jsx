import React, { useEffect, useState } from 'react';
import { getResults } from '../api';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Icon from '../theme/Icon';
import { CountUp, GoldConfetti, Valance } from '../theme/Decor';

// Who won most and who got most votes across the night.
const summarize = (results) => {
    const winCounts = {};
    const voteCounts = {};
    results.rounds.forEach(round => {
        if (round.result && round.result.winnerId && round.result.winnerId !== 'draw') {
            winCounts[round.result.winnerId] = (winCounts[round.result.winnerId] || 0) + 1;
        }
        if (round.result && round.result.stats) {
            Object.entries(round.result.stats).forEach(([id, count]) => {
                voteCounts[id] = (voteCounts[id] || 0) + count;
            });
        }
    });
    const top = (counts) => Object.entries(counts).reduce((best, [id, count]) => (count > best.count ? { id, count } : best), { id: null, count: 0 });
    const wins = top(winCounts);
    const votes = top(voteCounts);
    const biggestWinner = results.participants.find(p => p.id === wins.id);
    const mostVoted = results.participants.find(p => p.id === votes.id);
    if (!biggestWinner) return null;
    return {
        biggestWinner: { ...biggestWinner, count: wins.count },
        mostVoted: mostVoted ? { ...mostVoted, count: votes.count } : null,
    };
};

const PLAQUE_STEP = 1200; // ms between plaques turning over

const Results = () => {
    const [data, setData] = useState(null);
    const [opened, setOpened] = useState(0);
    const navigate = useNavigate();

    useEffect(() => {
        getResults()
            .then(results => {
                results.participants = results.participants.filter(p => !p.is_admin);
                results.stats = summarize(results);
                setData(results);
            })
            .catch(err => console.error('Failed to fetch results', err));
    }, []);

    // Turn the plaques over one at a time.
    useEffect(() => {
        if (!data || opened >= data.categories.length) return;
        const timer = setTimeout(() => setOpened(n => n + 1), opened === 0 ? 2200 : PLAQUE_STEP);
        return () => clearTimeout(timer);
    }, [data, opened]);

    if (!data) {
        return <div className="rc-status" style={{ marginTop: '30vh' }}><div className="rc-kicker">Polishing the trophies…</div></div>;
    }

    const allOpen = opened >= data.categories.length;

    return (
        <div className="results-container">
            <Valance />
            <div className="rc-kicker rc-rise" style={{ animationDelay: '0.2s' }}>Thank you for coming</div>
            <h1 className="rc-zoom" style={{ animationDelay: '0.3s' }}>Hall of Fame</h1>
            <div className="rc-divider" />

            <div className="rc-cast">
                {data.participants.map((p, i) => (
                    <div key={p.id} className="rc-cast-member" style={{ animationDelay: `${0.6 + i * 0.06}s` }}>
                        <Avatar person={p} size={64} className="rc-ring" />
                        <div>{p.name}</div>
                    </div>
                ))}
            </div>

            {data.stats && (
                <div className="rc-highlights">
                    <div className="rc-highlight" style={{ animationDelay: '1s' }}>
                        <div className="rc-highlight-title"><Icon name="crown" size={18} /> Biggest Winner</div>
                        <Avatar person={data.stats.biggestWinner} size={110} className="rc-ring-gold" />
                        <div className="rc-highlight-name">{data.stats.biggestWinner.name}</div>
                        <div className="rc-highlight-value"><CountUp to={data.stats.biggestWinner.count} delay={1400} /> {data.stats.biggestWinner.count === 1 ? 'award' : 'awards'}</div>
                    </div>
                    {data.stats.mostVoted && (
                        <div className="rc-highlight" style={{ animationDelay: '1.2s' }}>
                            <div className="rc-highlight-title"><Icon name="star" size={18} /> Most Voted</div>
                            <Avatar person={data.stats.mostVoted} size={110} className="rc-ring-gold" />
                            <div className="rc-highlight-name">{data.stats.mostVoted.name}</div>
                            <div className="rc-highlight-value"><CountUp to={data.stats.mostVoted.count} delay={1600} /> {data.stats.mostVoted.count === 1 ? 'vote' : 'votes'}</div>
                        </div>
                    )}
                </div>
            )}

            <h2>And the winners are</h2>
            <div className="rc-plaques">
                {data.categories.map((category, index) => {
                    const round = data.rounds.find(r => r.category_id === category.id);
                    const winnerId = round?.result?.winnerId;
                    const winner = data.participants.find(p => p.id === winnerId);
                    return (
                        <div key={category.id} className={`rc-plaque ${index < opened ? 'is-open' : ''}`}>
                            <div className="rc-plaque-face rc-plaque-back">
                                <Icon name="envelope" size={34} stroke={1.5} />
                                <div style={{ fontSize: '0.85rem', letterSpacing: '0.12em' }}>{category.name}</div>
                            </div>
                            <div className="rc-plaque-face rc-plaque-front">
                                <div className="rc-plaque-category">{category.name}</div>
                                <Avatar person={winner || { name: '?' }} size={86} className="rc-ring-gold" />
                                <div className="rc-plaque-winner">{winner?.name || 'No winner'}</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {allOpen && <GoldConfetti count={60} />}

            <div className="button-row" style={{ marginTop: '3rem' }}>
                {!allOpen && <button onClick={() => setOpened(data.categories.length)}>Open them all</button>}
                <button onClick={() => navigate('/')}><Icon name="left" size={18} /> Back</button>
            </div>
        </div>
    );
};

export default Results;
