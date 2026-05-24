# LocalLens – Hyperlocal Pakistani News Aggregator

**Pakistan ki khabar, aapki zaban mein.**

LocalLens aggregates hyperlocal news from Pakistan's top sources, delivers AI-powered summaries, multi-language support (Urdu/English), city-based filtering, real-time trending analysis, breaking news alerts, and comprehensive search – all with native RTL support.

---

## 🌟 Features

- **8+ News Sources**: ARY, Dawn, Geo, Jang, Express, TRT Urdu, and more
- **Multi-Language**: Automatic translation between Urdu and English
- **AI Summaries**: Claude-powered article summaries for quick reading
- **City Tagging**: NLP-based city extraction and geolocation filtering
- **Trending Analysis**: Real-time trending score calculation
- **Breaking News**: Push notifications via Firebase Cloud Messaging
- **Full RTL Support**: Native Urdu typography and right-to-left layout
- **Search**: Fast full-text search across articles
- **Admin Dashboard**: Manage sources, monitor scrape logs, control ingestion
- **Real-Time Updates**: WebSocket connection for live feed updates

---

## 🏗️ Tech Stack

| Layer            | Technology                                        |
| ---------------- | ------------------------------------------------- |
| **Backend**      | Python 3.11, FastAPI, Celery, Redis, MongoDB      |
| **Web Frontend** | Next.js 14, TypeScript, Tailwind CSS, React Query |
| **Mobile**       | Flutter 3.x, Riverpod, Dio, Firebase Messaging    |
| **Monitoring**   | Sentry (error tracking), Structured JSON logging  |
| **Load Testing** | Locust                                            |

---

## 📁 Project Structure

```
locallens/
├── backend/                    # FastAPI + Celery backend
│   ├── app/
│   │   ├── main.py            # FastAPI app & routes
│   │   ├── admin/             # Admin panel (JWT auth)
│   │   ├── api/v1/            # Public API endpoints
│   │   ├── core/              # Database, Redis, config, Sentry, logging
│   │   ├── models/            # MongoDB schemas
│   │   ├── scrapers/          # News source scrapers
│   │   ├── workers/           # Celery tasks (scrape, summarize, translate, trending)
│   │   └── templates/         # Jinja2 admin templates
│   ├── requirements.txt
│   ├── Procfile               # Railway/Render deployment
│   ├── runtime.txt            # Python version
│   ├── .env                   # Development config
│   ├── .env.production        # Production template
│   ├── locustfile.py          # Load testing
│   └── venv/                  # Virtual environment
│
├── web/                       # Next.js web application
│   ├── app/
│   │   ├── page.tsx           # Home feed
│   │   ├── article/           # Article detail view
│   │   ├── search/            # Search results
│   │   └── trending/          # Trending stories
│   ├── components/            # React components
│   ├── hooks/                 # Custom React hooks
│   ├── lib/                   # API client, utilities
│   ├── public/                # Static assets
│   ├── package.json
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
├── mobile/                    # Flutter mobile app
│   ├── lib/
│   │   ├── main.dart          # App entry point
│   │   ├── core/              # Services, config
│   │   ├── data/              # Repositories, data models
│   │   └── features/          # Feature screens (Feed, Trending, Search)
│   ├── android/               # Android native code
│   ├── ios/                   # iOS native code
│   ├── web/                   # Web build
│   ├── pubspec.yaml
│   └── analysis_options.yaml
│
└── README.md                  # This file
```

---

## ⚙️ Setup Instructions

### Prerequisites

- **Python 3.11** – [Download](https://www.python.org/downloads/)
- **Node.js 18+** – [Download](https://nodejs.org/)
- **Flutter SDK** – [Install guide](https://flutter.dev/docs/get-started/install)
- **MongoDB** (local or cloud)
- **Redis** (local or cloud)
- **API Keys**:
  - Groq API (for LLM)
  - JWT Secret (generate: `openssl rand -hex 32`)

---

### Backend Setup (FastAPI + Celery)

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate          # macOS/Linux
# or
venv\Scripts\activate             # Windows (PowerShell)

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env .env.local
# Edit .env.local with:
# - MONGODB_URI
# - REDIS_URL
# - GROQ_API_KEY
# - JWT_SECRET
```

**Start services (3 terminal windows):**

```bash
# Terminal 1: FastAPI server
uvicorn app.main:app --reload --port 8000

# Terminal 2: Celery worker
celery -A app.workers.celery_app worker --loglevel=info

# Terminal 3: Celery beat (scheduler)
celery -A app.workers.celery_app beat --loglevel=info
```

**Test health check:**

```bash
curl http://localhost:8000/health
# Response: {"status": "ok", "database": "connected", "redis": "connected", ...}
```

**API Documentation:**

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

### Web Frontend Setup (Next.js)

```bash
cd web

# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
# Set: NEXT_PUBLIC_API_URL=http://localhost:8000

# Start dev server
npm run dev
```

**Access:** http://localhost:3000

**Build for production:**

```bash
npm run build
npm start
```

---

### Mobile Setup (Flutter)

```bash
cd mobile

# Get dependencies
flutter pub get

# Configure Firebase (for push notifications)
# Place:
# - android/app/google-services.json
# - ios/Runner/GoogleService-Info.plist

# Run on device/emulator
flutter run

# Build release APK
flutter build apk --release

# Build release IPA (macOS only)
flutter build ios --release
```

---

## 🔐 Admin Panel

**Access:** http://localhost:8000/admin/login

**Default credentials:**

- Username: `admin`
- Password: `admin123`

⚠️ **Change these before production!**

### Admin Features:

- **Sources Management**: Add, enable/disable news sources
- **Scrape Logs**: Monitor scraper performance and errors
- **Source Health**: Track article ingestion rates and error counts

---

## 📊 Monitoring & Observability

### Health Check Endpoint

```bash
GET /health
```

Response includes:

- Database connection status
- Redis status
- Celery queue depth
- Environment

### Error Tracking (Sentry)

Set environment variable:

```bash
SENTRY_DSN=https://your-key@sentry.io/your-project-id
```

Automatic error capture for:

- FastAPI exceptions
- Celery task failures
- Unhandled exceptions

### Structured Logging

All logs output as JSON:

```json
{
  "timestamp": "2026-05-23T14:30:45.123456",
  "level": "INFO",
  "name": "app.main",
  "message": "Article scraped successfully",
  "module": "scrape_task",
  "function": "scrape_task",
  "line": 42
}
```

Set log level: `LOG_LEVEL=DEBUG` (default: INFO)

---

## 🔨 Load Testing

Test backend performance with Locust:

```bash
cd backend

# Interactive UI (http://localhost:8089)
locust -f locustfile.py --host=http://localhost:8000

# Headless: 100 users, 10/sec spawn rate, 1 minute
locust -f locustfile.py --host=http://localhost:8000 \
  -u 100 -r 10 -t 1m --headless
```

**Scenarios tested:**

- Feed endpoint (3x weight)
- Trending endpoint (1x weight)
- Search endpoint (1x weight)

---

## 🚀 Production Deployment

### Backend (Railway/Render)

1. Create project on [Railway](https://railway.app) or [Render](https://render.com)
2. Connect GitHub repository
3. Set environment variables (use `.env.production` template):
   ```
   MONGODB_URI=mongodb+srv://...
   REDIS_URL=redis://...
   GROQ_API_KEY=...
   JWT_SECRET=...
   SENTRY_DSN=...
   ENVIRONMENT=production
   ```
4. Platform auto-detects `Procfile` and `runtime.txt`
5. Deployments trigger on `main` branch push

**Procfile processes:**

- `web` – FastAPI server (scales horizontally)
- `worker` – Celery worker (scraping/processing)
- `beat` – Celery beat (scheduled tasks)

### Web (Vercel)

1. Create project on [Vercel](https://vercel.com)
2. Connect GitHub repo (`web` directory)
3. Set env vars: `NEXT_PUBLIC_API_URL`
4. Auto-deploys on push to `main`

### Mobile (App Stores)

**Google Play:**

```bash
flutter build appbundle --release
# Upload to Google Play Console
```

**Apple App Store:**

```bash
flutter build ios --release
# Submit via Xcode or App Store Connect
```

---

## 📋 Environment Variables Reference

### Development (`.env`)

```bash
MONGODB_URI=mongodb://localhost:27017/locallens
REDIS_URL=redis://localhost:6379/0
ENVIRONMENT=development
LOG_LEVEL=DEBUG
GROQ_API_KEY=your_key
JWT_SECRET=dev_secret_change_in_prod
```

### Production (`.env.production`)

```bash
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/locallens
REDIS_URL=redis://:password@host:6379/0
ENVIRONMENT=production
LOG_LEVEL=INFO
GROQ_API_KEY=your_key
JWT_SECRET=production_secret_min_32_chars
SENTRY_DSN=https://key@sentry.io/project
SCRAPER_USER_AGENT=LocalLens/1.0 (+https://locallens.pk)
TRANSLATE_PROVIDER=google
```

---

## 📈 API Endpoints (Backend)

| Method | Endpoint                | Auth | Description             |
| ------ | ----------------------- | ---- | ----------------------- |
| GET    | `/api/v1/feed`          | ❌   | Get paginated news feed |
| GET    | `/api/v1/trending`      | ❌   | Get trending stories    |
| GET    | `/api/v1/search`        | ❌   | Full-text search        |
| GET    | `/api/v1/articles/{id}` | ❌   | Article detail          |
| GET    | `/health`               | ❌   | Health check            |
| GET    | `/admin/login`          | ❌   | Admin login form        |
| GET    | `/admin/sources`        | ✅   | Manage sources          |
| GET    | `/admin/logs`           | ✅   | View scrape logs        |

---

## 🧪 Testing

### Backend Unit Tests

```bash
cd backend
pytest tests/
```

### Load Testing

```bash
cd backend
locust -f locustfile.py --host=http://localhost:8000
```

### Web Component Tests

```bash
cd web
npm test
```

---

## 🐛 Troubleshooting

### MongoDB Connection Refused

```bash
# macOS/Linux
brew services start mongodb-community

# Docker
docker run -d -p 27017:27017 --name mongodb mongo
```

### Redis Connection Refused

```bash
# macOS/Linux
brew services start redis

# Docker
docker run -d -p 6379:6379 --name redis redis
```

### Celery Tasks Not Running

```bash
# Check if Redis is accessible
redis-cli ping

# Check if broker is configured
celery -A app.workers.celery_app inspect active

# Check worker logs for errors
celery -A app.workers.celery_app worker --loglevel=debug
```

### Admin Panel Login Fails

- Verify JWT_SECRET is set and consistent across restarts
- Check that redis_client is properly initialized
- Review logs for token validation errors

---

## 📝 Development Workflow

1. **Feature branches**: `git checkout -b feature/your-feature`
2. **Commit messages**: `type: description` (e.g., `feat: add city filter`)
3. **Pull requests**: Target `main` branch
4. **Code review** before merge
5. **Auto-deploy** on merge to `main`

---

## 🔒 Security Checklist

- [ ] Change default admin credentials (`ADMIN_PASSWORD_HASH`)
- [ ] Generate strong JWT_SECRET (min 32 chars): `openssl rand -hex 32`
- [ ] Use `https://` in production
- [ ] Enable CORS only for trusted domains
- [ ] Rotate API keys regularly
- [ ] Enable database authentication (MongoDB, Redis)
- [ ] Use environment variables for all secrets
- [ ] Enable Sentry for error tracking
- [ ] Implement rate limiting (already enabled via slowapi)

---

## 📄 License

**All rights reserved.** Proprietary – see specification document.

---

## 👥 Contributors

- **Backend**: FastAPI, Celery, MongoDB, Redis, Sentry
- **Web**: Next.js, TypeScript, Tailwind, React Query
- **Mobile**: Flutter, Riverpod, Firebase
- **DevOps**: Railway/Render, Vercel, structured logging

---

## 📞 Support

For issues, questions, or feature requests, please contact the development team or check the specification document.

---

**Last Updated**: May 2026  
**Status**: ✅ Production Ready (v1.0)
