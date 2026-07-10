# 🚀 Startup Stimulator

Startup Stimulator is a real-time, role-based startup simulation and evaluation platform. It enables founders, employees, and judges to participate in realistic startup scenarios, evaluate pitch decks, take interactive skill assessments, and review metrics in real-time.

---

## 🌟 Key Features

- **🎭 Multi-Role Dashboards**: Custom interfaces tailored to different organizational roles:
  - **CEO Dashboard**: Strategic oversight, company metrics, valuation, and executive decision-making.
  - **Judge Dashboard**: Score pitches, review submissions, and provide real-time evaluation feedback.
  - **Employee Dashboard**: Task management, operational progress, and skill tracking.
  - **Admin Dashboard**: Global control over simulator sessions, users, and game-state initialization.
- **🎙️ Live Pitch Simulator**: Real-time pitch platform utilizing WebSockets/Socket.io for low-latency communication and interaction during startup pitches.
- **📊 Interactive Metrics & Radar Charts**: Visual breakdowns of startup progress, performance indicators, and skill matrix evaluations using Recharts.
- **📝 Interactive Quizzes**: Assessment modules to test and refine startup, business, and operational knowledge.
- **🔐 Secure Authentication**: Integrated role-based authentication and profile management system.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, React 19, TypeScript)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) & CSS Variables
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Charts**: [Recharts](https://recharts.org/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Sockets**: [Socket.io-client](https://socket.io/docs/v4/client-api/)

### Backend
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.10+)
- **ORM & Database**: [SQLAlchemy](https://www.sqlalchemy.org/) with [SQLite](https://www.sqlite.org/) (`runway.db` local datastore)
- **Real-Time Communication**: [Python-SocketIO](https://python-socketio.readthedocs.io/) & [WebSockets](https://websockets.readthedocs.io/)
- **Security**: JWT tokens via `python-jose`, hashing via `passlib[bcrypt]`, role checks, and validation.

---

## 📁 Repository Structure

```
Startup_stimulator/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── auth.py           # Authentication and JWT utilities
│   │   ├── database.py       # SQLAlchemy engine and session setup
│   │   ├── main.py           # API route handlers and server configuration
│   │   ├── models.py         # DB Models (User, Company, Evaluation, etc.)
│   │   ├── seed.py           # Database seeder scripts
│   │   └── socket_manager.py # Socket.io real-time connection handlers
│   ├── requirements.txt      # Python dependencies
│   └── __init__.py
├── frontend/                 # Next.js Application
│   ├── src/
│   │   ├── app/              # Next.js App Router (pages & layouts)
│   │   │   ├── auth/         # Login, Register & Forgot Password
│   │   │   ├── dashboard/    # Role-based dashboards (admin, ceo, employee, judge)
│   │   │   ├── live/         # Real-time pitch simulation interface
│   │   │   ├── profile/      # User & Company profiles
│   │   │   └── quiz/         # Assessment / Quiz modules
│   │   ├── components/       # Shared UI components (Charts, Buttons, etc.)
│   │   ├── lib/              # Utility libraries (audio, socket configuration)
│   │   └── store/            # Global state store (Zustand)
│   ├── package.json          # Node dependencies and npm scripts
│   └── tsconfig.json         # TypeScript configuration
├── runway.db                 # Local SQLite database (git-ignored)
└── .gitignore                # Global git-ignore rules
```

---

## 🚀 Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x or later)
- [Python](https://www.python.org/) (v3.10 or later)

---

### 1. Backend Setup (FastAPI)

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment:**
   - **Windows:**
     ```bash
     python -m venv venv
     .\venv\Scripts\activate
     ```
   - **macOS/Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Seed the database (Optional):**
   ```bash
   python -m app.seed
   ```

5. **Start the FastAPI Dev Server:**
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *The backend documentation will be accessible at: `http://localhost:8000/docs`*

---

### 2. Frontend Setup (Next.js)

1. **Navigate to the frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install Node dependencies:**
   ```bash
   npm install
   ```

3. **Start the Next.js Dev Server:**
   ```bash
   npm run dev
   ```
   *Open `http://localhost:3000` in your browser to view the application.*

---

## 🔒 Environment Configuration

You can configure both the backend and frontend configurations by setting up `.env` files in their respective folders.

#### Backend (`backend/.env`):
```ini
DATABASE_URL=sqlite:///../runway.db
SECRET_KEY=your_super_secret_jwt_key
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

#### Frontend (`frontend/.env.local`):
```ini
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=http://localhost:8000
```
