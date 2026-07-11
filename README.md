#  AeroHunter

AeroHunter is a browser-based aircraft spotting and fleet management game built using **React**, **Firebase**, and **Cloud Firestore**. Players can collect aircraft, complete missions, log aircraft sightings, participate in daily challenges, and track their progression through a persistent cloud-backed profile.

The project demonstrates full-stack web development, cloud authentication, state management, and modern frontend architecture.

---

##  Live Demo

**Application:** https://aerohunter.vercel.app/

---

##  Features

- ✈️ Aircraft collection and fleet management
- 🎯 Mission-based progression system
- 📖 Aircraft spotting log
- 🏆 Daily and weekly challenges
- 🧠 Daily aviation trivia
- 📈 XP, levels, achievements, and progression
- 🔒 Secure user authentication
- ☁️ Persistent cloud save/load across sessions
- 💾 Local caching for improved user experience
- 📱 Responsive web interface

---

##  Tech Stack

### Frontend
- React
- Vite
- JavaScript
- Tailwind CSS
- Framer Motion
- React Context API

### Backend & Cloud
- Firebase Authentication
- Cloud Firestore

### Deployment
- Vercel

---

## 📷 Screenshots

> Add screenshots or GIFs here.

Example:

```
/screenshots
    home.png
    missions.png
    hangar.png
    spotting.png
    profile.png
```

---

##  Project Architecture

```
src/
│
├── assets/              # Images and static resources
├── components/          # Reusable UI components
├── context/             # Global application state
├── data/                # Aircraft, missions and trivia datasets
├── pages/               # Application pages
├── services/            # Firebase integration and game logic
└── App.jsx
```

---
##  Authentication & Data Persistence

The application uses **Firebase Anonymous Authentication** together with **Cloud Firestore** to provide persistent player profiles.

Each authenticated player has an isolated cloud profile containing:

- Aircraft collection
- Mission progress
- Spotting history
- XP and player level
- Coins
- Achievements
- Daily and weekly challenge progress
- Trivia progress

Authentication sessions are automatically persisted, allowing users to continue where they left off after reopening the application.

---

##  Running Locally

### Prerequisites

- Node.js 18+
- npm
- Firebase project

### Installation

Clone the repository

```bash
git clone https://github.com/<your-username>/AeroHunter.git
```

Navigate to the project

```bash
cd AeroHunter
```

Install dependencies

```bash
npm install
```

Create a `.env` file using `.env.example` and configure your Firebase credentials.

Start the development server

```bash
npm run dev
```

The application will be available at

```
http://localhost:5173
```

---

##  Gameplay

Players can:

- Complete aviation missions
- Expand and manage their aircraft collection
- Log real-world aircraft sightings
- Earn XP and in-game currency
- Unlock new aircraft
- Complete daily and weekly challenges
- Answer aviation trivia
- Track long-term progression

---

##  Future Enhancements

- Multiplayer leaderboards
- Seasonal events and achievements
- Aircraft image uploads
- Enhanced player statistics
- Additional mission types
- Expanded aircraft database

---

##  License

This project was developed for educational purposes and as a personal software engineering project.
