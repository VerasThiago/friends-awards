import React, { useEffect, useState } from 'react';
import Avatar from '../components/Avatar';
import Icon from '../theme/Icon';
import { CountUp, Envelope, GoldConfetti, LetterDrop, Marquee, Sunburst } from '../theme/Decor';

const formatDate = (date) =>
    date ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// Turns true after `ms`, to open the envelope on cue.
const useCue = (ms) => {
    const [on, setOn] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setOn(true), ms);
        return () => clearTimeout(timer);
    }, [ms]);
    return on;
};

const IntroSlide = ({ retro }) => (
    <div className="retro-slide retro-intro">
        <Sunburst />
        <div className="retro-kicker retro-in" style={{ animationDelay: '0.2s' }}>A look back at</div>
        <Marquee className="retro-pop" style={{ animationDelay: '0.4s' }}>
            <h1 className="retro-title retro-zoom" style={{ animationDelay: '0.7s' }}>{retro.name}</h1>
            {retro.date && <div className="retro-date retro-in" style={{ animationDelay: '1.2s' }}>{formatDate(retro.date)}</div>}
        </Marquee>
        {retro.description && <p className="retro-in" style={{ animationDelay: '1.4s', fontSize: '1.2rem' }}>{retro.description}</p>}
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
        <div className="retro-kicker retro-in">On the red carpet tonight</div>
        <h2 className="retro-heading retro-in" style={{ animationDelay: '0.15s' }}>Starring</h2>
        <div className="retro-cast">
            {retro.people.map((p, i) => (
                <div key={p.id} className="retro-cast-member retro-pop" style={{ animationDelay: `${0.4 + i * 0.12}s` }}>
                    <Avatar person={p} size={retro.people.length > 16 ? 72 : 96} className="rc-ring-gold" />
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
    const envelopeOpen = useCue(2900);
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
                            <Avatar person={r.person} size={42} className="rc-ring" />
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
                    <>
                        <div className="retro-envelope">
                            <Envelope open={envelopeOpen}><Icon name="star" size={30} stroke={1.4} /></Envelope>
                        </div>
                        <div className="retro-winner">
                            <div className="retro-spot" />
                            <GoldConfetti delay={3.6} />
                            <div className="retro-winner-label"><Icon name="trophy" size={22} /> And the award goes to</div>
                            <div className="retro-winner-portrait">
                                <div className="rc-rays" />
                                <Avatar person={award.winner} size={190} className="retro-winner-photo rc-ring-gold" />
                            </div>
                            <div className="retro-winner-name"><LetterDrop text={award.winner.name} delay={4.3} step={0.06} /></div>
                            <div className="retro-winner-votes">
                                {award.tieBreak
                                    ? <>Won the tie-breaker ({award.tieBreakVotes} of {award.tieBreakTotal})</>
                                    : <>{award.winnerVotes} of {award.totalVotes} votes</>}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

const SectionSlide = ({ slide }) => (
    <div className="retro-slide">
        <Sunburst />
        <div className="retro-badge retro-pop" style={{ width: 84, height: 84 }}><Icon name="sparkle" size={40} stroke={1.6} /></div>
        <h1 className="retro-title retro-zoom" style={{ animationDelay: '0.3s' }}>{slide.title}</h1>
    </div>
);

const HighlightSlide = ({ slide }) => {
    const { highlight } = slide;
    const size = highlight.people.length > 4 ? 90 : highlight.people.length > 1 ? 130 : 200;
    return (
        <div className="retro-slide retro-highlight">
            <div className="retro-badge retro-pop"><Icon name={highlight.icon} size={52} stroke={1.5} /></div>
            <h2 className="retro-heading retro-in" style={{ animationDelay: '0.3s', marginTop: '0.6em' }}>{highlight.title}</h2>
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

const scoreLine = (r) => `${r.awards} award${r.awards === 1 ? '' : 's'} · ${r.votes} vote${r.votes === 1 ? '' : 's'}`;

// The podium for the top three, then a plaque for everyone else.
const HallOfFameSlide = ({ retro }) => {
    const [first, second, third] = retro.leaderboard;
    const rest = retro.leaderboard.slice(3, 15);
    // Left to right: second, first, third; each rises in its own time.
    const podium = [
        second && { r: second, place: 2, metal: 'is-silver', size: 78, delay: 1.2 },
        first && { r: first, place: 1, metal: 'is-gold', size: 96, delay: 2.4 },
        third && { r: third, place: 3, metal: 'is-bronze', size: 72, delay: 0.4 },
    ].filter(Boolean);
    return (
        <div className="retro-slide">
            <div className="retro-kicker retro-in">Final standings</div>
            <h2 className="retro-heading retro-in" style={{ animationDelay: '0.15s', margin: '0 0 0.4em' }}>Hall of Fame</h2>
            <div className="retro-hall">
                <div className="retro-podium">
                    {podium.map(({ r, place, metal, size, delay }) => (
                        <div key={r.person.id} className="retro-podium-place">
                            <div className="retro-pop" style={{ animationDelay: `${delay + 0.7}s` }}>
                                <Avatar person={r.person} size={size} className={place === 1 ? 'retro-glow' : 'rc-ring-gold'} />
                            </div>
                            <div className="retro-podium-name retro-in" style={{ animationDelay: `${delay + 0.9}s` }}>{r.person.name}</div>
                            <div className="retro-podium-line retro-in" style={{ animationDelay: `${delay + 1}s` }}>{scoreLine(r)}</div>
                            <div className={`retro-podium-step ${metal}`} style={{ animationDelay: `${delay}s` }}>{place}</div>
                        </div>
                    ))}
                </div>
                {rest.length > 0 && (
                    <div className="retro-plaques">
                        {rest.map((r, i) => (
                            <div key={r.person.id} className="retro-plaque retro-in" style={{ animationDelay: `${3.6 + i * 0.12}s` }}>
                                <div className="retro-plaque-rank">{i + 4}</div>
                                <Avatar person={r.person} size={30} className="rc-ring" />
                                <div className="retro-plaque-name">{r.person.name}</div>
                                <div className="retro-plaque-line">{scoreLine(r)}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {first && <GoldConfetti delay={3.1} count={40} />}
        </div>
    );
};

const ThanksSlide = ({ retro, onReplay, onExit }) => (
    <div className="retro-slide">
        <Sunburst />
        <h1 className="retro-title retro-in">Thank You for Coming!</h1>
        <p className="retro-in" style={{ animationDelay: '0.4s', fontSize: '1.2rem' }}>See you on the red carpet next year.</p>
        <div className="retro-cast retro-cast-small">
            {retro.people.map((p, i) => (
                <div key={p.id} className="retro-cast-member retro-pop" style={{ animationDelay: `${0.8 + i * 0.08}s` }}>
                    <Avatar person={p} size={64} className="rc-ring-gold" />
                </div>
            ))}
        </div>
        <div className="button-row retro-in" style={{ animationDelay: '2s' }}>
            <button className="rc-btn-gold" onClick={(e) => { e.stopPropagation(); onReplay(); }}><Icon name="replay" size={18} /> Watch Again</button>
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
        case 'leaderboard': return <HallOfFameSlide retro={retro} />;
        default: return <ThanksSlide retro={retro} onReplay={onReplay} onExit={onExit} />;
    }
};

export default Slide;
