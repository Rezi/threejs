import type { Slide } from './types';

/**
 * All slide text and speaker notes live here, independent of the 3D scenes.
 * 20 minute talk: intro + 10 concept slides + thank you.
 */
export const slides: Slide[] = [
	{
		id: 'intro',
		kicker: 'Frontend meets GPU',
		title: 'Three.js & 3D basics',
		body: [
			'The concepts behind 3D on the web, in 20 minutes.',
			'No theory dump: everything on the right is live. Drag to look around.'
		],
		side: 'left',
		hint: '← → to navigate · N notes · P presenter · F fullscreen',
		notes: [
			'Welcome. Goal: after this you can read a three.js scene and know what the GPU is doing.',
			'Concepts only, almost no API. Every demo is live, I will drag things around.',
			'The cube you see is our hero: it follows us through the whole talk.'
		]
	},
	{
		id: 'web-vs-3d',
		kicker: 'Mental model',
		title: 'Web vs 3D',
		body: ['You already know most of this. The page is flat, the scene has depth.'],
		side: 'left',
		wide: true,
		table: {
			head: ['Web', '3D'],
			rows: [
				['DOM tree', 'Scene graph'],
				['Element', 'Mesh (geometry + material)'],
				['CSS position / transform', 'position · rotation · scale'],
				['Viewport', 'Camera'],
				['Browser paints the page', 'Renderer draws the scene'],
				['CSS, paint', 'Shaders on the GPU'],
				['requestAnimationFrame', 'requestAnimationFrame']
			]
		},
		hint: 'Orbit: the page is a stack of flat slabs, the cube sticks out.',
		notes: [
			'This is the only comparison slide, keep it quick.',
			'Same ideas: a tree, things with transforms, a viewport, a paint step.',
			'Biggest difference: a third axis, and the GPU does the painting.'
		]
	},
	{
		id: 'trio',
		kicker: 'The big three',
		title: 'Scene, camera, renderer',
		body: [
			'Scene: the things that exist.',
			'Camera: the point of view.',
			'Renderer: turns that view into pixels on a canvas.'
		],
		side: 'right',
		hint: 'Click the steps to build it up.',
		notes: [
			'Three objects are the minimum for any three.js app.',
			'Scene alone draws nothing. Camera alone sees nothing.',
			'The renderer is the only part that touches WebGL and the canvas.'
		]
	},
	{
		id: 'scene-graph',
		kicker: 'Structure',
		title: 'Scene graph & groups',
		body: [
			'Objects form a tree. Children live in their parent’s space.',
			'Move or rotate the parent and everything inside follows.',
			'Siblings stay independent.'
		],
		side: 'left',
		hint: 'Drag the white dots. Click an object or a tree row.',
		notes: [
			'Like the DOM: nesting gives you relative positioning for free.',
			'Drag the sun: planet and moon follow. Drag the moon: only its local position changes.',
			'Local vs world position is the number one beginner confusion.'
		]
	},
	{
		id: 'camera',
		kicker: 'Camera',
		title: 'Your point of view',
		body: [
			'Perspective: far things look smaller, like your eyes.',
			'Orthographic: no perspective, sizes stay constant.',
			'Only what is inside the frustum is drawn.'
		],
		side: 'right',
		hint: 'Drag the camera and its target. The window shows what it sees.',
		notes: [
			'The camera is just another object in the scene, with a projection on top.',
			'Field of view, near and far define the frustum: a clipped pyramid.',
			'Try ortho: great for 2D-like views and CAD, no depth cues.'
		]
	},
	{
		id: 'geometry',
		kicker: 'Geometry',
		title: 'Vertices, edges, polygons',
		body: [
			'A vertex is a point in space.',
			'Three vertices make a triangle, the only thing a GPU draws.',
			'Every surface is a mesh of triangles. More detail, more work.'
		],
		side: 'left',
		hint: 'Drag a vertex. Change the detail. Switch the view.',
		notes: [
			'A geometry is just arrays of numbers: positions, and which ones form triangles.',
			'Drag a vertex: the shape is only data.',
			'Faces view: each triangle is a polygon, flat shaded.'
		]
	},
	{
		id: 'material',
		kicker: 'Material',
		title: 'Geometry + material = mesh',
		body: [
			'Geometry is the shape. Material is the look.',
			'Same sphere, five materials.',
			'Lit materials react to light, basic ones ignore it.'
		],
		side: 'right',
		hint: 'Drag the light around.',
		notes: [
			'HTML vs CSS if you like: same shape, different surface.',
			'The only slide with filled shading. Notice which ones react to the light.',
			'Material choice is mostly a performance and style decision.'
		]
	},
	{
		id: 'render-loop',
		kicker: 'Renderer',
		title: 'A frame every 16 ms',
		body: [
			'60 frames per second leaves 16.7 ms per frame.',
			'Every object costs a draw call: a CPU to GPU round trip.',
			'Instancing: one call, thousands of copies.'
		],
		side: 'left',
		hint: 'Add cubes. Switch between separate meshes and instancing.',
		notes: [
			'The render loop is requestAnimationFrame, same as you know it.',
			'Draw calls are usually the bottleneck, not triangles.',
			'Push the slider and watch frame time and draw calls.'
		]
	},
	{
		id: 'gpu',
		kicker: 'The GPU',
		title: 'Thousands of tiny workers',
		body: [
			'CPU: a few fast, clever cores.',
			'GPU: thousands of simple cores running the same small program.',
			'That small program is a shader.'
		],
		side: 'right',
		hint: 'Compare how each paints the same frame. (Illustrative speeds.)',
		notes: [
			'A CPU is a few experts, a GPU is a huge crowd doing one simple task.',
			'Every pixel is independent, so painting is perfectly parallel.',
			'Numbers here are illustrative, the point is the shape of the difference.'
		]
	},
	{
		id: 'pipeline',
		kicker: 'Shaders',
		title: 'Vertex vs fragment',
		body: [
			'Vertex shader: once per vertex, decides where it lands on screen.',
			'Rasterizer: finds which pixels the triangle covers.',
			'Fragment shader: once per pixel, decides its colour.'
		],
		side: 'left',
		code: `// vertex: runs 3 times
gl_Position = projectionMatrix
  * modelViewMatrix * vec4(position, 1.0);

// fragment: runs once per covered pixel
gl_FragColor = vec4(vec3(vBrightness), 1.0);`,
		hint: 'Drag the vertices. Step through the stages, change the pixel size.',
		notes: [
			'This is the key slide. One triangle, three vertices.',
			'Vertex stage: 3 runs. Then the rasterizer picks the covered pixels.',
			'Fragment stage: one run per pixel, brightness is interpolated between the corners.'
		]
	},
	{
		id: 'shader-play',
		kicker: 'Shaders',
		title: 'Programs on the GPU',
		body: [
			'Written in GLSL, compiled by the driver.',
			'JavaScript only sends uniforms (time, mouse). The GPU does the rest.',
			'Vertex stage moves points, fragment stage paints pixels.'
		],
		side: 'right',
		code: `uniform float uTime;
uniform vec2 uMouse;

float d = distance(vUv, uMouse);
float wave = sin(d * 30.0 - uTime * 4.0);
gl_FragColor = vec4(vec3(wave), 1.0);`,
		hint: 'Hover the surface. Switch between vertex, fragment and both.',
		notes: [
			'Same two stages, now with real motion.',
			'Wireframe: vertex shader displaces the grid. Fragment: only paints per-pixel patterns.',
			'Shaders are where three.js stops and GPU programming begins.'
		]
	},
	{
		id: 'thanks',
		kicker: 'Thank you',
		title: 'Questions?',
		body: ['Go and break something. Start with the links below.'],
		side: 'left',
		links: [
			'threejs.org/docs',
			'threejs.org/examples',
			'discoverthreejs.com',
			'thebookofshaders.com',
			'r3f.docs.pmnd.rs'
		],
		hint: 'The cube says goodbye. Drag to play.',
		notes: [
			'Recap: scene graph, camera, geometry + material, GPU shaders.',
			'Next steps: examples page, The Book of Shaders, React Three Fiber if you live in React.',
			'Open questions.'
		]
	}
];
