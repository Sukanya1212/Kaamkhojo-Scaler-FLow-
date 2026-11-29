# 🔨 KaamKhojo (काम खोजो)
### Voice-First Job Marketplace for Blue-Collar & Daily-Wage Workers

> **Round 2 Prototype Build** · Built for seamless one-command launch via Docker.

---

## ⚡ Quick Start (One Command)

The entire application (Frontend + Backend API) can be started with a single Docker command:

```bash
docker compose up --build
```
*(or `docker-compose up --build`)*

### 🌐 Open in Browser
- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔑 Zero Secret Key Guarantee

This prototype **starts and works immediately without any secret keys** (no OpenAI key, no Google Cloud key, no AWS credentials):
1. **Voice Input & Recognition**: Uses browser-native **Web Speech API** (`webkitSpeechRecognition` / `SpeechRecognition`), running 100% locally in Chrome/Edge.
2. **Natural Language Intent Parsing**: Powered by our rule-based Hinglish/Hindi intent extractor (`src/services/intentService.js`), requiring no external LLM API keys.
3. **Resilient Database**: The backend includes dual-mode data persistence. If no MongoDB Atlas URI is provided in environment variables, it automatically boots up using our in-memory data store with verified seed jobs.
4. **Starts Without `.env`**: The application starts cleanly without needing any `.env` file created.

---

## 🚀 Running Without Docker (Manual Local Setup)

If you prefer running without Docker:

### 1. Start the Backend API
```bash
cd server
npm install
npm start
```
*Backend runs on `http://localhost:5000`*

### 2. Start the Frontend Application
```bash
# In the project root directory
npm install
npm run dev
```
*Frontend runs on `http://localhost:3000`*

---

## 💡 What Does KaamKhojo Do?

Millions of blue-collar workers (masons, carpenters, plumbers, painters, helpers) in India face high friction with text-heavy digital job platforms. **KaamKhojo** solves this through a voice-first interface:

1. **🎙️ Voice-First Worker Search**:
   - Tap the mic and speak naturally in Hindi or Hinglish:
     - *"Mujhe Kalyanpur me rajmistri ka kaam chahiye"* (Find mason jobs in Kalyanpur)
     - *"800 rupaye daily wage"* (Filter by wage)
     - *"Pass me painter ka kaam dikhao"* (Radius search)
2. **⚡ 1-Click Voice Job Application**:
   - Workers record voice applications or connect directly via quick calling.
3. **🏗️ Contractor Portal**:
   - Contractors switch to the Contractor mode with a single toggle.
   - Post multi-worker requirements via voice: *"Mujhe 3 rajmistri aur 2 labour chahiye Swaroop Nagar me kal se"*.
   - Review incoming applications and worker profiles.
4. **📍 Proximity & Wage Matching**:
   - Real-time radius calculation, verified badges, and transparent daily cash payment tracking.

---

## 📂 Project Structure

```text
kaamkhojo/
├── docker-compose.yml       # Single-command Docker orchestration
├── Dockerfile               # Frontend React/Vite Dockerfile (Port 3000)
├── .dockerignore            # Build optimization ignore rules
├── .env.example             # Environment variable placeholder template
├── package.json             # Frontend dependencies & scripts
├── vite.config.js           # Vite config (configured for host 0.0.0.0:3000)
│
├── server/
│   ├── Dockerfile           # Backend Node.js/Express Dockerfile (Port 5000)
│   ├── package.json         # Backend dependencies
│   ├── server.js            # Express API with dual MongoDB / in-memory store
│   ├── seed.js              # Database seed script for MongoDB Atlas
│   └── models/              # Mongoose schemas (Job, Application, Profile)
│
└── src/
    ├── components/          # UI components (Header, VoiceModal, JobCard, etc.)
    ├── pages/               # Views (Home, ContractorDashboard, VoiceJobCreation, etc.)
    ├── services/            # Intent parsing, voice recognition, job API client
    └── data/                # Sample jobs repository for offline resilience
```

---

## 📊 Code Metrics
- Over **8,300+ lines** of original application logic, components, voice parsing, and backend services written during the hackathon.
