# LinearVis

**Learn linear algebra by dragging it.** Nine short, guided lessons take you from "what is a vector?" to the singular value decomposition. You only need basic arithmetic to start.

### [Open the app](https://ramezch.github.io/LinearViz/)

It is free and runs in the browser, with no account.

![The matrix lesson: dragging the red and green arrows moves the whole plane](docs/transformations.png)

## How a lesson works

1. **Read** one or two sentences about one idea.
2. **Try it** on the canvas: drag an arrow, move a slider or type a number. The numbers and formulas update as you move.
3. The task **ticks itself off** when you have done it, and the next step is ready.
4. A short **quiz** at the end unlocks the next module. Wrong answers come with an explanation and can be tried again.

Your progress is saved in your browser, so you can stop at any point and continue later.

| Vectors, on a phone | Eigenvectors, in dark mode |
|:---:|:---:|
| <img src="docs/vectors-phone.png" alt="Adding two vectors tip to tail on a phone" height="420"> | <img src="docs/eigenvectors-dark.png" alt="Orange lines mark the directions a matrix only stretches" height="420"> |

## What you learn

| # | Module | What you do |
|---|--------|-------------|
| 1 | Vectors | Drag arrows, scale and add them, find right angles with the dot product |
| 2 | Span and Basis | Combine two vectors, paint everything they reach, make it collapse to a line |
| 3 | Linear Transformations | Rotate, stretch, shear and flip the plane by moving two arrows |
| 4 | Matrix Multiplication | Multiply a matrix by a vector, then chain two matrices and see why order matters |
| 5 | Determinants | Watch areas grow, vanish and flip |
| 6 | Systems and Inverses | Find where two lines cross, eliminate a variable, undo a matrix |
| 7 | Projections | Cast shadows, find the closest point, build perpendicular vectors (Gram–Schmidt) |
| 8 | Eigenvectors | Hunt for the directions a matrix only stretches |
| 9 | SVD | Split any matrix into rotate, stretch, rotate, and compress a picture with it |

Stuck on a symbol? **Symbols** in the top bar explains every one in plain words.

## Controls

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Move an arrow | Drag its round handle | Drag its round handle | `Tab` to the handle, then arrow keys |
| Zoom | Scroll | Pinch | |
| Move the view | `Alt` + drag | Drag an empty spot | |
| Change step | Arrows in the step bar | Arrows in the step bar | `←` `→` |

More keys: `1`–`9` opens a module, `S` symbols, `M` concept map, `D` light or dark mode.

## Run it yourself

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/RamezCh/LinearViz.git
cd LinearViz
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts a local server that reloads as you edit |
| `npm run build` | Checks for code that would crash, then builds into `dist/` |
| `npm run preview` | Serves the built version |

Every push to `main` is built and published to GitHub Pages by [`deploy.yml`](.github/workflows/deploy.yml).

## How it is built

React 19, Vite, Tailwind CSS, Zustand for saved progress and KaTeX for formulas. The canvases are plain SVG.

```mermaid
flowchart LR
    App[App.jsx] --> Shell[Shell: top bar, module list, concept map]
    App -->|loads one at a time| Modules[modules/01 to 09]
    Modules --> Lesson[components/Lesson: shared lesson parts]
    Modules --> Maths[utils: matrix and number helpers]
    Lesson --> Store[(store: progress, theme)]
    Shell --> Store
    Store --> Browser[(browser storage)]
```

| Folder | What is in it |
|---|---|
| `src/modules/` | One file per lesson: its steps, canvas, side panel and quiz questions |
| `src/components/Lesson/` | Parts every lesson shares: step bar, coordinate plane, drag handles, number boxes, quiz |
| `src/components/Shell/` | Everything around the lesson |
| `src/data/modules.js` | Module order, titles and descriptions |
| `src/index.css` | Colours, fonts and spacing as CSS variables, for light and dark mode |
| `src/games/` | Mini-games that are not linked in the app yet |

### Adding or changing a step

A step is one object in a lesson's `stepDefs`:

```js
{
  title: 'How long is it?',
  concept: 'One or two short sentences. Formulas go between dollar signs: $a + b$.',
  action: 'Make a exactly 5 long (hint: 3 across and 4 up)',
  check: (now, atStart) => Math.hypot(...now.a) === 5, // true ticks the task off
}
```

`check` compares the canvas now with how it was when the step opened. Make sure a step is not already solved when the learner arrives. The step titles are also listed in `src/data/modules.js`.

## Contributing

Bug reports and ideas are welcome as [issues](https://github.com/RamezCh/LinearViz/issues). For code changes:

1. Create a branch.
2. Use the colour variables from `src/index.css`, so light and dark mode both work.
3. Run `npm run build`, then try your change with the mouse, on a phone-sized screen and in dark mode.
4. Open a pull request.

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
