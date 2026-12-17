// Turns an event database (a live settings.json, an old db file or an archive)
// into the slides of the retrospective.
//
// Only totals are used: the retrospective never shows who voted for whom.

const AWARD_MS = 9000;

const countVotes = (votes, validIds) => {
    const counts = {};
    (votes || []).forEach(v => {
        if (validIds.has(v.votedForId)) counts[v.votedForId] = (counts[v.votedForId] || 0) + 1;
    });
    return counts;
};

// When the event happened: finished_at, the archive's date, or the newest
// round (round ids are creation timestamps in milliseconds).
const eventDate = (db) => {
    const explicit = (db.service && db.service.finished_at) || db.event_date;
    if (explicit) return new Date(explicit);
    const times = (db.rounds || []).map(r => Number(r.id)).filter(n => n > 1e12);
    return times.length ? new Date(Math.max(...times)) : null;
};

const isDatabase = (db) =>
    db && typeof db === 'object' && Array.isArray(db.participants) && Array.isArray(db.categories) && Array.isArray(db.rounds);

// The people with the highest value (several when tied).
const leaders = (entries, value) => {
    const best = Math.max(0, ...entries.map(value));
    return best > 0 ? { people: entries.filter(e => value(e) === best), value: best } : null;
};

export const buildRetrospective = (db) => {
    if (!isDatabase(db)) {
        throw new Error("This file isn't a Friends Awards database: it needs participants, categories and rounds.");
    }

    // The host/admin is not part of the show.
    const people = db.participants
        .filter(p => !p.is_admin)
        .map(p => ({ id: p.id, name: String(p.name || '').trim() || 'Someone', photo: p.photo || null }));
    const byId = new Map(people.map(p => [p.id, p]));
    const validIds = new Set(byId.keys());

    const stats = new Map(people.map(p => [p.id, { person: p, awards: 0, votes: 0 }]));

    const awards = db.categories.map(category => {
        const round = db.rounds.find(r => r.category_id === category.id);
        if (!round) return null;

        let counts = countVotes(round.votes, validIds);
        // Older files may only have the totals.
        if (Object.keys(counts).length === 0 && round.result && round.result.stats && !round.has_draw) {
            counts = Object.fromEntries(Object.entries(round.result.stats).filter(([id]) => validIds.has(id)));
        }
        const ranking = Object.entries(counts)
            .map(([id, votes]) => ({ person: byId.get(id), votes }))
            .sort((a, b) => b.votes - a.votes);
        const totalVotes = ranking.reduce((sum, r) => sum + r.votes, 0);

        const winnerId = round.result && round.result.winnerId;
        const winner = winnerId && winnerId !== 'draw' ? byId.get(winnerId) : null;

        ranking.forEach(r => { stats.get(r.person.id).votes += r.votes; });
        if (winner) stats.get(winner.id).awards += 1;

        const tieBreak = Boolean(round.has_draw);
        const tieBreakCounts = tieBreak ? countVotes(round.tie_break_votes, validIds) : {};
        const winnerVotes = winner ? (counts[winner.id] || 0) : 0;
        const runnerUp = ranking.find(r => !winner || r.person.id !== winner.id);

        return {
            category,
            ranking,
            totalVotes,
            winner,
            winnerVotes,
            share: totalVotes ? winnerVotes / totalVotes : 0,
            margin: winnerVotes - (runnerUp ? runnerUp.votes : 0),
            tieBreak,
            tieBreakVotes: winner ? (tieBreakCounts[winner.id] || 0) : 0,
            tieBreakTotal: Object.values(tieBreakCounts).reduce((a, b) => a + b, 0),
        };
    }).filter(Boolean);

    const decided = awards.filter(a => a.winner);
    const all = [...stats.values()];
    const totalVotes = awards.reduce((sum, a) => sum + a.totalVotes, 0);

    // ---- Highlights ----
    const highlights = [];
    const mostAwards = leaders(all, s => s.awards);
    if (mostAwards) {
        highlights.push({
            icon: 'crown', title: 'The Big Winner',
            people: mostAwards.people.map(s => s.person),
            line: `${mostAwards.value} award${mostAwards.value === 1 ? '' : 's'}`,
        });
    }
    const mostVotes = leaders(all, s => s.votes);
    if (mostVotes) {
        highlights.push({
            icon: 'star', title: 'Most Voted Overall',
            people: mostVotes.people.map(s => s.person),
            line: `${mostVotes.value} vote${mostVotes.value === 1 ? '' : 's'} across the night`,
        });
    }
    const landslide = [...decided].filter(a => !a.tieBreak).sort((a, b) => b.share - a.share)[0];
    if (landslide && landslide.share > 0) {
        highlights.push({
            icon: 'wave', title: 'Biggest Landslide',
            people: [landslide.winner],
            line: `${landslide.category.name}: ${landslide.winnerVotes} of ${landslide.totalVotes} votes (${Math.round(landslide.share * 100)}%)`,
        });
    }
    const closest = [...decided].filter(a => !a.tieBreak && a.ranking.length > 1).sort((a, b) => a.margin - b.margin)[0];
    if (closest) {
        highlights.push({
            icon: 'bolt', title: 'Closest Race',
            people: [closest.winner],
            line: `${closest.category.name}: won by ${closest.margin} vote${closest.margin === 1 ? '' : 's'}`,
        });
    }
    const tieBreaks = awards.filter(a => a.tieBreak);
    if (tieBreaks.length) {
        highlights.push({
            icon: 'handshake', title: 'Settled in a Tie-Breaker',
            people: tieBreaks.map(a => a.winner).filter(Boolean),
            line: tieBreaks.map(a => a.category.name).join(' · '),
        });
    }
    const almost = leaders(all.filter(s => s.awards === 0), s => s.votes);
    if (almost) {
        highlights.push({
            icon: 'medal', title: 'So Close, Every Time',
            people: almost.people.map(s => s.person),
            line: `${almost.value} vote${almost.value === 1 ? '' : 's'} and no trophy... yet`,
        });
    }

    const leaderboard = all
        .filter(s => s.awards > 0 || s.votes > 0)
        .sort((a, b) => b.awards - a.awards || b.votes - a.votes);

    const date = eventDate(db);
    const name = (db.service && db.service.name) || 'Friends Awards';

    const slides = [
        { type: 'intro', duration: 7000 },
        { type: 'cast', duration: 7000 },
        ...awards.map((award, i) => ({ type: 'award', award, number: i + 1, duration: AWARD_MS })),
        ...(highlights.length ? [{ type: 'section', title: 'The Highlights', duration: 3500 }] : []),
        ...highlights.map(h => ({ type: 'highlight', highlight: h, duration: 7000 })),
        ...(leaderboard.length ? [{ type: 'leaderboard', duration: 12000 }] : []),
        { type: 'thanks', duration: null },
    ];

    return {
        name,
        description: (db.service && db.service.description) || '',
        date,
        people,
        awards,
        leaderboard,
        totals: { people: people.length, awards: decided.length, votes: totalVotes },
        slides,
    };
};
