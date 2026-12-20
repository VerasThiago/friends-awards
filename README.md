<div align="center">

<img src="assets/banner.jpg" alt="Friends Awards: everyone votes from their phone, the TV opens the envelope" width="100%" />

# Friends Awards

### Your friends. Your categories. One unforgettable night.

**A red-carpet awards show you host from your living room.** Guests vote on their phones, the TV opens the envelope, and the whole room holds its breath.

No accounts · No app to install · No cloud · Just one computer, one TV and one Wi-Fi

[**Get started in 2 minutes**](#-get-started-in-2-minutes) · [See the show](#-the-show) · [Relive it next year](#%EF%B8%8F-the-retrospective)

</div>

---

<div align="center">

<img src="assets/curtains.webp" alt="Velvet curtains part to reveal the stage" width="760" />

<sub><i>Every screen opens like opening night.</i></sub>

</div>

## 🎬 The show

### 1. Walk the red carpet

Friends open the address shown on the TV, type their name and add a photo for their press pass. Flashbulbs pop. The carpet rolls out. They're on the guest list.

<p align="center"><img src="assets/signup.webp" alt="A guest signs up with a name and a press-pass photo" width="300" /></p>

### 2. Cast your vote

Each category lands on every phone at once. Tap your nominee and a gold seal stamps your ballot. Changed your mind? Tap someone else; nothing is final until the envelope opens.

<p align="center"><img src="assets/ballot.webp" alt="A guest picks a nominee and a gold seal stamps the ballot" width="300" /></p>

### 3. The room fills up

On the TV, a marquee bulb lights for every ballot that comes in. Nobody sees who voted for whom. When the last bulb glows, the envelope is ready.

<p align="center"><img src="assets/bulbs.webp" alt="The TV lights one bulb per ballot until everyone has voted" width="760" /></p>

### 4. And the award goes to...

The host opens the envelope. It trembles, tears open, a film reel spins through every nominee... and lands. Spotlight. Gold confetti. The winner's name, letter by letter.

<p align="center"><img src="assets/reveal.webp" alt="The envelope opens, a film reel spins, and the winner is revealed under a spotlight with confetti" width="760" /></p>

### 5. Too close to call

A tie gets its own moment. The tied nominees go head to head in a tie-breaker, and the room votes again.

<p align="center"><img src="assets/tie.jpg" alt="It's a tie! The tied nominees and a tie-breaker button" width="760" /></p>

### 6. The Hall of Fame

When the last envelope is opened, every phone becomes a Hall of Fame: the biggest winner, the most voted, and each winner's plaque flipping over one by one.

<p align="center"><img src="assets/hall-of-fame.webp" alt="Gold plaques flip over to show each category's winner" width="300" /></p>

## 🎞️ The retrospective

Every show is saved automatically, photos included. Next year, before the new awards begin, put last year on the big screen: an animated film of the whole night, with the vote bars, every envelope opening again, the highlights (biggest landslide, closest race, so close every time) and a gold, silver and bronze podium.

<p align="center">
  <img src="assets/retro-award.webp" alt="The retrospective replays each award with its vote bars and envelope" width="760" />
  <br/><br/>
  <img src="assets/retro-podium.webp" alt="The retrospective ends with a podium and plaques for everyone" width="760" />
</p>

Only vote totals are ever shown, never who voted for whom. Have a database file from a show before this feature existed? [Import it](#saving-results-and-the-retrospective) and it plays too.

## 🎩 Backstage

The computer running the app is the **host**. It sits by the TV and runs the show; it never votes and is never on the ballot. Name your event, write your categories, watch your guests arrive, and raise the curtain.

<p align="center"><img src="assets/host-panel.jpg" alt="The Host Panel: event details, categories and the guest list" width="760" /></p>

## ✨ Everything in the box

| | |
|---|---|
| 📱 **Phones are the ballots** | Guests join from their phone's browser on your Wi-Fi. Nothing to install. |
| 📺 **The TV is the stage** | The host computer shows the bulbs, the envelope and the winner, made for a big screen. |
| 🎭 **Your categories** | "Ghost of the Year", "Main Character Energy", anything you like, each with a description. |
| 🔒 **Secret ballots** | Votes stay hidden until the envelope opens. One guest, one vote per category. |
| 🤝 **Tie-breakers** | Ties are caught automatically and settled with a runoff. |
| 🏆 **Hall of Fame** | The biggest winner, the most voted and every category's winner at the end of the night. |
| 💾 **Nothing is lost** | Each finished show is archived with its photos, and saves survive a crash. |
| 🎞️ **Animated retrospective** | Replay any past show as a full-screen film, with keyboard controls. |
| 🌙 **Easy on every eye** | Respects your device's "reduce motion" setting. |

## 🚀 Get started in 2 minutes

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
git clone https://github.com/VerasThiago/friends-awards.git
cd friends-awards
npm install
cd src/frontend && npm install && cd ../..
npm start
```

That's it. Now:

1. **On the computer running the app**, open `http://localhost:3000` and connect it to the TV. This is the host: it sets up the event and runs the show. Use `localhost` here, not the network address.
2. **Your friends** join the same Wi-Fi and open the address shown on the TV and in the terminal (something like `http://192.168.1.20:3000`).
3. Once at least 3 friends have arrived, press **Raise the Curtain**.

To use a different port, run `PORT=8080 npm start`.

### Saving results and the retrospective

When the host finishes the last category, the show is saved to `src/api/archives/<date>_<event-name>/`: a `results.json` plus a `photos/` folder. Then **Start a New Event** in the Host Panel clears the votes for next time (guests and categories are kept, so you can edit them).

Open `http://localhost:3000/retrospective` to pick a saved show, or open any database file directly. Keys: `→`/`←` to skip, `space` to pause, `F` for full screen, `Esc` to exit.

To add an older database (for example last year's `settings.json`) to the saved shows:

```bash
npm run import-db -- path/to/old_db.json --photos path/to/old/uploads
```

Photos are matched by file name; anyone whose photo can't be found gets an initials avatar. Run it again with the same `--id` to update that archive once you find the photos.

## ⚙️ Configuration

The live show is stored in a JSON file at `src/api/settings.json`. See [CONFIGURATION.md](CONFIGURATION.md) for every option.

## 🛠️ Built with

- **Frontend:** React 19, React Router, Vite
- **Backend:** Node.js, Express
- **Look:** hand-written CSS animations, Cinzel and Inter fonts, drawn SVG icons
- **Data:** a single JSON file, written safely and archived after every show

<sub>The guests in these screenshots are made up, and so are their portraits.</sub>

## 📄 License

ISC. Now go throw a great party.
