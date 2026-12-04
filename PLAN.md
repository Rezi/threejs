# Three.js & WebGL basics for FE developers

Interactive presentation, ~20 minutes, English, black & white, keyboard + mouse.
SvelteKit 5 + Tailwind 4 + three.js. Font: ABC Ginto Nord (`static/font.woff2`).

## Decisions

- **Scenario A + C**: one persistent full-screen canvas behind the HTML text. Moving between slides
  flies the camera through one continuous world; each slide has its own cluster of wireframe objects.
  A recurring **hero** (a wireframe Christmas tree) glides from slide to slide (C), but slides also bring more objects,
  groups and helpers where the concept needs them.
- Web analogies are used **only** on the "Web vs 3D" slide.
- Wireframes by default; filled shading only on the material and shader slides.
- Text on one side, 3D on the other; the 3D may slip slightly under the text.
- Speaker notes: short talking points per slide (`N` inline, `P` presenter window with timer).

## Slides (intro + 12 + thank you)

| #   | Slide                   | Demo                                                                                                                         |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | Intro                   | Hero tree + constellation of wireframe shapes                                                                                |
| 2   | Web vs 3D               | Flat "page" slabs vs hero tree sticking out                                                                                  |
| 3   | Scene, camera, renderer | Build up the trio step by step, portal shows the render                                                                      |
| 4   | A scene in 14 lines     | Code on the left, the same scene running: wireframe box, camera at z = 5, the frame it sees                                  |
| 5   | Vectors                 | Draggable points A and B: position, difference, length, unit vector                                                          |
| 6   | Scene graph & groups    | Sun / planet / moon hierarchy, drag parents and children, live tree                                                          |
| 7   | Camera                  | Draggable camera with frustum, portal window, FOV / near / far / ortho                                                       |
| 8   | Geometry                | Draggable vertices, subdivision, vertices / edges / faces views                                                              |
| 9   | Geometry + material     | Five spheres, five materials, movable light                                                                                  |
| 10  | Render loop             | Thousands of cubes, draw calls, instancing, frame time                                                                       |
| 11  | GPU                     | CPU (8 cores, 8 pixels at a time) vs GPU (dozens of cores × ~128 ALUs, every pixel at once) painting the same 880-pixel grid |
| 12  | Vertex vs fragment      | One triangle: vertices, rasterization, fragments (real GLSL)                                                                 |
| 13  | Shaders in action       | Vertex + fragment shader playground reacting to the mouse                                                                    |
| 14  | Thank you               | Hero tree says goodbye, links                                                                                                |

## Two commits (so the 3D part can be dropped and redone)

1. **Deck setup**: SvelteKit shell, font and B/W theme, slide text + speaker notes
   (`src/lib/deck/slides.ts`), keyboard / button navigation, URL hash, progress bar,
   notes bar, presenter window.
2. **3D stage** (`src/lib/stage/`): persistent canvas, camera flights, hero, all slide scenes, HUD.
   Reverting only this commit leaves a fully working text-only deck.

## Keys

`←` `→` / `Space` navigate · `N` notes · `P` presenter window · `F` fullscreen · `+` / `−` text size, `0` reset · `Home` / `End`
