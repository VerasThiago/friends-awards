#!/usr/bin/env node
// Saves an old database file (e.g. last year's settings.json) as an archive,
// so it shows up in the retrospective.
//
//   npm run import-db -- 2025_db.json [--photos <folder>]... [--id <archive id>]
//
// Photos are looked up by file name in each --photos folder, then in an
// "uploads" folder next to the database file, then in src/api/uploads.
// Participants whose photo can't be found get an initials avatar instead.
// Running it again with the same --id replaces that archive (e.g. after you
// find the missing photos).
const fs = require('fs');
const path = require('path');
const { saveArchive, UPLOADS_DIR } = require('./archive');

const args = process.argv.slice(2);
const photoDirs = [];
let id;
let dbFile;
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--photos') photoDirs.push(path.resolve(args[++i]));
    else if (args[i] === '--id') id = args[++i];
    else dbFile = args[i];
}

if (!dbFile) {
    console.error('Usage: npm run import-db -- <database.json> [--photos <folder>]... [--id <archive id>]');
    process.exit(1);
}

let db;
try {
    db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
} catch (err) {
    console.error(`Could not read ${dbFile}: ${err.message}`);
    process.exit(1);
}
for (const key of ['service', 'participants', 'categories', 'rounds']) {
    if (!db[key]) {
        console.error(`${dbFile} doesn't look like a Friends Awards database: "${key}" is missing.`);
        process.exit(1);
    }
}

photoDirs.push(path.join(path.dirname(path.resolve(dbFile)), 'uploads'), UPLOADS_DIR);
const { id: savedId, missingPhotos } = saveArchive(db, { id, photoDirs });

const people = db.participants.filter(p => !p.is_admin).length;
console.log(`Saved "${db.service.name}" (${people} participants, ${db.categories.length} categories) as archive: ${savedId}`);
if (missingPhotos.length) {
    console.log(`\nNo photo found for ${missingPhotos.length} of ${people} participants; they get an initials avatar:`);
    console.log(`  ${missingPhotos.join(', ')}`);
    console.log(`\nIf you have the photos, run again with: --photos <folder with the user-*.jpeg files> --id ${savedId}`);
}
