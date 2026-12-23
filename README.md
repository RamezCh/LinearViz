# LinearVis - Interactive Linear Algebra Visualizer

LinearVis is a high-fidelity, interactive web application designed to help students, educators, and researchers build a deep, intuitive geometric understanding of Linear Algebra.

Rather than treating linear algebra as dry algebraic formulas and symbol-pushing, LinearVis bridges the gap between numbers and space, allowing users to touch, drag, transform, and decompose mathematical objects in real time.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph AppLayer["Application Layer"]
        AppFile[App.jsx]
        Nav[Navigation]
        Side[Sidebar]
    end

    subgraph Modules["Interactive Modules"]
        V1[Vectors]
        M2[Matrices]
        T3[Transformations]
        D4[Determinants]
        S5[Systems]
        VS6[Vector Spaces]
        O7[Orthogonality]
        E8[Eigenvalues]
        SVD9[SVD]
    end

    subgraph Shared["Shared Components"]
        Canvas[Canvas Rendering]
        UI[UI Components]
        Store[State Management]
    end

    AppFile --> Nav
    AppFile --> Side
    AppFile --> Modules
    Modules --> Shared
    Store --> Canvas
```

---

## Module Overview

The modules build on each other. A module unlocks when the quiz of the previous one is passed.

| # | Module | What the learner does |
|---|--------|------------------------|
| 1 | Vectors | Drag arrows, scale and add them, find right angles with the dot product |
| 2 | Span and Basis | Combine two vectors, paint their span, make it collapse to a line |
| 3 | Linear Transformations | Move the plane by dragging î and ĵ, rotate, stretch, shear, flip, combine |
| 4 | Matrix Multiplication | Matrix times vector, two matrices in a row, why order matters |
| 5 | Determinants | See the determinant as an area factor, including zero and negative |
| 6 | Systems and Inverses | Lines that cross, elimination, the column picture, undoing a matrix |
| 7 | Projections | Shadows on a line, the closest point, Gram–Schmidt |
| 8 | Eigenvectors | Search and sweep for directions that stay on their own line |
| 9 | SVD | Rotate, stretch, rotate, and compress a picture |

---

## Core Features

- **Guided steps**: each step has a short explanation and one task on the canvas. The task ticks itself off when it is done.
- **Progress is remembered**: finished steps, the current step and unlocked modules are kept in the browser.
- **Quiz per module**: answers are shuffled, and wrong ones can be tried again.
- **Symbols and words**: a plain-language list of every symbol, grouped by module.
- **Phone, tablet and desktop** layouts, in light and dark mode.

Lessons are built from the shared parts in `src/components/Lesson` (step card, coordinate plane, drag handles, number boxes, quiz).

---

## Design System

LinearVis uses the **Plume Design System** with the following principles:

### Color Palette

```css
/* Paper / Background */
--color-paper: oklch(97% 0.010 70);

/* Text & Accents */
--color-ink: oklch(26% 0.010 50);
--color-accent: oklch(52% 0.150 195);
--color-sum: oklch(58% 0.130 300);

/* Semantic Colors */
--color-emerald: oklch(52% 0.160 155);
--color-red: oklch(52% 0.160 25);
```

### Typography

- **Display**: Satoshi / Geist
- **Body**: Geist / Satoshi
- **Monospace**: Geist Mono / JetBrains Mono

### Responsive Layout

- Fluid flex panels with adaptive sidebars
- High-performance ResizeObserver for dynamic sizing
- KaTeX-powered mathematical typesetting

---

## Getting Started

### Prerequisites

- Node.js v18 or higher
- npm or yarn package manager

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/LinearVis.git
cd LinearVis

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build for Production

```bash
npm run build
```

The production build is output to the `dist/` directory as a minified, optimized bundle.

---

## State Management Architecture

```mermaid
flowchart LR
    subgraph Store["Zustand Store"]
        Module[Current Module]
        Progress[Module Progress]
        Settings[Theme Settings]
    end

    subgraph Vectors["Vector Module State"]
        Vecs[Vector Array]
        Selected[Selected Vector]
        SumIds[Sum Selection]
        Anim[Animation State]
    end

    Store --> Vectors
```

The application uses Zustand for global state management, with each module maintaining its own local state for interactive operations.

---

## License

LinearVis is distributed under a non-commercial, educational license:

**Permitted:**
- Personal study and academic research
- Classroom and virtual course demonstrations
- Forking and modifying for educational purposes

**Prohibited:**
- Commercial use or monetization
- Inclusion in paid courses or subscriptions
- Ad-supported hosting

---

## Contributing

Contributions are welcome. Please ensure any changes align with the design system tokens defined in `src/index.css`.

### Development Workflow

1. Create a feature branch
2. Make changes with proper ESLint compliance
3. Test with `npm run dev`
4. Build to verify production compatibility
5. Submit a pull request