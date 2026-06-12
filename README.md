# Dude, Where Is My Car? 🚗

A minimalist web app to save and find your parked car. Sign in with Google, register your cars, save GPS locations, and view them on a map. Supports named "Known Places" for reference points.

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + TypeScript + Vite + Leaflet |
| Backend | FastAPI (Python 3.11) |
| Database | PostgreSQL 15 |
| Auth | Google OAuth 2.0 + RS256 JWT |
| Container | Podman / Docker + podman-compose / docker-compose |
| Map tiles | OpenStreetMap (free, no API key needed) |

---

## Quick Start

### 1. Prerequisites

- [Podman](https://podman.io/) + [podman-compose](https://github.com/containers/podman-compose) **or** Docker + docker-compose
- A Google OAuth 2.0 client ID & secret ([create one here](https://console.cloud.google.com/apis/credentials))
- `openssl` (to generate the RSA key pair)

### 2. Generate RSA Keys

The app signs JWTs with an RSA key pair. Generate one:

```bash
# Generate private key
openssl genrsa -out jwt_private.pem 2048

# Extract public key
openssl rsa -in jwt_private.pem -pubout -out jwt_public.pem

# Print keys as single-line strings (for .env)
echo "JWT_PRIVATE_KEY=$(awk 'NF {sub(/\r/, ""); printf "%s\\n",$0;}' jwt_private.pem)"
echo "JWT_PUBLIC_KEY=$(awk 'NF {sub(/\r/, ""); printf "%s\\n",$0;}' jwt_public.pem)"
```

### 3. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```dotenv
# Database (defaults work with podman-compose)
DATABASE_URL=postgresql+asyncpg://dwmc:dwmc_pass@db:5432/dwmc

# Google OAuth — get from https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Must match the redirect URI registered in Google Cloud Console
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback

# RSA key pair (from step 2 — include the \n line breaks)
JWT_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----\n"
JWT_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n"

# URLs
FRONTEND_URL=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000

# Set to false for local HTTP dev (true only for HTTPS production)
COOKIE_SECURE=false
```

### 4. Google OAuth Redirect URI

In your [Google Cloud Console](https://console.cloud.google.com/apis/credentials), add this as an **Authorised redirect URI**:

```
http://localhost:3000/auth/google/callback
```

### 5. Run with podman-compose

```bash
cd /workspace/DudeWhereIsMyCar
podman-compose up --build
```

Or with Docker Compose:

```bash
docker compose up --build
```

The app will be available at **http://localhost:3000**.

Database migrations run automatically on backend startup.

---

## Project Structure

```
.
├── podman-compose.yml       # Container orchestration
├── .env.example             # Environment template
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml       # Python dependencies
│   ├── alembic/             # DB migrations
│   └── app/
│       ├── main.py          # FastAPI app
│       ├── models.py        # SQLAlchemy ORM models
│       ├── config.py        # Settings (pydantic-settings)
│       ├── db.py            # Async DB engine & session
│       ├── auth/
│       │   ├── jwt.py       # RS256 JWT create/verify
│       │   └── routes.py    # Google OAuth endpoints
│       ├── routers/
│       │   ├── cars.py
│       │   ├── locations.py
│       │   ├── known_places.py
│       │   └── users.py
│       └── services/
│           ├── car_service.py
│           ├── location_service.py
│           └── known_place_service.py
└── frontend/
    ├── Dockerfile
    ├── nginx.conf           # Nginx reverse proxy config
    ├── package.json
    └── src/
        ├── App.tsx          # Router + auth guard
        ├── pages/           # AuthPage, CarListPage, MapViewPage, KnownPlacesPage
        ├── components/      # Toast, MapPicker
        ├── store/           # Zustand stores (auth, cars, locations, knownPlaces)
        ├── api/             # Axios API modules
        ├── services/        # Geolocation wrapper
        └── types/           # Shared TypeScript types
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/auth/google` | Redirect to Google OAuth |
| GET | `/auth/google/callback` | OAuth callback, set JWT cookie |
| POST | `/auth/signout` | Clear session |
| GET | `/users/me` | Current user profile |
| GET | `/cars` | List user's cars |
| POST | `/cars` | Register a new car |
| DELETE | `/cars/{id}` | Delete car + location |
| GET | `/cars/{id}/location` | Get saved location |
| POST | `/cars/{id}/location` | Save/update location |
| GET | `/known-places` | List known places |
| POST | `/known-places` | Create known place |
| PATCH | `/known-places/{id}` | Rename known place |
| DELETE | `/known-places/{id}` | Delete known place |
| GET | `/health` | Health check |

---

## Running Tests

### Backend

```bash
cd backend
pip install -e ".[test]"
pytest
```

### Frontend

```bash
cd frontend
npm install
npm test
```

---

## Stopping

```bash
podman-compose down        # stop containers
podman-compose down -v     # stop and delete the database volume
```
