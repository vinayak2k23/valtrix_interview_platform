# ⚡ Valtrix Interview Platform

An AI-powered coding interview platform with a LeetCode-style interface, live proctoring, and intelligent code evaluation — built with **LangChain**, **Groq API**, and **FastAPI**.

---

## ✨ Features

- 🤖 **AI-Generated Questions** — Unique coding problems generated via Groq LLM (LLaMA 3 70B), tailored by difficulty and topic
- 🖥️ **Monaco Code Editor** — VS Code-grade editor with syntax highlighting for Python & JavaScript
- 📊 **AI Code Evaluation** — Submit code and receive detailed feedback: correctness score, time/space complexity, bug detection, and improvement suggestions
- 📷 **Live Proctoring** — Camera monitoring with face-out-of-frame detection (face-api.js) and tab-switch tracking
- ⚠️ **Anti-Cheat System** — Real-time violation counters, warning banners, and a suspicion-level report included in results

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python, FastAPI, Uvicorn |
| **AI/LLM** | LangChain, Groq API (LLaMA 3 70B) |
| **Frontend** | HTML, CSS, JavaScript |
| **Code Editor** | Monaco Editor (VS Code engine) |
| **Face Detection** | face-api.js (TinyFaceDetector) |
| **Proctoring** | Page Visibility API, MediaDevices API |

---

## 📁 Project Structure

```
valtrix_interview_platform/
├── backend/
│   ├── app.py                 # FastAPI server & API routes
│   ├── config.py              # Application settings
│   ├── question_generator.py  # AI question generation (LangChain + Groq)
│   ├── code_evaluator.py      # AI code evaluation
│   ├── prompts.py             # LLM prompt templates
│   ├── requirements.txt       # Python dependencies
│   ├── .env.example           # Environment variable template
│   └── .env                   # Your API keys (not committed)
│
├── frontend/
│   ├── index.html             # Main HTML page
│   ├── styles.css             # Premium dark theme styles
│   ├── app.js                 # Application logic
│   ├── editor.js              # Monaco Editor setup
│   └── proctor.js             # Proctoring module (camera + face + tab)
│
├── .gitignore
└── README.md
```

---

## 🚀 How to Run

### Prerequisites

- **Python 3.10+** installed
- A **Groq API key** — get one free at [console.groq.com](https://console.groq.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/vinayak2k23/valtrix_interview_platform.git
cd valtrix_interview_platform
```

### 2. Set Up the Backend

```bash
# Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

# Install dependencies
cd backend
pip install -r requirements.txt
```

### 3. Configure Environment Variables

```bash
# Copy the example file
cp .env.example .env

# Edit .env and add your Groq API key
# GROQ_API_KEY=your_actual_groq_api_key_here
```

### 4. Start the Backend Server

```bash
# From the backend/ directory
python app.py
```

The API will start at `http://localhost:8000`. You should see:
```
✓ Configuration validated successfully
✓ Using model: llama3-70b-8192
INFO: Uvicorn running on http://0.0.0.0:8000
```

### 5. Start the Frontend Server

Open a **new terminal** and run:

```bash
cd frontend
python -m http.server 5500
```

### 6. Open the App

Navigate to **[http://localhost:5500](http://localhost:5500)** in your browser.

> ⚠️ **Important:** Use `http://` not `https://`. The Python HTTP server does not support SSL.

---

## 🎯 How to Use

1. **Select difficulty** (Easy / Medium / Hard) and **topic** (Arrays, Trees, DP, etc.)
2. Click **"Generate Question"** — a unique AI-generated coding problem appears
3. The **proctoring system** activates automatically:
   - 📷 Camera preview appears (bottom-right)
   - 🛡️ Anti-cheat badge shows in the header
4. **Write your solution** in the Monaco Editor
5. Click **"Submit Solution"** — AI evaluates your code and provides:
   - ✅ Test case results (passed/failed)
   - 📈 Overall score (0-100)
   - 🧠 AI feedback (complexity analysis, bugs, suggestions)
   - 🛡️ Proctoring report (tab switches, face-out events, suspicion level)

---

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check |
| `POST` | `/api/generate-question` | Generate a coding question |
| `POST` | `/api/submit-code` | Submit code for AI evaluation |
| `GET`  | `/api/question/{id}` | Get a cached question |
| `GET`  | `/api/topics` | List available topics |
| `GET`  | `/api/difficulties` | List difficulty levels |

---

## 📝 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | *(required)* | Your Groq API key |
| `MODEL_NAME` | `llama3-70b-8192` | Groq model to use |
| `ENVIRONMENT` | `development` | `development` enables hot-reload |

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
