import React from 'react';

// Line icons drawn for the red carpet look (24×24, stroked with currentColor).
const PATHS = {
    trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    envelope: 'M3 6h18v12H3zM3 6l9 7 9-7',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    seal: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    up: 'M6 15l6-6 6 6',
    down: 'M6 9l6 6 6-6',
    play: 'M7 4.5v15l12-7.5z',
    pause: 'M8 5v14M16 5v14',
    expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    close: 'M6 6l12 12M18 6L6 18',
    film: 'M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6',
    crown: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z',
    handshake: 'M2 11l4-4 4 2 3-2 4 1 5 3M6 7v7l5 5 2-1 2 1 3-3 4-1M10 13l2 2M13 12l2 2',
    wave: 'M2 15c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 9c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    medal: 'M8 2l4 7 4-7M12 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 13.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z',
    sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
    folder: 'M3 6h6l2 2h10v11H3z',
    replay: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
    ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
    arrow: 'M4 12h15M13 6l6 6-6 6',
    clapper: 'M4 10h16v10H4zM4 10l1.5-5h15L19 10M8.5 5L7 10M13.5 5L12 10M18.5 5L17 10',
    tv: 'M3 5h18v12H3zM8 21h8M12 17v4',
    mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4',
    plus: 'M12 5v14M5 12h14',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
};

const Icon = ({ name, size = 20, stroke = 1.8, className = '', title }) => (
    <svg
        className={`rc-icon ${className}`}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        role={title ? 'img' : undefined}
        aria-hidden={title ? undefined : true}
        aria-label={title}
    >
        <path d={PATHS[name] || PATHS.star} />
    </svg>
);

export default Icon;
