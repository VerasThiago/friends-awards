const express = require('express');
const os = require('os');
const bodyParser = require('body-parser');
const path = require('path');
const logic = require('./logic');
const archive = require('./archive');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(bodyParser.json({ limit: '50mb' })); // Increase limit for images

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.use('/uploads', express.static(archive.UPLOADS_DIR));

// ---- Identity ----
//
// The host is whoever uses the app on the computer that runs this server
// (requests from localhost). The host runs the show on the TV: it sets up the
// event and controls the rounds, but never signs up, votes or gets voted for.
//
// Friends join from their phones through the network address. Each gets a
// secret token at sign-up; the browser keeps it and sends it in the
// X-Auth-Token header. The client IP is only a fallback that lets a phone that
// lost its token recover its session. X-Forwarded-For is ignored: there is no
// proxy in front of this server, and any client can set that header.
const getClientIp = (req) => {
    let ip = req.socket.remoteAddress || '';
    if (ip.startsWith('::ffff:')) ip = ip.slice(7);
    if (ip === '::1') ip = '127.0.0.1';
    return ip;
};

const isHostRequest = (req) => getClientIp(req) === '127.0.0.1';

const HOST_USER = { id: 'host', name: 'Host', photo: null, is_admin: true, is_host: true };

const findByToken = (settings, req) => {
    const token = req.get('x-auth-token');
    if (!token) return null;
    return settings.participants.find(p => p.token && p.token === token) || null;
};

// Fields everyone may see about a participant (no IP, no token).
const publicParticipant = ({ id, name, photo, is_admin }) => ({ id, name, photo, is_admin });

// The host computer trusts every request from localhost, so make sure a web
// page open in the host's browser can't send requests here from another site.
app.use('/api', (req, res, next) => {
    const origin = req.get('origin');
    if (req.method !== 'GET' && origin) {
        let originHost;
        try { originHost = new URL(origin).host; } catch { originHost = null; }
        if (originHost !== req.get('host')) return res.status(403).json({ error: "Cross-site request refused" });
    }
    next();
});

// Sets req.user to the signed-in participant; rejects anyone else.
const requireParticipant = (req, res, next) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });
    const user = findByToken(settings, req);
    if (!user) return res.status(401).json({ error: isHostRequest(req) ? "The host computer doesn't vote" : "Not signed in" });
    req.user = user;
    next();
};

// Lets the host through. Participants marked is_admin in older databases
// (before the host role existed) may still run the show from their phone.
const requireHost = (req, res, next) => {
    if (isHostRequest(req)) return next();
    const settings = logic.getSettings();
    const user = settings && findByToken(settings, req);
    if (user && user.is_admin) return next();
    res.status(403).json({ error: "Only the host can do this" });
};

// Wraps a handler so a thrown error becomes a JSON error response.
const handle = (fn, status = 400) => (req, res) => {
    try {
        res.json(fn(req));
    } catch (err) {
        res.status(status).json({ error: err.message });
    }
};

// ---- API ----

app.get('/api/status', (req, res) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });

    let user = null;
    let token;
    let joinUrl;
    if (isHostRequest(req)) {
        user = HOST_USER;
        joinUrl = `http://${getLocalIpAddress()}:${PORT}`;
    } else {
        let participant = findByToken(settings, req);
        if (!participant) {
            // Session recovery by IP. Participants created before tokens
            // existed get one here.
            participant = settings.participants.find(p => p.ip === getClientIp(req)) || null;
            if (participant) token = logic.ensureToken(participant.id);
        }
        if (participant) user = publicParticipant(participant);
    }

    const activeRound = settings.rounds.find(r => r.id === settings.service.active_round_id);

    res.json({
        service: settings.service,
        activeRound: activeRound || null,
        participants: settings.participants.map(publicParticipant),
        user,
        ...(token ? { token } : {}),
        ...(joinUrl ? { joinUrl } : {})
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
    if (!name || !name.trim()) return res.status(400).json({ error: "Name is required" });
    if (isHostRequest(req)) {
        return res.status(400).json({ error: "This computer is the host. Friends join from their phones." });
    }

    try {
        const user = logic.registerUser(name.trim(), photo, getClientIp(req));
        res.json({ ...publicParticipant(user), token: user.token });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/categories', (req, res) => {
    const settings = logic.getSettings();
    if (!settings) return res.status(500).json({ error: "Failed to load settings" });
    res.json(settings.categories);
});

// Setup (host)
app.post('/api/event', requireHost, handle(req => logic.setEventDetails(req.body.name, req.body.description)));
app.post('/api/categories', requireHost, handle(req => logic.addCategory(req.body.name, req.body.description)));
app.post('/api/categories/:id/delete', requireHost, handle(req => logic.removeCategory(req.params.id)));
app.post('/api/categories/:id/move', requireHost, handle(req => logic.moveCategory(req.params.id, req.body.direction)));
app.post('/api/participants/:id/delete', requireHost, handle(req => ({ success: logic.removeParticipant(req.params.id) })));

// Flow (host)
app.post('/api/start', requireHost, (req, res) => {
    try {
        const service = logic.startService(req.body.action);
        res.json({ success: true, service });
    } catch (err) {
        if (err.message === 'EXISTING_ROUNDS') {
            return res.status(409).json({ error: "Existing rounds found", code: 'EXISTING_ROUNDS' });
        }
        res.status(400).json({ error: err.message });
    }
});
app.post('/api/reveal', requireHost, handle(() => logic.revealRound()));
app.post('/api/tie-breaker', requireHost, handle(() => logic.startTieBreaker()));
app.post('/api/next', requireHost, handle(() => logic.nextRound()));
app.post('/api/prev', requireHost, handle(() => logic.prevRound()));
app.post('/api/new-event', requireHost, handle(() => logic.newEvent()));

// Voting (participants)
app.post('/api/vote', requireParticipant, handle(req => {
    logic.vote(req.user.id, req.body.roundId, req.body.votedForId);
    return { success: true };
}));

// Retrospective: saved events
app.get('/api/archives', (req, res) => res.json(archive.listArchives()));
app.get('/api/archives/:id', (req, res) => {
    const data = archive.getArchiveForViewing(req.params.id);
    if (!data) return res.status(404).json({ error: "Archive not found" });
    res.json(data);
});
app.get('/archive-photos/:id/:file', (req, res) => {
    const file = archive.photoFile(req.params.id, req.params.file);
    if (!file) return res.status(404).end();
    res.sendFile(file);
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
    console.log(`- Host (open on this computer, for the TV): http://localhost:${PORT}`);
    console.log(`- Friends join from their phones at:        http://${ip}:${PORT}`);
});
