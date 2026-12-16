const express = require('express');
const os = require('os');
const cors = require('cors'); // Keep cors for dev if needed, but mostly not needed for monolith
const bodyParser = require('body-parser');
const path = require('path');
const logic = require('./logic');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // Increase limit for images

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Identity
// Each participant gets a secret token at sign-up; the browser keeps it and
// sends it in the X-Auth-Token header. The client IP is only a fallback that
// lets a device that lost its token (or a participant from before tokens
// existed) recover its session. X-Forwarded-For is ignored: there is no proxy
// in front of this server, and any client can set that header.
const getClientIp = (req) => {
    let ip = req.socket.remoteAddress || '';
    if (ip.startsWith('::ffff:')) ip = ip.slice(7);
    if (ip === '::1') ip = '127.0.0.1';
    return ip;
};

const findByToken = (settings, req) => {
    const token = req.get('x-auth-token');
    if (!token) return null;
    return settings.participants.find(p => p.token && p.token === token) || null;
};

// Fields everyone may see about a participant (no IP, no token).
const publicParticipant = ({ id, name, photo, is_admin }) => ({ id, name, photo, is_admin });

// Rejects the request unless it carries a valid token; sets req.user.
const requireUser = (req, res, next) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });
    const user = findByToken(settings, req);
    if (!user) return res.status(401).json({ error: "Not signed in" });
    req.user = user;
    next();
};

// API Endpoints
app.get('/api/status', (req, res) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });

    let participant = findByToken(settings, req);
    let token;
    if (!participant) {
        // Session recovery by IP. Participants created before tokens existed
        // get one here.
        participant = settings.participants.find(p => p.ip === getClientIp(req)) || null;
        if (participant) token = logic.ensureToken(participant.id);
    }

    const activeRound = settings.rounds.find(r => r.id === settings.service.active_round_id);

    res.json({
        service: settings.service,
        activeRound: activeRound || null,
        participants: settings.participants.map(publicParticipant),
        user: participant ? publicParticipant(participant) : null,
        ...(token ? { token } : {})
    });
});

app.get('/api/results', (req, res) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });

    res.json({
        categories: settings.categories,
        rounds: settings.rounds,
        participants: settings.participants.map(publicParticipant)
    });
});

app.post('/api/register', (req, res) => {
    const { name, photo } = req.body;
    if (!name) return res.status(400).json({ error: "Name is required" });

    try {
        const user = logic.registerUser(name, photo, getClientIp(req));
        res.json({ ...publicParticipant(user), token: user.token });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/start', requireUser, (req, res) => {
    const { action } = req.body;
    try {
        const service = logic.startService(req.user.id, action);
        res.json({ success: true, service });
    } catch (err) {
        if (err.message === 'EXISTING_ROUNDS') {
            return res.status(409).json({ error: "Existing rounds found", code: 'EXISTING_ROUNDS' });
        }
        res.status(403).json({ error: err.message });
    }
});

app.get('/api/categories', (req, res) => {
    const settings = logic.getSettings();
    res.json(settings.categories);
});

app.post('/api/categories', requireUser, (req, res) => {
    const { name, description } = req.body;
    try {
        const category = logic.addCategory(req.user.id, name, description);
        res.json(category);
    } catch (err) {
        res.status(403).json({ error: err.message });
    }
});

app.post('/api/vote', requireUser, (req, res) => {
    const { roundId, votedForId } = req.body;
    try {
        logic.vote(req.user.id, roundId, votedForId);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/reveal', requireUser, (req, res) => {
    try {
        const round = logic.revealRound(req.user.id);
        res.json(round);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/tie-breaker', requireUser, (req, res) => {
    try {
        const round = logic.startTieBreaker(req.user.id);
        res.json(round);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/next', requireUser, (req, res) => {
    try {
        const service = logic.nextRound(req.user.id);
        res.json(service);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/prev', requireUser, (req, res) => {
    try {
        const service = logic.prevRound(req.user.id);
        res.json(service);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

app.listen(PORT, '0.0.0.0', () => {
    const ip = getLocalIpAddress();
    console.log(`Server running on:`);
    console.log(`- Local:   http://localhost:${PORT}`);
    console.log(`- Network: http://${ip}:${PORT}`);
});
