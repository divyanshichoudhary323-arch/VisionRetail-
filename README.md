# VisionRetail – AI-Powered Visual Assistant for Visually Impaired Shoppers

VisionRetail is a modern, accessible, and privacy-first visual assistant designed specifically to empower blind and visually impaired individuals to shop independently and experience freedom.

---

## 🎨 6-Color High-Contrast Design Palette

The interface adheres strictly to an accessible, high-contrast 6-color design system exceeding WCAG 2.1 AA/AAA contrast guidelines:

| Color | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Jet Black** | `#0B0B0F` | Main application background |
| **Royal Amethyst** | `#6C3B9B` | Primary action buttons and core highlights |
| **Electric Cyan** | `#00E5FF` | Interactive focus rings, links, and key alerts |
| **Ice Silver** | `#DCE3EA` | Primary typography and elevated light surfaces |
| **Deep Aubergine** | `#321A3D` | Content cards, dialogs, and secondary background |
| **Marigold** | `#FFC247` | Warnings, allergens, and critical notifications |

---

## 🛠️ Technology Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide React icons, Framer Motion
- **Backend:** Python 3.14+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy ORM
- **Database:** PostgreSQL (with SQLite zero-config local development fallback)
- **AI Integration Layer (Modular Adapters):**
  - Product Detection (YOLO / VLM)
  - OCR Smart Label Reader (Ingredients, expiry dates, nutrition)
  - Vision Language Models (Visual context & spatial scene understanding)
  - Speech-to-Text & Text-to-Speech (English & Hindi voice assistance)
- **Accessibility:** WCAG 2.1 AAA focus rings, ARIA live regions (`LiveAnnouncer`), skip navigation links, and screen-reader compatibility.

---

## 📁 Repository Structure

```text
visionRetail/
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/
│   │   │   │   └── health.py       # Health check & system diagnostics
│   │   │   └── router.py           # API v1 route aggregator
│   │   ├── core/
│   │   │   ├── config.py           # Pydantic environment settings
│   │   │   └── database.py         # SQLAlchemy ORM engine & session
│   │   ├── schemas/
│   │   │   └── health.py           # Pydantic schemas
│   │   └── main.py                 # FastAPI app entry point & CORS
│   ├── tests/
│   │   └── test_health.py          # Backend test suite
│   ├── .env.example                # Backend environment template
│   ├── requirements.txt            # Python dependencies
│   └── run_tests.py                # Standalone test runner
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/             # Navbar, Footer, LiveAnnouncer, SkipLink
│   │   │   └── ui/                 # Accessible Button, Card, Input, Badge, Modal
│   │   ├── pages/
│   │   │   ├── DesignSystemShowcase.tsx
│   │   │   ├── ComponentLibrary.tsx
│   │   │   ├── HealthStatusPage.tsx
│   │   │   └── NotFound.tsx
│   │   ├── services/
│   │   │   └── api.ts              # API client & health check caller
│   │   ├── utils/
│   │   │   └── cn.ts               # Tailwind class merger
│   │   ├── App.tsx                 # Routing & global providers
│   │   ├── index.css               # Global theme tokens & high-visibility focus
│   │   └── main.tsx                # React DOM entry
│   ├── package.json
│   ├── tailwind.config.js          # Theme color definitions
│   └── vite.config.ts
├── .env.example                    # Root environment template
├── PROJECT_PROGRESS.md             # Strict tracking log per module
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18+ (Node v24 tested)
- **Python** 3.10+ (Python 3.14 tested)
- **Tesseract OCR** installed locally for live label text extraction (or configure a cloud OCR provider)

### 2. Backend Setup
```bash
# Run these commands from the repository root
python -m venv backend/.venv
# Windows:
backend\.venv\Scripts\activate
# Linux/macOS:
source backend/.venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Start the backend from the repository root
# Windows (always uses the project's virtual environment):
backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --port 8000
# Linux/macOS, after activating the virtual environment:
python -m uvicorn backend.app.main:app --reload --port 8000
```
- Interactive Swagger UI: [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)
- Health Diagnostics: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

### 3. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev -- --host 0.0.0.0
```
- Frontend application: [http://localhost:5173](http://localhost:5173)

### Local deployment notes
- Start the backend from the repository root with `python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`.
- Start the frontend in a second terminal with `cd frontend` and `npm run dev -- --host 0.0.0.0`.
- Open [http://localhost:5173](http://localhost:5173). The API runs at [http://localhost:8000](http://localhost:8000), with health at `/api/v1/health` and interactive API docs at `/api/v1/docs`.
- Camera access works on `localhost` or an HTTPS site. For another device on the same network, use the host computer's LAN address; browsers require HTTPS for camera access outside localhost.
- This setup is for local development. The temporary sharing tunnel below is public while its processes run; a permanent hosted URL requires deploying to a hosting provider and configuring production environment variables.
- No AI API key is required to run the app. Product recognition and OCR use clearly labeled demo responses until optional AI/OCR credentials or local engines are configured. If the browser has no Hindi speech voice, Hindi product-comparison speech uses a neural Piper voice synthesized in a browser worker. The Rohan medium Hindi model (about 63 MB) and its configuration are fetched from [Piper's Hindi voice repository](https://huggingface.co/rhasspy/piper-voices/tree/0e65c26a78e9a841beb05f417d0240aca74d38cb/hi/hi_IN/rohan/medium) on first use; speech synthesis itself runs locally and comparison text is not sent to the model host. The model weights are not bundled with this project; review the model card and linked dataset terms before distributing the voice model.

### Single-service Docker deployment
The production Docker image builds the React frontend and serves it from FastAPI, so browser pages and `/api/v1` share one HTTPS origin.

```bash
docker build -t visionretail .
docker volume create visionretail-data
docker run --rm -p 8000:8000 -v visionretail-data:/data \
  -e SECRET_KEY="replace-with-a-long-random-secret" \
  -e DATABASE_URL="sqlite:////data/visionretail.db" \
  visionretail
```

Open `http://localhost:8000`. For a hosted deployment, configure `SECRET_KEY` and a persistent database (PostgreSQL is supported with `postgresql+psycopg://...`). Set `DEFAULT_ADMIN_EMAIL` and a strong `DEFAULT_ADMIN_PASSWORD` only if the deployment needs an initial admin account. AI provider credentials remain optional. Do not use the development `.env` file or its credentials in a public deployment.

### Temporary public preview
After building the frontend (`cd frontend && npm run build`), start a preview backend from the repository root. Use a fresh secret and an isolated preview database; leave the admin password unset to avoid creating a seeded admin account for the public demo.

```powershell
$env:ENVIRONMENT = "preview"
$env:SERVE_FRONTEND = "true"
$env:DEBUG = "false"
$env:SECRET_KEY = "replace-with-a-long-random-secret"
$env:DATABASE_URL = "sqlite:///./visionretail_preview.db"
$env:DEFAULT_ADMIN_PASSWORD = ""
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8001
```

Install Cloudflare's `cloudflared` command using the [official Windows instructions](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/). In another terminal, run `cloudflared tunnel --url http://127.0.0.1:8001` and open the `trycloudflare.com` HTTPS address it prints. Keep both processes running while sharing the preview. Quick Tunnel URLs are temporary, change when restarted, and are intended for testing rather than production hosting.

---

## 🧪 Testing

### Backend Testing
```bash
python -m pytest backend/tests/test_health.py
# or execute the test suite script:
python -m backend.run_tests
```

The per-module frontend checks can be run from the repository root with `node frontend/test_moduleN.js` (N = 2–10). Live API checks require the backend running on port 8000.

### Frontend Type-Checking & Production Build
```bash
cd frontend
npm run build
```

---

## ♿ Accessibility Principles
1. **Never sacrifice usability for visual novelty.**
2. **Visible Focus:** 3px Electric Cyan (`#00E5FF`) focus rings on all interactive elements.
3. **Screen Reader Live Announcements:** Dual polite/assertive ARIA live regions for vocal feedback.
4. **Motor Accessibility:** Minimum 44×44px touch targets.
5. **Reduced Motion:** Automatic disabling of transforms and animations when user prefers reduced motion.
