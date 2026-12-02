# Three.js & WebGL basics for FE developers

Interactive presentation, ~20 minutes, English, black & white, keyboard + mouse.
SvelteKit 5 + Tailwind 4 + three.js. Font: ABC Ginto Nord (`static/font.woff2`).

## Decisions

- **Scenario A + C**: one persistent full-screen canvas behind the HTML text. Moving between slides
  flies the camera through one continuous world; each slide has its own cluster of wireframe objects.
  A recurring **hero cube** glides from slide to slide (C), but slides also bring more objects,
  groups and helpers where the concept needs them.
- Web analogies are used **only** on the "Web vs 3D" slide.
- Wireframes by default; filled shading only on the material and shader slides.
- Text on one side, 3D on the other; the 3D may slip slightly under the text.
- Speaker notes: short talking points per slide (`N` inline, `P` presenter window with timer).

## Slides (intro + 10 + thank you)

| # | Slide | Demo |
|---|-------|------|
| 1 | Intro | Hero cube + constellation of wireframe shapes |
| 2 | Web vs 3D | Flat "page" slabs vs hero cube sticking out |
| 3 | Scene, camera, renderer | Build up the trio step by step, portal shows the render |
| 4 | Scene graph & groups | Sun / planet / moon hierarchy, drag parents and children, live tree |
| 5 | Camera | Draggable camera with frustum, portal window, FOV / near / far / ortho |
| 6 | Geometry | Draggable vertices, subdivision, vertices / edges / faces views |
| 7 | Geometry + material | Five spheres, five materials, movable light |
| 8 | Render loop | Thousands of cubes, draw calls, instancing, frame time |
| 9 | GPU | CPU (8 cores) vs GPU (1000s) painting the same pixel grid |
| 10 | Vertex vs fragment | One triangle: vertices, rasterization, fragments (real GLSL) |
| 11 | Shaders in action | Vertex + fragment shader playground reacting to the mouse |
| 12 | Thank you | Hero cube says goodbye, links |

## Two commits (so the 3D part can be dropped and redone)

1. **Deck setup**: SvelteKit shell, font and B/W theme, slide text + speaker notes
   (`src/lib/deck/slides.ts`), keyboard / button navigation, URL hash, progress bar,
   notes bar, presenter window.
2. **3D stage** (`src/lib/stage/`): persistent canvas, camera flights, hero, all slide scenes, HUD.
   Reverting only this commit leaves a fully working text-only deck.

## Keys

`←` `→` / `Space` navigate · `N` notes · `P` presenter window · `F` fullscreen · `Home` / `End`
