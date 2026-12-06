import { sculptureMeshes } from './sculpture.js';

const vertex = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform vec2 uRotation;
uniform float uAspect;
varying vec3 vNormal;
varying vec3 vPoint;
mat3 rotX(float a) {
  float s = sin(a), c = cos(a);
  return mat3(1., 0., 0., 0., c, s, 0., -s, c);
}
mat3 rotY(float a) {
  float s = sin(a), c = cos(a);
  return mat3(c, 0., -s, 0., 1., 0., s, 0., c);
}
mat3 rotZ(float a) {
  float s = sin(a), c = cos(a);
  return mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
}
void main() {
  mat3 rotation = rotY(uRotation.y) * rotX(uRotation.x) * rotZ(.32);
  vPoint = rotation * aPosition;
  vNormal = rotation * aNormal;
  float distance = 7.8 - vPoint.z;
  float scale = 2.85 * min(1., uAspect);
  gl_Position = vec4(vPoint.x * scale / uAspect, vPoint.y * scale, distance * .25 - 1.8, distance);
}
`;

const fragment = `
precision mediump float;
uniform vec3 uColour;
varying vec3 vNormal;
varying vec3 vPoint;
void main() {
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vec3(0., 0., 7.8) - vPoint);
  vec3 key = normalize(vec3(-.7, .9, 1.1));
  vec3 rim = normalize(vec3(.85, .35, -.55));
  vec3 fill = normalize(vec3(.35, -.7, .38));
  float diffuse = max(0., dot(n, key));
  float edge = pow(1. - clamp(dot(n, eye), 0., 1.), 2.);
  float shine = pow(max(0., dot(n, normalize(key + eye))), 35.);
  float softbox = pow(max(0., dot(n, normalize(rim + eye))), 9.);
  float violet = pow(max(0., dot(n, normalize(fill + eye))), 12.);
  vec3 colour = uColour * (.17 + .63 * diffuse + .32 * softbox);
  colour += vec3(.70, .96, .85) * (shine * .74 + softbox * .22);
  colour += vec3(.39, .34, .75) * (.35 * edge + .29 * violet);
  gl_FragColor = vec4(pow(colour, vec3(.79)), 1.);
}
`;

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  const position = gl.getAttribLocation(program, 'aPosition');
  const normal = gl.getAttribLocation(program, 'aNormal');
  const rotation = gl.getUniformLocation(program, 'uRotation');
  const aspect = gl.getUniformLocation(program, 'uAspect');
  const colour = gl.getUniformLocation(program, 'uColour');
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(normal);

  const meshes = sculptureMeshes().map((mesh) => {
    const points = gl.createBuffer();
    const triangles = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.points), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.triangles), gl.STATIC_DRAW);
    return { points, triangles, count: mesh.triangles.length, colour: mesh.colour };
  });

  return (x, y) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(aspect, canvas.width / canvas.height);
    gl.uniform2f(rotation, x, y);
    for (const mesh of meshes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.points);
      gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles);
      gl.uniform3fv(colour, mesh.colour);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    }
  };
}

async function createTurntable(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const atlas = new Image();
  atlas.src = 'assets/systems-turntable.webp';
  await atlas.decode();
  const columns = 5;
  const rows = 4;
  const frameWidth = atlas.naturalWidth / columns;
  const frameHeight = atlas.naturalHeight / rows;
  return (_pitch, yaw) => {
    const frames = rows * columns;
    const step = Math.round((yaw + .33) * frames / (2 * Math.PI));
    const frame = ((step % frames) + frames) % frames;
    const scale = Math.min(canvas.width / frameWidth, canvas.height / frameHeight);
    const width = frameWidth * scale;
    const height = frameHeight * scale;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(atlas,
      frame % columns * frameWidth, Math.floor(frame / columns) * frameHeight,
      frameWidth, frameHeight,
      (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  };
}

function mountScene(canvas) {
  const frame = canvas.closest('figure');
  const controls = frame.querySelector('.scene-controls');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let render;
  let live = false;
  let visible = false;
  let animation = 0;
  let turn = -.33;
  let pitch = -.34;
  let y = turn;
  let x = pitch;
  let drag;
  let idle = 0;
  let last = 0;

  function requestDraw() {
    if (render && visible && !document.hidden && !animation) animation = requestAnimationFrame(draw);
  }

  function draw(now) {
    animation = 0;
    if (!render || !visible || document.hidden) return;
    if (last && !motion.matches && live && !drag) idle += Math.min(now - last, 40) / 1000;
    last = now;
    const target = turn + (motion.matches || !live ? 0 : .19 * Math.sin(idle * .68));
    const amount = motion.matches ? 1 : .15;
    y += (target - y) * amount;
    x += (pitch - x) * amount;
    render(x, y);
    if (!motion.matches && (live || Math.abs(target - y) > .002)) requestDraw();
  }

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, canvas.clientWidth > 550 ? 1.6 : 1.35);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    requestDraw();
  }

  async function init() {
    try {
      render = createRenderer(canvas);
      live = Boolean(render);
      if (!live) render = await createTurntable(canvas);
    } catch (error) {
      console.warn('The 3D sculpture could not start.', error);
    }
    if (!render) return;
    resize();
    render(x, y);
    frame.dataset.rendered = live ? 'webgl' : 'turntable';
    controls.hidden = false;
  }

  new ResizeObserver(resize).observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) last = 0;
    requestDraw();
  });
  observer.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    requestDraw();
  });
  motion.addEventListener('change', requestDraw);

  controls.querySelectorAll('[data-angle]').forEach((button) => {
    button.addEventListener('click', () => {
      turn += Number(button.dataset.angle) * .48;
      requestDraw();
    });
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (!render || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(drag.id);
    frame.dataset.dragging = '';
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    turn += (event.clientX - drag.x) * .012;
    if (live && event.pointerType !== 'touch') {
      pitch = Math.max(-1.1, Math.min(1.1, pitch + (event.clientY - drag.y) * .011));
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    requestDraw();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined;
    delete frame.dataset.dragging;
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    render = undefined;
    delete frame.dataset.rendered;
    controls.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', init);
  init();
}

const canvas = document.querySelector('#systems-scene');
if (canvas) mountScene(canvas);
