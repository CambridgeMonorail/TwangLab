# TwangerWang

**Strum. Sing. Boom! — Twang it, Wang it… That's TwangerWang!**

A modern, responsive web application for creating beautiful chord overlays on videos. Built with React, TypeScript, and Nx monorepo architecture.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7.2-blue)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![Nx](https://img.shields.io/badge/Nx-21.2.1-purple)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.16-teal)
![pnpm](https://img.shields.io/badge/pnpm-9.0.0-orange)

## 🎯 Features

- **Video Upload & Playback**: Support for MP4 video files with HTML5 video player
- **JSON Chord Data Processing**: Parse JSON files containing timestamped chord information and song metadata
- **Song Metadata Support**: Display song information including title, artist, key, and BPM
- **Dynamic Chord Overlay**: Real-time chord display over videos using HTML5 Canvas with timeline bar
- **Professional Timeline Bar**: Ergonomic timeline overlay showing chord progression and playback position
- **Smooth Animations**: Fade in/out effects with highlight animations for chord changes
- **Playback Controls**: Play/pause, seek bar, time display, and volume control
- **Responsive Design**: Modern UI built with Tailwind CSS
- **Type-Safe Architecture**: Full TypeScript implementation with strict typing
- **Performance Optimized**: Canvas rendering with requestAnimationFrame for smooth performance

## 🚀 Quick Start

### Prerequisites

- Node.js 20.18.0 or higher
- pnpm 9.0.0 or higher

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd chord-overlay-maker
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Start the development server**

   ```bash
   pnpm serve
   ```

4. **Open your browser**
   Navigate to `http://localhost:4200`

## 📁 Project Structure

```text
chord-overlay-maker/
├── apps/
│   ├── chord-overlay-maker/          # Main React application
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── components/       # React components
│   │   │   │   │   ├── ChordOverlay.tsx
│   │   │   │   │   ├── FileInputs.tsx
│   │   │   │   │   ├── MainLayout.tsx
│   │   │   │   │   ├── PlaybackControls.tsx
│   │   │   │   │   ├── VideoContainer.tsx
│   │   │   │   │   └── VideoPlayer.tsx
│   │   │   │   ├── context/          # React Context
│   │   │   │   │   └── ChordMakerContext.tsx
│   │   │   │   ├── state/            # State management
│   │   │   │   │   └── initialState.ts
│   │   │   │   ├── types/            # TypeScript definitions
│   │   │   │   │   ├── data.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   └── state.ts
│   │   │   │   └── utils/            # Utility functions
│   │   │   │       └── time.ts
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── chord-overlay-maker-e2e/      # End-to-end tests
├── docs/
│   └── Requirements.md               # Project requirements
├── tasks/                           # Task management
│   ├── TASK-001.md to TASK-007.md   # Individual task files
│   └── tasks.json                   # Task metadata
├── package.json
├── pnpm-workspace.yaml
├── nx.json
└── README.md
```

## 🎵 How to Use

### 1. Upload Files

- **Video File**: Select an MP4 video file using the video file input
- **Chord Data**: Upload a JSON file with chord information and optional song metadata

  #### JSON Format
  
  The application accepts JSON files with chord timing data. You can use either a simple format or include song metadata:

  **Simple Format:**

  ```json
  [
    {"name": "C", "time": 0.5},
    {"name": "Am", "time": 4.2},
    {"name": "F", "time": 8.0},
    {"name": "G", "time": 12.5}
  ]
  ```

  **Enhanced Format with Metadata:**

  ```json
  {
    "metadata": {
      "songName": "My Song",
      "bandName": "The Artist",
      "key": "C major",
      "bpm": 120
    },
    "chords": [
      {"name": "C", "time": 0.5},
      {"name": "Am", "time": 4.2},
      {"name": "F", "time": 8.0},
      {"name": "G", "time": 12.5}
    ]
  }
  ```

  **Metadata Fields (all optional):**
  - `songName`: Name of the song (max 100 characters)
  - `bandName`: Artist or band name (max 100 characters)
  - `key`: Musical key - must be one of the supported values (see below)
  - `bpm`: Beats per minute (60-200)
  - `genre`: Music genre - must be one of the supported values (see below)

  #### Supported Keys

  The application supports the following musical keys (case-sensitive):

  **Major Keys:**
  - `C`, `C#`, `Db`, `D`, `D#`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `G#`, `Ab`, `A`, `A#`, `Bb`, `B`

  **Minor Keys:**
  - `Am`, `A#m`, `Bbm`, `Bm`, `Cm`, `C#m`, `Dm`, `D#m`, `Ebm`, `Em`, `Fm`, `F#m`, `Gm`, `G#m`

  You can also use display names like `"C major"` or `"A minor"` in your JSON - the application will automatically convert them to the short form.

  #### Supported Genres

  The application supports the following music genres (case-sensitive):
  
  `Rock`, `Pop`, `Blues`, `Jazz`, `Country`, `Folk`, `Classical`, `Alternative`, `Indie`, `Funk`, `Soul`, `R&B`, `Electronic`, `Hip-Hop`, `Reggae`, `Metal`, `Punk`, `Gospel`, `Bluegrass`, `Other`

  #### Validation

  When you upload a JSON file with metadata:
  - **Invalid keys or genres** will show red validation errors in the UI
  - **Display names** (like "C major") will be automatically converted to short form (like "C")
  - **Invalid BPM values** outside the 60-200 range will show validation errors
  - **Text fields** exceeding 100 characters will be truncated

  #### JSON Schema

  For developers and advanced users, a complete JSON Schema is available at [`docs/chord-data-schema.json`](docs/chord-data-schema.json). This schema can be used with JSON validators or IDEs that support JSON Schema for automatic validation and autocomplete when creating chord data files.

### 2. Playback Controls

- **Play/Pause**: Click the play button to start/stop video playback
- **Seek**: Use the progress bar to jump to any point in the video
- **Volume**: Adjust volume using the volume slider
- **Time Display**: View current time and total duration

### 3. Chord Display

- Chords automatically appear in the timeline bar overlay during video playback
- Professional timeline bar shows chord progression and current playback position
- Song metadata displays as a title overlay when available
- Smooth animations and responsive design for optimal viewing experience

## 🛠️ Development

### Available Scripts

```bash
# Development server
pnpm serve

# Build for production
pnpm build

# Run tests
pnpm test

# Lint code
pnpm lint

# Type check
pnpm typecheck

# Run all validations (lint, typecheck, test, build)
pnpm validate

# Generate dependency graph
pnpm graph
```

### Code Quality

The project maintains high code quality with:

- **ESLint**: Code linting with strict rules
- **TypeScript**: Strict type checking
- **Prettier**: Code formatting
- **Testing**: Unit tests with Vitest and @testing-library/react
- **E2E Testing**: End-to-end tests with Playwright

### Architecture

- **Nx Monorepo**: Scalable monorepo structure
- **React 18**: Modern React with functional components and hooks
- **TypeScript**: Strict typing for better development experience
- **Context API**: Global state management
- **Tailwind CSS**: Utility-first CSS framework
- **HTML5 Canvas**: High-performance chord overlay rendering
- **HTML5 Video**: Native video playback capabilities

## 🏗️ Technical Implementation

### State Management

Global application state managed through React Context:

- Video URL and metadata
- Chord data array
- Playback state (playing, current time, duration)
- Volume control
- Video dimensions for overlay positioning

### Canvas Rendering

Chord overlays are rendered using HTML5 Canvas with:

- Optimized rendering loop using `requestAnimationFrame`
- Dynamic text sizing based on video dimensions
- Smooth animations with fade effects
- Intelligent chord timing based on video playback

### Performance Optimizations

- Canvas rendering only when video is playing
- Memory leak prevention with proper cleanup
- Efficient state updates with minimal re-renders
- Optimized file parsing and data structures

## 📋 Task Management

The project uses Huckleberry Task Manager for development tracking:

- 7 completed tasks covering all major features
- Comprehensive task breakdown from setup to final implementation
- Documentation of requirements and acceptance criteria

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -m 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Open a pull request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🚀 Built With

- [React](https://reactjs.org/) - UI Library
- [TypeScript](https://www.typescriptlang.org/) - Type Safety
- [Nx](https://nx.dev/) - Monorepo Management
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Vite](https://vitejs.dev/) - Build Tool
- [Vitest](https://vitest.dev/) - Testing Framework
- [Playwright](https://playwright.dev/) - E2E Testing
- [pnpm](https://pnpm.io/) - Package Manager

---

Made with ❤️ for musicians and video creators
