// Saved events ("archives"), used by the retrospective.
//
// Each archive is a folder under src/api/archives/<id>/ holding results.json
// (the event's database: service, participants, categories, rounds) and a
// photos/ folder with copies of the participants' photos, so an archive keeps
// working after the live database and uploads are reset.
const fs = require('fs');
const path = require('path');

const ARCHIVES_DIR = path.join(__dirname, 'archives');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

// Writes JSON through a temporary file and a rename, so a crash mid-write
// never leaves a half-written file behind.
const writeJsonAtomic = (file, data) => {
    const tmp = `${file}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, file);
};

const slugify = (text) => (text || 'event')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'event';

// When the event took place: when it finished, or else when its last round was
// created (round ids are creation timestamps in milliseconds).
const eventDate = (db) => {
    if (db.service && db.service.finished_at) return db.service.finished_at;
    const times = (db.rounds || []).map(r => Number(r.id)).filter(n => n > 1e12);
    return new Date(times.length ? Math.max(...times) : Date.now()).toISOString();
};

// Finds a participant's photo file by its file name in any of the folders.
const findPhoto = (photo, dirs) => {
    if (!photo) return null;
    const base = path.basename(photo);
    for (const dir of dirs) {
        const file = path.join(dir, base);
        if (fs.existsSync(file)) return file;
    }
    return null;
};

const uniqueId = (base) => {
    let id = base;
    for (let n = 2; fs.existsSync(path.join(ARCHIVES_DIR, id)); n++) id = `${base}-${n}`;
    return id;
};

// Saves db as an archive. Pass id to overwrite an existing archive (the live
// event re-saves into the same one if the host goes back and finishes again).
// Returns { id, missingPhotos: [participant names] }.
const saveArchive = (db, { id, photoDirs = [UPLOADS_DIR] } = {}) => {
    const date = eventDate(db);
    if (!id || !SAFE_NAME.test(id)) {
        const d = new Date(date);
        const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        id = uniqueId(`${day}_${slugify(db.service && db.service.name)}`);
    }

    const dir = path.join(ARCHIVES_DIR, id);
    const photosDir = path.join(dir, 'photos');
    fs.mkdirSync(photosDir, { recursive: true });

    const missingPhotos = [];
    const participants = (db.participants || []).map(p => {
        const { ip, token, ...rest } = p; // never keep addresses or secrets in an archive
        const source = findPhoto(p.photo, photoDirs);
        let photo = null;
        if (source) {
            const base = path.basename(source);
            fs.copyFileSync(source, path.join(photosDir, base));
            photo = `photos/${base}`;
        } else if (p.photo && !p.is_admin) {
            missingPhotos.push(String(p.name).trim());
        }
        return { ...rest, photo };
    });

    writeJsonAtomic(path.join(dir, 'results.json'), {
        format: 'friends-awards-archive',
        version: 1,
        id,
        archived_at: new Date().toISOString(),
        event_date: date,
        service: { ...db.service },
        participants,
        categories: db.categories || [],
        rounds: db.rounds || [],
    });
    return { id, missingPhotos };
};

const readArchive = (id) => {
    if (!SAFE_NAME.test(id)) return null;
    try {
        return JSON.parse(fs.readFileSync(path.join(ARCHIVES_DIR, id, 'results.json'), 'utf8'));
    } catch {
        return null;
    }
};

const listArchives = () => {
    if (!fs.existsSync(ARCHIVES_DIR)) return [];
    return fs.readdirSync(ARCHIVES_DIR)
        .map(readArchive)
        .filter(Boolean)
        .map(a => ({
            id: a.id,
            name: a.service && a.service.name,
            event_date: a.event_date,
            participants: a.participants.filter(p => !p.is_admin).length,
            categories: a.categories.length,
        }))
        .sort((a, b) => String(b.event_date).localeCompare(String(a.event_date)));
};

// The archive as the retrospective needs it: photo paths become URLs, and
// votes lose their voterId, so nobody can see who voted for whom.
const getArchiveForViewing = (id) => {
    const archive = readArchive(id);
    if (!archive) return null;
    const anonymous = (votes) => (votes || []).map(v => ({ votedForId: v.votedForId }));
    return {
        ...archive,
        participants: archive.participants.map(p => ({
            ...p,
            photo: p.photo ? `/archive-photos/${encodeURIComponent(id)}/${encodeURIComponent(path.basename(p.photo))}` : null,
        })),
        rounds: archive.rounds.map(r => ({ ...r, votes: anonymous(r.votes), tie_break_votes: anonymous(r.tie_break_votes) })),
    };
};

const photoFile = (id, file) => {
    if (!SAFE_NAME.test(id) || !SAFE_NAME.test(file)) return null;
    const full = path.join(ARCHIVES_DIR, id, 'photos', file);
    return fs.existsSync(full) ? full : null;
};

module.exports = { ARCHIVES_DIR, UPLOADS_DIR, writeJsonAtomic, saveArchive, listArchives, getArchiveForViewing, photoFile };
