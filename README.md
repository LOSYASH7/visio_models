# VISIO

A React + TypeScript dashboard for **object detection right in the browser**. Upload a photo or turn on your webcam, and the app finds people, cars, animals and 77 more object types in real time. The model runs on your device with TensorFlow.js, so images are never sent to a server.

The app also has sign-in and sign-up, a user profile and a documents section that work with a separate Spring Boot backend. Without the backend you can still open everything in **guest mode**.

![Dashboard](docs/dashboard.png)

| Sign in | Documents |
|---|---|
| ![Sign in](docs/login.png) | ![Documents](docs/documents.png) |

<!-- Add a screenshot of the detection page made with your own photo: docs/detection.png -->
<!-- ![Object detection](docs/detection.png) -->

## Features

- **Object detection in the browser**: COCO-SSD model (80 classes) on TensorFlow.js, colored boxes with labels and confidence, a summary by class, inference time and a confidence threshold slider.
- **Dashboard with real stats**: every detection is saved to local history, and the home page shows objects found, top classes, detections by day, average confidence and speed.
- **Photo or live camera**: pick a file or drag and drop it, or detect objects on every webcam frame.
- **Guest mode**: "Try demo without signing up" opens the dashboard with no backend; documents show demo data.
- **Auth**: sign-in and sign-up with JWT, protected routes.
- **Documents**: search, filters, sorting and pagination stored in the URL, file upload and download.
- **Two languages**: English and Russian (i18next), detected from the browser and switchable in the header.
- **Dark UI**: card-based layout with top navigation, works on desktop and mobile.
- **Desktop app**: Electron wrapper with its own title bar (work in progress).

## Tech stack

- React 19, TypeScript, Vite 7, React Router 7
- TensorFlow.js + `@tensorflow-models/coco-ssd`
- i18next, axios, react-helmet-async
- Electron
- Docker + nginx

## Run locally

You need Node.js 20 or newer.

```bash
git clone https://github.com/LOSYASH7/visio_models.git
cd visio_models
npm install
npm run dev
```

Open http://localhost:5173 and click **Try demo without signing up**.

The model weights (about 5 MB) are downloaded from Google Storage the first time you open the detection page, so you need an internet connection.

### Connect the backend

Sign-in, sign-up and documents call a REST API. Copy `.env.example` to `.env` and set its address:

```
VITE_API_URL=http://localhost:8080/api
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript check only |
| `npm run dev:full` | Start Vite and Electron together |

## Run with Docker

```bash
docker compose up --build
```

Then open http://localhost:3000.

## Project structure

```
src/
  api/              # REST clients (auth, documents) and demo data
  components/
    dashboard/ObjectDetection/   # detection page: model, camera, drawing
    ui/Icons.tsx                 # SVG icon set
    Auth/ Profile/ titlebar/     # forms, profile, Electron title bar
  config/           # API URL and storage keys
  pages/            # Auth, Dashboard (home cards), Documents
  utils/            # token helpers, detection history and stats
  i18n/             # i18next setup
public/locales/     # en / ru translations
electron/           # Electron main and preload
```

## Plans

- [ ] Fix the Electron production build (contextBridge, load `dist/` instead of the dev server)
- [ ] Analytics page: detection history and stats
- [ ] Swap COCO-SSD for a YOLO model exported to TensorFlow.js

## Author

Anatoly · [GitHub](https://github.com/LOSYASH7)
