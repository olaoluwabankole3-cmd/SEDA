// Two polished ribbons follow the same closed, three-dimensional knot.
const TAU = 2 * Math.PI;
const STEPS = 224;
const SIDES = 16;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const unit = (v) => {
  const length = Math.hypot(...v);
  return v.map((n) => n / length);
};

const materials = [
  { width: .25, depth: .108, offset: .06, colour: [.31, .79, .57] },
  { width: .085, depth: .046, offset: -.38, colour: [.57, .49, .94] }
];

function spine(t) {
  const radius = 1.39 + .55 * Math.cos(3 * t);
  return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), .64 * Math.sin(3 * t)];
}

export function sculptureMeshes() {
  return materials.map(({ width, depth, offset, colour }) => {
    const points = [];
    const triangles = [];
    for (let i = 0; i < STEPS; i++) {
      const t = i / STEPS * TAU;
      const centre = spine(t);
      const before = spine(t - .001);
      const after = spine(t + .001);
      const tangent = unit(after.map((v, axis) => v - before[axis]));
      const radial = [Math.cos(2 * t), Math.sin(2 * t), 0];
      const projection = dot(radial, tangent);
      const out = unit(radial.map((v, axis) => v - tangent[axis] * projection));
      const up = unit(cross(tangent, out));
      const twist = .6 * Math.sin(3 * t + .35);
      const flat = out.map((v, axis) => v * Math.cos(twist) + up[axis] * Math.sin(twist));
      const thin = cross(tangent, flat);
      const variableWidth = width * (.86 + .14 * Math.cos(3 * t - .5));
      for (let j = 0; j < SIDES; j++) {
        const angle = j / SIDES * TAU;
        const a = Math.cos(angle);
        const b = Math.sin(angle);
        const position = centre.map((v, axis) =>
          v + flat[axis] * (offset + a * variableWidth) + thin[axis] * b * depth
        );
        const normal = unit(flat.map((v, axis) => v * a / variableWidth + thin[axis] * b / depth));
        points.push(...position, ...normal);
        const next = (i + 1) % STEPS;
        const side = (j + 1) % SIDES;
        triangles.push(i * SIDES + j, i * SIDES + side, next * SIDES + j,
          i * SIDES + side, next * SIDES + side, next * SIDES + j);
      }
    }
    return { points, triangles, colour };
  });
}
