import React, { useEffect, useState } from 'react';
import Avatar from '../components/Avatar';

// Counts from 0 up to `to` over `ms`, after `delay`.
const CountUp = ({ to, ms = 1600, delay = 0 }) => {
    const [value, setValue] = useState(0);
    useEffect(() => {
        let frame;
        let start;
        const tick = (now) => {
            if (start === undefined) start = now + delay;
            const t = Math.min(1, Math.max(0, (now - start) / ms));
            setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [to, ms, delay]);
    return <>{value}</>;
};

const formatDate = (date) =>
    date ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

const Confetti = ({ count = 26 }) => (
    <div className="retro-confetti" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
            <span
                key={i}
                style={{
                    left: `${(i * 37) % 100}%`,
                    background: `hsl(${(i * 47) % 360} 90% 60%)`,
                    animationDelay: `${3.4 + (i % 7) * 0.12}s`,
                    '--drift': `${((i * 53) % 120) - 60}px`,
                    '--spin': `${(i * 97) % 720}deg`,
                }}
            />
        ))}
    </div>
);

const IntroSlide = ({ retro }) => (
    <div className="retro-slide retro-intro">
        <div className="retro-kicker retro-in" style={{ animationDelay: '0.2s' }}>A look back at</div>
        <h1 className="retro-title retro-in" style={{ animationDelay: '0.6s' }}>{retro.name}</h1>
        {retro.date && <div className="retro-date retro-in" style={{ animationDelay: '1.1s' }}>{formatDate(retro.date)}</div>}
        {retro.description && <p className="retro-in" style={{ animationDelay: '1.4s' }}>{retro.description}</p>}
        <div className="retro-counters">
            {[
                ['friends', retro.totals.people],
                ['awards', retro.totals.awards],
                ['votes cast', retro.totals.votes],
            ].map(([label, n], i) => (
                <div key={label} className="retro-counter retro-pop" style={{ animationDelay: `${2 + i * 0.35}s` }}>
                    <div className="retro-counter-value"><CountUp to={n} delay={2000 + i * 350} /></div>
                    <div className="retro-counter-label">{label}</div>
                </div>
            ))}
        </div>
    </div>
);

const CastSlide = ({ retro }) => (
    <div className="retro-slide">
        <h2 className="retro-heading retro-in">Starring</h2>
        <div className="retro-cast">
            {retro.people.map((p, i) => (
                <div key={p.id} className="retro-cast-member retro-pop" style={{ animationDelay: `${0.4 + i * 0.12}s` }}>
                    <Avatar person={p} size={retro.people.length > 16 ? 72 : 96} />
                    <div className="retro-cast-name">{p.name}</div>
                </div>
            ))}
        </div>
    </div>
);

const AwardSlide = ({ slide, total }) => {
    const { award, number } = slide;
    const top = award.ranking.slice(0, 5);
    const max = Math.max(1, ...top.map(r => r.votes));
    return (
        <div className="retro-slide retro-award">
            <div className="retro-kicker retro-in">Award {number} of {total}</div>
            <h2 className="retro-award-name retro-in" style={{ animationDelay: '0.2s' }}>{award.category.name}</h2>
            {award.category.description && (
                <p className="retro-award-desc retro-in" style={{ animationDelay: '0.4s' }}>{award.category.description}</p>
            )}

            <div className="retro-award-stage">
                <div className="retro-bars">
                    {top.map((r, i) => (
                        <div key={r.person.id} className="retro-bar-row retro-in" style={{ animationDelay: `${0.7 + i * 0.15}s` }}>
                            <Avatar person={r.person} size={40} />
                            <div className="retro-bar-name">{r.person.name}</div>
                            <div className="retro-bar-track">
                                <div
                                    className="retro-bar-fill"
                                    style={{ '--w': `${(r.votes / max) * 100}%`, animationDelay: `${0.9 + i * 0.15}s` }}
                                />
                            </div>
                            <div className="retro-bar-votes">{r.votes}</div>
                        </div>
                    ))}
                    {top.length === 0 && <p className="muted">No votes were recorded for this one.</p>}
                </div>

                {award.winner && (
                    <div className="retro-winner">
                        <Confetti />
                        <div className="retro-winner-label">🏆 And the award goes to</div>
                        <Avatar person={award.winner} size={190} className="retro-winner-photo" />
                        <div className="retro-winner-name">{award.winner.name}</div>
                        <div className="retro-winner-votes">
                            {award.tieBreak
                                ? <>🤝 Won the tie-breaker ({award.tieBreakVotes} of {award.tieBreakTotal})</>
                                : <>{award.winnerVotes} of {award.totalVotes} votes</>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const SectionSlide = ({ slide }) => (
    <div className="retro-slide">
        <h1 className="retro-title retro-zoom">{slide.title}</h1>
    </div>
);

const HighlightSlide = ({ slide }) => {
    const { highlight } = slide;
    const size = highlight.people.length > 4 ? 90 : highlight.people.length > 1 ? 130 : 200;
    return (
        <div className="retro-slide retro-highlight">
            <div className="retro-emoji retro-pop">{highlight.emoji}</div>
            <h2 className="retro-heading retro-in" style={{ animationDelay: '0.3s' }}>{highlight.title}</h2>
            <div className="retro-highlight-people">
                {highlight.people.map((p, i) => (
                    <div key={`${p.id}-${i}`} className="retro-pop" style={{ animationDelay: `${0.9 + i * 0.2}s` }}>
                        <Avatar person={p} size={size} className="retro-glow" />
                        <div className="retro-highlight-name">{p.name}</div>
                    </div>
                ))}
            </div>
            <div className="retro-highlight-line retro-in" style={{ animationDelay: `${1.3 + highlight.people.length * 0.2}s` }}>
                {highlight.line}
            </div>
        </div>
    );
};

const LeaderboardSlide = ({ retro }) => {
    const rows = retro.leaderboard.slice(0, 15);
    const maxAwards = Math.max(1, ...rows.map(r => r.awards));
    return (
        <div className="retro-slide">
            <h2 className="retro-heading retro-in">Final Standings</h2>
            <div className="retro-leaderboard">
                {rows.map((r, i) => (
                    <div key={r.person.id} className="retro-lb-row retro-in" style={{ animationDelay: `${0.4 + (rows.length - 1 - i) * 0.25}s` }}>
                        <div className="retro-lb-rank">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</div>
                        <Avatar person={r.person} size={38} />
                        <div className="retro-lb-name">{r.person.name}</div>
                        <div className="retro-bar-track">
                            <div
                                className="retro-bar-fill"
                                style={{ '--w': `${(r.awards / maxAwards) * 100}%`, animationDelay: `${0.6 + (rows.length - 1 - i) * 0.25}s` }}
                            />
                        </div>
                        <div className="retro-lb-score">{r.awards} 🏆 · {r.votes} votes</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const ThanksSlide = ({ retro, onReplay, onExit }) => (
    <div className="retro-slide">
        <h1 className="retro-title retro-in">Thank You for Playing!</h1>
        <p className="retro-in" style={{ animationDelay: '0.4s' }}>See you at the next one 🥂</p>
        <div className="retro-cast retro-cast-small">
            {retro.people.map((p, i) => (
                <div key={p.id} className="retro-cast-member retro-pop" style={{ animationDelay: `${0.8 + i * 0.08}s` }}>
                    <Avatar person={p} size={64} />
                </div>
            ))}
        </div>
        <div className="button-row retro-in" style={{ animationDelay: '2s' }}>
            <button onClick={(e) => { e.stopPropagation(); onReplay(); }}>↺ Watch Again</button>
            <button onClick={(e) => { e.stopPropagation(); onExit(); }}>Exit</button>
        </div>
    </div>
);

const Slide = ({ retro, slide, onReplay, onExit }) => {
    switch (slide.type) {
        case 'intro': return <IntroSlide retro={retro} />;
        case 'cast': return <CastSlide retro={retro} />;
        case 'award': return <AwardSlide slide={slide} total={retro.awards.length} />;
        case 'section': return <SectionSlide slide={slide} />;
        case 'highlight': return <HighlightSlide slide={slide} />;
        case 'leaderboard': return <LeaderboardSlide retro={retro} />;
        default: return <ThanksSlide retro={retro} onReplay={onReplay} onExit={onExit} />;
    }
};

export default Slide;
