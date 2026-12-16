// The event's rules and its database (settings.json).
//
// Who may call what is decided in server.js: setup and flow actions are for
// the host only, voting is for participants only.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { UPLOADS_DIR, writeJsonAtomic, saveArchive } = require('./archive');

const SETTINGS_FILE = path.join(__dirname, 'settings.json');
const BACKUPS_DIR = path.join(__dirname, 'backups');

// uploads/ is git-ignored, so it doesn't exist in a fresh clone.
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_PHOTO_TYPES = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic' };

const EMPTY_DB = {
    service: { name: 'Friends Awards', description: '', status: 'not_started', active_round_id: null },
    participants: [],
    categories: [],
    rounds: [],
};

const readSettings = () => {
    try {
        const data = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
        // Fill in anything an older or hand-made file lacks.
        return {
            ...EMPTY_DB,
            ...data,
            service: { ...EMPTY_DB.service, ...data.service },
        };
    } catch (err) {
        if (err.code === 'ENOENT') return structuredClone(EMPTY_DB);
        console.error("Error reading settings:", err);
        return null;
    }
};

const writeSettings = (data) => {
    try {
        writeJsonAtomic(SETTINGS_FILE, data);
        return true;
    } catch (err) {
        console.error("Error writing settings:", err);
        return false;
    }
};

const load = () => {
    const settings = readSettings();
    if (!settings) throw new Error("Database error");
    return settings;
};

const backup = (settings) => {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    const file = path.join(BACKUPS_DIR, `settings_backup_${Date.now()}.json`);
    writeJsonAtomic(file, settings);
    return file;
};

const requireSetupPhase = (settings) => {
    if (settings.service.status !== 'not_started') {
        throw new Error("This can only be changed before the awards start");
    }
};

const newRound = (categoryId) => ({
    id: Date.now().toString(),
    category_id: categoryId,
    status: 'voting',
    votes: [],
    has_draw: false,
    tie_break_participants: [],
    tie_break_votes: [],
    result: null,
});

module.exports = {
    getSettings: () => readSettings(),

    // Returns the participant's token, creating one for participants that
    // signed up before tokens existed.
    ensureToken: (participantId) => {
        const settings = readSettings();
        const participant = settings && settings.participants.find(p => p.id === participantId);
        if (!participant) return null;
        if (!participant.token) {
            participant.token = crypto.randomBytes(24).toString('hex');
            writeSettings(settings);
        }
        return participant.token;
    },

    registerUser: (name, photo, ip) => {
        const settings = load();

        if (settings.participants.find(p => p.ip === ip)) {
            throw new Error("User already registered");
        }

        let photoPath = null;
        if (photo) {
            try {
                // Expect photo to be base64 data URI
                const matches = photo.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
                const extension = matches && ALLOWED_PHOTO_TYPES[matches[1].toLowerCase()];
                if (extension) {
                    const data = Buffer.from(matches[2], 'base64');
                    const filename = `user-${Date.now()}.${extension}`;
                    fs.writeFileSync(path.join(UPLOADS_DIR, filename), data);
                    photoPath = `/uploads/${filename}`;
                }
            } catch (err) {
                console.error("Failed to save photo", err);
                // Continue without photo
            }
        }

        const newParticipant = {
            id: Date.now().toString(),
            name,
            ip,
            photo: photoPath,
            is_admin: false,
            token: crypto.randomBytes(24).toString('hex')
        };

        settings.participants.push(newParticipant);
        writeSettings(settings);
        return newParticipant;
    },

    // ---- Setup (host, before the awards start) ----

    setEventDetails: (name, description) => {
        const settings = load();
        if (!name || !name.trim()) throw new Error("The event needs a name");
        settings.service.name = name.trim();
        settings.service.description = (description || '').trim();
        writeSettings(settings);
        return settings.service;
    },

    addCategory: (name, description) => {
        const settings = load();
        if (!name || !name.trim()) throw new Error("The category needs a name");
        const newCategory = {
            id: Date.now().toString(),
            name: name.trim(),
            description: (description || '').trim()
        };
        settings.categories.push(newCategory);
        writeSettings(settings);
        return newCategory;
    },

    removeCategory: (categoryId) => {
        const settings = load();
        requireSetupPhase(settings);
        const before = settings.categories.length;
        settings.categories = settings.categories.filter(c => c.id !== categoryId);
        if (settings.categories.length === before) throw new Error("Category not found");
        writeSettings(settings);
        return settings.categories;
    },

    moveCategory: (categoryId, direction) => {
        const settings = load();
        requireSetupPhase(settings);
        const from = settings.categories.findIndex(c => c.id === categoryId);
        if (from === -1) throw new Error("Category not found");
        const to = from + (direction === 'up' ? -1 : 1);
        if (to < 0 || to >= settings.categories.length) return settings.categories;
        const [moved] = settings.categories.splice(from, 1);
        settings.categories.splice(to, 0, moved);
        writeSettings(settings);
        return settings.categories;
    },

    removeParticipant: (participantId) => {
        const settings = load();
        requireSetupPhase(settings);
        const before = settings.participants.length;
        settings.participants = settings.participants.filter(p => p.id !== participantId);
        if (settings.participants.length === before) throw new Error("Participant not found");
        writeSettings(settings);
        return true;
    },

    // ---- Flow (host) ----

    startService: (action = null) => {
        const settings = load();

        if (settings.rounds.length > 0) {
            if (!action) {
                throw new Error("EXISTING_ROUNDS");
            }

            if (action === 'backup') backup(settings);

            if (action === 'backup' || action === 'overwrite') {
                settings.rounds = [];
                settings.service.active_round_id = null;
                settings.service.status = 'not_started';
            }
        }

        if (settings.categories.length === 0) {
            throw new Error("No categories to start voting");
        }
        if (settings.participants.filter(p => !p.is_admin).length < 3) {
            throw new Error("At least 3 participants need to join before starting");
        }

        // Initialize first round
        const round = newRound(settings.categories[0].id);
        settings.rounds.push(round);
        settings.service.status = 'started';
        settings.service.active_round_id = round.id;
        settings.service.started_at = new Date().toISOString();
        delete settings.service.finished_at;
        delete settings.service.archive_id;

        writeSettings(settings);
        return settings.service;
    },

    // Ends the current event and gets ready for a new one: votes are cleared,
    // participants and categories are kept. A finished event is already
    // archived; an unfinished one is backed up first.
    newEvent: () => {
        const settings = load();
        if (settings.service.status !== 'finished' && settings.rounds.length > 0) backup(settings);
        settings.rounds = [];
        settings.service.status = 'not_started';
        settings.service.active_round_id = null;
        delete settings.service.started_at;
        delete settings.service.finished_at;
        delete settings.service.archive_id;
        writeSettings(settings);
        return settings.service;
    },

    // ---- Voting (participants) ----

    vote: (voterId, roundId, votedForId) => {
        const settings = load();
        const round = settings.rounds.find(r => r.id === roundId);

        if (!round) throw new Error("Round not found");
        if (round.id !== settings.service.active_round_id) {
            throw new Error("This round is not active");
        }
        if (round.status !== 'voting' && round.status !== 'tie_breaker') {
            throw new Error("Voting is closed for this round");
        }

        // Prevent voting for self
        if (voterId === votedForId) {
            throw new Error("Cannot vote for yourself");
        }

        const voter = settings.participants.find(p => p.id === voterId);
        const votedFor = settings.participants.find(p => p.id === votedForId);

        if (!voter) throw new Error("Unknown voter");
        if (!votedFor) throw new Error("Unknown participant");

        if (voter.is_admin) {
            throw new Error("Admins cannot vote");
        }

        if (votedFor.is_admin) {
            throw new Error("Cannot vote for admin");
        }

        if (round.status === 'voting') {
            // Check if user already voted
            const existingVoteIndex = round.votes.findIndex(v => v.voterId === voterId);
            if (existingVoteIndex !== -1) {
                round.votes[existingVoteIndex].votedForId = votedForId;
            } else {
                round.votes.push({ voterId, votedForId });
            }
        } else if (round.status === 'tie_breaker') {
            // Check if votedForId is in tie_break_participants
            if (!round.tie_break_participants.includes(votedForId)) {
                throw new Error("Invalid vote for tie breaker");
            }

            const existingVoteIndex = round.tie_break_votes.findIndex(v => v.voterId === voterId);
            if (existingVoteIndex !== -1) {
                round.tie_break_votes[existingVoteIndex].votedForId = votedForId;
            } else {
                round.tie_break_votes.push({ voterId, votedForId });
            }
        }

        writeSettings(settings);
        return true;
    },

    // ---- Rounds (host) ----

    revealRound: () => {
        const settings = load();

        const round = settings.rounds.find(r => r.id === settings.service.active_round_id);
        if (!round) throw new Error("No active round");
        if (round.status !== 'voting' && round.status !== 'tie_breaker') {
            throw new Error("This round has already been revealed");
        }

        const votesToCount = round.status === 'tie_breaker' ? round.tie_break_votes : round.votes;
        if (votesToCount.length === 0) throw new Error("No votes to reveal yet");

        // Calculate stats
        const stats = {};
        votesToCount.forEach(v => {
            stats[v.votedForId] = (stats[v.votedForId] || 0) + 1;
        });

        const maxVotes = Math.max(...Object.values(stats));
        const winners = Object.keys(stats).filter(id => stats[id] === maxVotes);

        round.status = 'revealing'; // Frontend plays the animation, then shows the result
        if (winners.length > 1) {
            round.has_draw = true;
            round.tie_break_participants = winners;
            round.result = { winnerId: 'draw', stats };
        } else {
            round.result = { winnerId: winners[0], stats };
        }

        writeSettings(settings);
        return round;
    },

    startTieBreaker: () => {
        const settings = load();

        const round = settings.rounds.find(r => r.id === settings.service.active_round_id);
        if (!round) throw new Error("No active round");

        if (!round.has_draw) {
            throw new Error("No draw detected");
        }

        round.status = 'tie_breaker';
        round.tie_break_votes = []; // Reset for new voting

        writeSettings(settings);
        return round;
    },

    nextRound: () => {
        const settings = load();

        const currentRound = settings.rounds.find(r => r.id === settings.service.active_round_id);
        if (!currentRound) throw new Error("No active round");
        if (currentRound.status === 'voting' || currentRound.status === 'tie_breaker') {
            throw new Error("Reveal this round before moving on");
        }
        if (currentRound.result && currentRound.result.winnerId === 'draw') {
            throw new Error("This round is a draw: start the tie breaker first");
        }
        currentRound.status = 'completed';

        const currentCategoryIndex = settings.categories.findIndex(c => c.id === currentRound.category_id);
        if (currentCategoryIndex === -1 || currentCategoryIndex === settings.categories.length - 1) {
            // Finished: save the results as an archive for the retrospective.
            settings.service.status = 'finished';
            settings.service.active_round_id = null;
            settings.service.finished_at = new Date().toISOString();
            try {
                const { id, missingPhotos } = saveArchive(settings, { id: settings.service.archive_id });
                settings.service.archive_id = id;
                console.log(`Results archived in src/api/archives/${id}`);
                if (missingPhotos.length) console.warn(`Photos not found for: ${missingPhotos.join(', ')}`);
            } catch (err) {
                // Never block the end of the show on this; the live database still has everything.
                console.error("Failed to archive the results:", err);
            }
        } else {
            const nextCategory = settings.categories[currentCategoryIndex + 1];

            // Going back and then forward again reuses the round that exists.
            const existingRound = settings.rounds.find(r => r.category_id === nextCategory.id);
            if (existingRound) {
                settings.service.active_round_id = existingRound.id;
            } else {
                const round = newRound(nextCategory.id);
                settings.rounds.push(round);
                settings.service.active_round_id = round.id;
            }
        }

        writeSettings(settings);
        return settings.service;
    },

    prevRound: () => {
        const settings = load();

        const currentRound = settings.rounds.find(r => r.id === settings.service.active_round_id);
        let currentCategoryIndex = -1;

        if (currentRound) {
            currentCategoryIndex = settings.categories.findIndex(c => c.id === currentRound.category_id);
        } else if (settings.service.status === 'finished') {
            // If finished, we are effectively after the last category
            currentCategoryIndex = settings.categories.length;
        }

        if (currentCategoryIndex <= 0) {
            throw new Error("No previous category");
        }

        const prevCategory = settings.categories[currentCategoryIndex - 1];
        const prevRound = settings.rounds.find(r => r.category_id === prevCategory.id);

        if (!prevRound) {
            throw new Error("Previous round not found");
        }

        // Force status to completed so we see results
        prevRound.status = 'completed';

        settings.service.active_round_id = prevRound.id;
        settings.service.status = 'started'; // Ensure service is started if we came back from finished

        writeSettings(settings);
        return settings.service;
    }
};
