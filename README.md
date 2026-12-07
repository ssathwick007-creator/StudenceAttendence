# SMART FACE RECOGNITION ATTENDANCE SYSTEM

Production-ready Smart Face Recognition Attendance System for organizations and universities, featuring real facial biometric detection, 128-dimensional LBP+HOG feature extraction, cosine similarity matching, 1-second live attendance polling, authoritative server timestamp verification, SQLite file-based persistence, and multi-tenant organization isolation.

---

## Architecture Overview

```
                      USERS / STUDENTS / FACULTY
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
              Android App                  Web Browser
                    │                           │
                    └─────────────┬─────────────┘
                                  │
                                  ▼
                   React Native + Expo Router + NativeWind
                                  │
                                  ▼
                     Vercel (Frontend Hosting)
                                  │
                              HTTPS / REST
                                  │
                                  ▼
                Spring Boot Backend (Java 17/21 + Maven)
                                  │
                                  ▼
                 SQLite File Database (./data/smartattendance.db)
```

---

## Directory Structure

```
c:/CV/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/example/smartattendance/
│   │   │   │   ├── config/          # Security & Database Seeders
│   │   │   │   ├── controller/      # REST API Endpoints
│   │   │   │   ├── service/         # Business Logic Layer
│   │   │   │   ├── repository/      # Spring Data JPA Repositories
│   │   │   │   ├── entity/          # 15 Relational JPA Entities
│   │   │   │   ├── dto/             # API Data Transfer Objects
│   │   │   │   ├── security/        # JWT Authentication & Authorization Filters
│   │   │   │   ├── exception/       # Global Exception Handler & API Error Envelopes
│   │   │   │   ├── face/            # Pure Java Real Face CV Engine & Biometrics
│   │   │   │   ├── attendance/      # Sessions, 1s Live Polling, CSV/PDF Reports
│   │   │   │   └── util/
│   │   │   └── resources/
│   │   │       └── application.properties
│   ├── pom.xml
│   ├── render.yaml                  # Render Production Deployment Spec
│   └── .env.example
│
├── frontend/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (auth)/login.tsx
│   │   ├── (admin)/                 # Organization, Faculty, Students, Reports, Settings, Logs
│   │   ├── (faculty)/               # Live Scanner, 1s Polling, Face Enrollment, Reports
│   │   └── (student)/               # Overview, Calendar, Face ID Registration, History
│   ├── src/
│   │   ├── components/              # FaceCameraModal, Badge, StatCard, Card, Button, Header
│   │   ├── store/authContext.tsx    # Secure session & role routing
│   │   ├── api/client.ts            # Centralized Axios with JWT interceptor & auto-refresh
│   │   ├── lib/storage.ts           # Expo SecureStore with Web fallback
│   │   ├── types/index.ts           # Full TypeScript types
│   │   └── theme/colors.ts          # Present/Late/Absent status theme tokens
│   ├── app.json
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json                  # Vercel Deployment Spec
│   ├── .env
│   └── .env.example
│
├── .gitignore
└── README.md
```

---

## Seed Credentials (ABC University)

The backend auto-seeds development sample data on first run:

| Role | Email | Password | Identification # |
| :--- | :--- | :--- | :--- |
| **Organization Admin** | `admin@abc.edu` | `Password123!` | System Admin |
| **Faculty 001** | `faculty1@abc.edu` | `Password123!` | `FAC001` (Prof. Alan Turing) |
| **Faculty 002** | `faculty2@abc.edu` | `Password123!` | `FAC002` (Prof. Ada Lovelace) |
| **Faculty 003** | `faculty3@abc.edu` | `Password123!` | `FAC003` (Prof. Grace Hopper) |
| **Student 001** | `stu001@abc.edu` | `Password123!` | `STU001` (John Doe) |
| **Student 002** | `stu002@abc.edu` | `Password123!` | `STU002` (Jane Smith) |
| **Student 003** | `stu003@abc.edu` | `Password123!` | `STU003` (Bob Johnson) |
| **Student 004** | `stu004@abc.edu` | `Password123!` | `STU004` (Alice Williams) |
| **Student 005** | `stu005@abc.edu` | `Password123!` | `STU005` (Charlie Brown) |

*Note: In accordance with security specifications, no fake biometric embeddings are pre-seeded. Register your real face using the camera!*

---

## Real Biometric Face Recognition Workflow

1. **Camera Capture**: `FaceCameraModal` opens front camera with an oval alignment guide and real-time posture instructions.
2. **Quality & Lighting Validation**: Image luminance must be healthy (not pitch dark <20, not overexposed >245). Laplacian high-frequency gradient variance checks for blur.
3. **Single Face Verification**: YCbCr skin chrominance cluster segmentation and spatial peak analysis verify that **exactly one** person is in frame. Multiple faces or zero faces are automatically rejected.
4. **128-d Biometric Descriptor Extraction**: Multi-scale 4x4 spatial block LBP + 8-orientation HOG gradients produce a normalized 128-dimensional unit vector (`||v|| = 1.0`).
5. **Secure Storage**: Stored as serialized vector in `face_profiles`. Raw photos or embeddings are **never** returned to the frontend.
6. **Live Matching**: Dot-product cosine similarity compared against enrolled students. If similarity < `FACE_MATCH_THRESHOLD` (0.75), check-in is rejected.
7. **Authoritative Timestamping**: Server clock evaluates timestamp against session threshold:
   - Check-in before/at threshold -> **PRESENT** (Green)
   - Check-in after threshold -> **LATE** (Orange)
8. **Live 1-Second Polling**: Faculty screen polls `GET /api/attendance/sessions/{sessionId}/live` every 1000ms using TanStack Query, updating counts and student roster in real-time.

---

## Running the Application Locally

> Open **two terminals** inside the `CV-Capstone` root folder — one for the backend (`8080`) and one for the frontend (`8081`).

### 1. Spring Boot Backend (Port 8080)

**Development mode (recommended):**
```powershell
cd backend
mvn spring-boot:run
```

**Or build and run the JAR:**
```powershell
cd backend
mvn clean package -DskipTests
java -jar target/smart-attendance-backend-1.0.0.jar
```

**Run backend tests:**
```powershell
cd backend
mvn test
```

- Backend URL: `http://localhost:8080`
- Health Check: `GET http://localhost:8080/api/health` -> `{"status": "UP"}`
- SQLite database file (`backend/data/smartattendance.db`) is created and seeded automatically on startup.

---

### 2. React Native Expo Frontend (Port 8081)

Create `frontend/.env` (first time only):
```powershell
cd frontend
Copy-Item .env.example .env   # sets EXPO_PUBLIC_API_URL=http://localhost:8080/api
npm install
```

Start the frontend:
```powershell
cd frontend
npm run web        # Run web app in browser at http://localhost:8081
# npm start        # Start Expo DevTools (QR code for Expo Go)
# npm run android  # Launch on Android emulator/device
```

**Frontend verification & build commands:**
```powershell
cd frontend
npx tsc --noEmit   # TypeScript type check
npm run build:web  # Static web production bundle (expo export -p web -> dist/)
```

---

### 3. Seeded Demo Accounts (Open `http://localhost:8081`)

| Role | Email | Password |
| --- | --- | --- |
| **Organization Admin** | `admin@abc.edu` | `Password123!` |
| **Faculty** | `faculty1@abc.edu` | `Password123!` |
| **Student** | `stu001@abc.edu` | `Password123!` |

---

## SQLite Database Setup (Zero Configuration)
The backend uses a free, persistent local **SQLite** file database (`backend/data/smartattendance.db`) with zero external accounts or credentials needed:
1. Start the Spring Boot backend (`cd backend; mvn spring-boot:run`).
2. Hibernate (`ddl-auto=update`) automatically creates `backend/data/smartattendance.db` and all 15 tables, and `DatabaseSeeder` seeds the sample `ABC University` data on first run.
3. Optional: set `DATABASE_URL` in your environment if you want a custom SQLite file path.
4. To inspect the database visually, open `backend/data/smartattendance.db` in **DB Browser for SQLite** (`Browse Data` tab), or run in PowerShell:
   ```powershell
   python -c "import sqlite3; c=sqlite3.connect('backend/data/smartattendance.db'); print([r[0] for r in c.execute(\"SELECT name FROM sqlite_master WHERE type='table'\")])"
   ```

---

## Production Deployment

### 1. Deploy Cloud Backend to Render (Free Docker Service)
The repository includes root `render.yaml` and `backend/Dockerfile` pre-configured for Render:
1. Push your latest code to GitHub.
2. Open [Render](https://render.com) → **New +** → **Blueprint** (or **Web Service** with **Docker** runtime and Root Directory `backend`).
3. Render automatically builds `backend/Dockerfile` (`smart-attendance-backend`), starts on `$PORT`, and configures `/api/health`.
4. Copy your live Render URL once deployed (e.g. `https://smart-attendance-backend.onrender.com`).

> *Note:* On Render's free plan, local container disk resets if the service sleeps/redeploys, so SQLite re-seeds `ABC University` automatically on wake-up.

### 2. Build Android Mobile APK (Expo EAS)
`frontend/eas.json` is configured with a `preview` APK profile:
1. Update `EXPO_PUBLIC_API_URL` inside `frontend/eas.json` (`build.preview.env`) with your Render backend URL:
   ```json
   "EXPO_PUBLIC_API_URL": "https://<your-render-backend-url>/api"
   ```
2. Install EAS CLI and log in with your free Expo account:
   ```powershell
   npm install -g eas-cli
   eas login
   ```
3. Build the installable Android APK:
   ```powershell
   cd frontend
   eas init          # first time only, links your Expo account
   npm run apk       # runs: eas build -p android --profile preview
   ```
4. Once the cloud build finishes, open the QR code / download link on your Android phone to install the APK.

### 3. Frontend Web to Vercel (Optional)
1. In `frontend/.env.production` or Vercel dashboard:
   - `EXPO_PUBLIC_API_URL=https://<your-render-backend-url>/api`
2. Deploy directly via Vercel with configuration from `frontend/vercel.json`.
