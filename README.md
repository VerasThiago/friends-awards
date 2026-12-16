![Friends Awards Banner](assets/banner.png)

# Friends Awards

A real-time, interactive voting application for hosting your own awards ceremony with friends! 🏆

## ✨ Features

- **Real-time Voting**: Users can vote instantly from their own devices.
- **Live Admin Panel**: Control the flow of the awards, reveal winners, and manage categories.
- **TV Mode**: Admin view is optimized for big screens, hiding voting options and focusing on the show.
- **Dramatic Reveals**: Suspenseful roulette animations for revealing the winner.
- **Tie-Breaker Mode**: Automatically handles ties with a dedicated tie-breaker round.
- **Results Statistics**: Highlights the "Biggest Winner" and "Most Voted" participants at the end.
- **Responsive Design**: Works great on mobile and desktop.
- **Custom Categories**: Define your own fun categories with descriptions (e.g., "Best Dressed", "Most Likely to Succeed").
- **Host Computer**: The computer running the server is the host: it sets up the event and runs the show on the TV, without signing up, voting or being voted for.
- **Saved Results**: Each finished event is archived with its photos, ready for a retrospective.
- **Animated Retrospective**: Replay any past event (or any database file) as a slideshow for the TV.

## 🎥 Demo

<div align="center">

### 1. Cast Your Vote 🗳️
Choose your nominee for the current category.

<img src="assets/voting.gif" alt="voting" width="600" />

<br/><br/>

### 2. Watch the Reveal 🎰
Experience the suspense as the winner is chosen!

<img src="assets/reveal.gif" alt="reveal" width="600" />

<br/><br/>

### 3. Celebrate the Winners 🏆
See the final results and statistics.

<img src="assets/thanks.png" alt="thanks" width="600" />

</div>

## 🚀 Getting Started

Follow these instructions to get the project up and running on your local machine.

### Prerequisites

- [Node.js](https://nodejs.org/) (v14 or higher)
- [npm](https://www.npmjs.com/)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/VerasThiago/friends-awards.git
    cd friends-awards
    ```

2.  **Install Root Dependencies**:
    ```bash
    npm install
    ```

3.  **Install Frontend Dependencies**:
    ```bash
    cd src/frontend
    npm install
    cd ../..
    ```

### Running the Application

To start both the backend server and the frontend build process:

```bash
npm start
```

- **On the computer running the server**, open `http://localhost:3000`. This computer is the **host**: connect it to the TV, set the event name and categories in the Host Panel, and control the rounds. It never signs up or votes.
- **Friends join from their phones** on the same Wi-Fi at the network address shown in the terminal and on the host's screen (e.g. `http://192.168.1.20:3000`).
- At least 3 participants must join before the host can start.

### Saving Results and the Retrospective

When the host finishes the last category, the event is saved automatically to `src/api/archives/<date>_<event-name>/`: a `results.json` plus a `photos/` folder with copies of everyone's photos. After that, **Start a New Event** in the Host Panel clears the votes for next time (participants and categories are kept, so you can edit them).

Open `http://localhost:3000/retrospective` to replay a saved event as an animated slideshow: every award with its vote bars and winner, the highlights of the night, and the final standings. Keys: `→`/`←` to skip, `space` to pause, `F` for fullscreen, `Esc` to exit. You can also open any database file there directly. Only vote totals are shown, never who voted for whom.

To add an older database (e.g. last year's `settings.json`) to the saved events:

```bash
npm run import-db -- path/to/old_db.json --photos path/to/old/uploads
```

Photos are matched by file name; anyone whose photo can't be found gets an initials avatar. Run it again with the same `--id` to update that archive once you find the photos.

## ⚙️ Configuration

The application uses a JSON-based database located at `src/api/settings.json`.

For detailed configuration options, please refer to [CONFIGURATION.md](CONFIGURATION.md).

## 🛠️ Tech Stack

- **Frontend**: React, Vite
- **Backend**: Node.js, Express
- **Styling**: CSS Modules, Glassmorphism Design
- **Data**: JSON (File-based storage)

## 📄 License

This project is licensed under the ISC License.
