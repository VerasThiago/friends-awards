import React, { useEffect, useState } from 'react';
import Icon from './Icon';

// Sweeping spotlights, floating gold dust and a vignette behind every page.
export const Backdrop = () => (
    <div className="rc-backdrop" aria-hidden="true">
        <div className="rc-beam rc-beam-left" />
        <div className="rc-beam rc-beam-right" />
        <div className="rc-dust">
            {Array.from({ length: 30 }, (_, i) => (
                <span
                    key={i}
                    style={{
                        left: `${(i * 37) % 100}%`,
                        animationDuration: `${11 + ((i * 7) % 10)}s`,
                        animationDelay: `${-((i * 1.9) % 16)}s`,
                        '--size': `${2 + (i % 3)}px`,
                        '--drift': `${((i * 29) % 60) - 30}px`,
                    }}
                />
            ))}
        </div>
        <div className="rc-vignette" />
    </div>
);

// Velvet curtains that part when the app opens, then get out of the way.
export const Curtains = () => {
    const [gone, setGone] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setGone(true), 3000);
        return () => clearTimeout(timer);
    }, []);
    if (gone) return null;
    return (
        <div className="rc-curtains" aria-hidden="true">
            <div className="rc-curtain rc-curtain-left" />
            <div className="rc-curtain rc-curtain-right" />
            <div className="rc-curtain-star"><Icon name="star" size={64} stroke={1.2} /></div>
        </div>
    );
};

// A frame of chasing marquee lights.
export const Marquee = ({ children, className = '', ...rest }) => (
    <div className={`rc-marquee ${className}`} {...rest}>
        <div className="rc-marquee-bulbs" aria-hidden="true" />
        <div className="rc-marquee-bulbs rc-marquee-bulbs-alt" aria-hidden="true" />
        <div className="rc-marquee-inner">{children}</div>
    </div>
);

// Slowly turning art-deco rays.
export const Sunburst = ({ className = '' }) => <div className={`rc-sunburst ${className}`} aria-hidden="true" />;

// The velvet pelmet with a gold fringe across the top of a page.
export const Valance = () => <div className="rc-valance" aria-hidden="true" />;

// Gold foil falling from the top.
export const GoldConfetti = ({ count = 48, delay = 0 }) => (
    <div className="rc-confetti" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
            <span
                key={i}
                style={{
                    left: `${(i * 37 + 11) % 100}%`,
                    animationDelay: `${delay + (i % 9) * 0.18 + Math.floor(i / 9) * 0.35}s`,
                    animationDuration: `${3.2 + (i % 5) * 0.5}s`,
                    '--drift': `${((i * 53) % 160) - 80}px`,
                    '--spin': `${360 + ((i * 97) % 720)}deg`,
                    '--tone': ['#F1D78A', '#D4AF37', '#F5EBD7', '#E2C26A', '#B38F2A'][i % 5],
                    '--w': `${6 + (i % 4) * 2}px`,
                }}
            />
        ))}
    </div>
);

// Camera flashes popping around something (the paparazzi on the carpet).
export const Flashes = ({ count = 7, delay = 0 }) => (
    <div className="rc-flashes" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
            <span
                key={i}
                style={{
                    left: `${[8, 88, 18, 78, 50, 2, 96, 34, 66][i % 9]}%`,
                    top: `${[12, 22, 82, 70, 4, 50, 56, 94, 90][i % 9]}%`,
                    animationDelay: `${delay + i * 0.17}s`,
                }}
            />
        ))}
    </div>
);

// The winner's envelope. `open` lifts the flap and slides the card out.
export const Envelope = ({ open = false, children, className = '' }) => (
    <div className={`rc-envelope ${open ? 'is-open' : ''} ${className}`}>
        <div className="rc-envelope-back" />
        <div className="rc-envelope-card">{children}</div>
        <div className="rc-envelope-front" />
        <div className="rc-envelope-flap" />
        <div className="rc-envelope-seal"><Icon name="star" size={18} stroke={2} /></div>
    </div>
);

// Text whose letters drop in one by one.
export const LetterDrop = ({ text = '', delay = 0, step = 0.05, className = '' }) => (
    <span className={`rc-letters ${className}`} aria-label={text}>
        {Array.from(text).map((ch, i) => (
            <span key={i} aria-hidden="true" style={{ animationDelay: `${delay + i * step}s` }}>
                {ch === ' ' ? ' ' : ch}
            </span>
        ))}
    </span>
);

// Counts from 0 up to `to` over `ms`, after `delay` ms.
export const CountUp = ({ to, ms = 1600, delay = 0 }) => {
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

// The red carpet runner with gold posts and velvet ropes.
export const RedCarpet = () => (
    <div className="rc-carpet" aria-hidden="true">
        <div className="rc-carpet-runner" />
        <div className="rc-stanchions rc-stanchions-left"><i /><i /><i /></div>
        <div className="rc-stanchions rc-stanchions-right"><i /><i /><i /></div>
    </div>
);
