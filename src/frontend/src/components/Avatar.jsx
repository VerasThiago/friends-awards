import React, { useState } from 'react';

const initials = (name = '') => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

// A stable colour per name, so the same person always looks the same.
const hue = (name = '') => {
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) % 360;
    return h;
};

// A participant's photo, or their initials when there is no photo or the file
// can't be loaded (e.g. a database whose photos were lost). Works offline.
const Avatar = ({ person, size = 80, className = '', style }) => {
    const [failedSrc, setFailedSrc] = useState(null);
    const name = person ? person.name : '';
    const src = person && person.photo;
    const showPhoto = src && failedSrc !== src;
    const h = hue(name);

    return (
        <div
            className={`avatar ${className}`}
            style={{
                width: size,
                height: size,
                fontSize: size * 0.38,
                background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 50) % 360} 70% 40%))`,
                ...style,
            }}
            title={name}
        >
            {showPhoto ? (
                <img src={src} alt={name} onError={() => setFailedSrc(src)} />
            ) : (
                <span>{initials(name)}</span>
            )}
        </div>
    );
};

export default Avatar;
