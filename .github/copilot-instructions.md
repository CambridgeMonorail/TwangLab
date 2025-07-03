- Write clean code that adheres to best practices for modern, typesafe React components, emphasizing security, robustness, maintainability, readability, separation of concerns, and avoiding repetition (DRY principle).
- Use React functional components exclusively.
- Utilize hooks such as useState and useMemo for state management and side effects.
- Apply Tailwind CSS classes for styling components.
- Incorporate shadcn/ui components where appropriate for consistent UI elements.
- Follow the Nx monorepo structure for organizing applications and libraries.
- Adhere to TypeScript best practices, including strict typing and interfaces.
- Implement @testing-library/react for unit testing and Playwright for end-to-end testing.
- Ensure all components are accessible and responsive.
- shadcn reusable components are defined in @chord-overlay-maker/ui
- Prefer named (explicit) exports rather than default exports for clarity, maintainability, and better tooling support.
- Prefer types for defining object shapes, unions, intersections, and lightweight aliases. Use interfaces only when absolutely necessary, such as when extending or merging object definitions.
- Prefer direct named imports, such as importing FC from React, instead of using React.FC.
- Projects should use relative imports to import from other files within the same project.
- Comments in code should be used to explain complex logic or provide context.
- **ALWAYS run `pnpm run validate` after making any code changes to ensure linting, type checking, testing, and building all pass for affected projects.**

A modern, responsive web application for creating beautiful chord overlays on videos. Built with React, TypeScript, and Nx monorepo architecture.

## 🏗️ Monorepo Architecture

This is a **pnpm Nx monorepo** with the following characteristics:
- Package manager: **pnpm** (use `pnpm install`, not `npm install`)
- Build system: **Nx 21.2.1** for task orchestration and caching
- Scripts are defined in the root `package.json` and include:
  - `pnpm run validate` - Runs linting, type checking, testing, and building for affected projects
  - `pnpm run lint` - Lints all projects
  - `pnpm run test` - Runs tests across the monorepo
  - `pnpm run build` - Builds all applications
  - Use `npx nx` commands for more granular control (e.g., `npx nx test chord-overlay-maker`)
- Nx handles dependency management between projects and only rebuilds what's affected by changes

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