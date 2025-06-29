# Chord Overlay Maker

A modern, responsive web application for creating beautiful chord overlays on videos. Built with React, TypeScript, and Nx monorepo architecture.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7.2-blue)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![Nx](https://img.shields.io/badge/Nx-21.2.1-purple)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.16-teal)
![pnpm](https://img.shields.io/badge/pnpm-9.0.0-orange)

## 🎯 Features

- **Video Upload & Playback**: Support for MP4 video files with HTML5 video player
- **Chord Data Processing**: Parse text files containing timestamped chord information
- **Dynamic Chord Overlay**: Real-time chord display over videos using HTML5 Canvas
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
- **Chord Data**: Upload a text file with chord information in the format:

  ```text
  minutes:seconds:chord_name
  ```

  Example:

  ```text
  0:30:C
  1:15:Am
  2:00:F
  2:45:G
  ```

### 2. Playback Controls

- **Play/Pause**: Click the play button to start/stop video playback
- **Seek**: Use the progress bar to jump to any point in the video
- **Volume**: Adjust volume using the volume slider
- **Time Display**: View current time and total duration

### 3. Chord Display

- Chords automatically appear over the video at their specified timestamps
- Smooth fade-in/fade-out animations
- Highlight effects for newly displayed chords
- Responsive text sizing based on video dimensions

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
