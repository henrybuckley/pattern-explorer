// The shapes that get repeated. None of them has any symmetry of its own, so
// every symmetry of the finished pattern comes from the group, not the shape.
//
// Each motif is a list of closed polygons, scaled to fit a circle of radius 1
// around the origin. place() puts one into a group's fundamental domain: by
// default in the middle of the largest circle that fits there, so copies never
// overlap; the user can then turn it, resize it and drag it anywhere.
(function (root) {
  'use strict';

  function leaf() {
    const outline = [];
    for (let k = 0; k < 36; k++) {
      const t = (k / 36) * 2 * Math.PI;
      const x = Math.cos(t);
      outline.push([x, 0.42 * Math.sin(t) * (1 + 0.3 * x) - 0.3 * (1 - x * x)]);
    }
    return [outline, [[-0.97, 0.03], [-1.42, 0.32], [-1.36, 0.4], [-0.92, 0.12]]];
  }

  const RAW = [
    { id: 'F', name: 'Letter F', polygons: [[[-0.45, -0.7], [0.5, -0.7], [0.5, -0.42], [-0.15, -0.42], [-0.15, -0.12], [0.3, -0.12], [0.3, 0.16], [-0.15, 0.16], [-0.15, 0.7], [-0.45, 0.7]]] },
    { id: 'bird', name: 'Bird', polygons: [[[0.92, -0.08], [0.6, -0.3], [0.3, -0.25], [0.05, -0.8], [-0.15, -0.72], [-0.1, -0.2], [-0.5, -0.15], [-0.9, -0.4], [-0.7, -0.02], [-0.9, 0.3], [-0.4, 0.15], [0.2, 0.18], [0.6, 0.05], [0.85, 0.02]]] },
    { id: 'leaf', name: 'Leaf', polygons: leaf() },
    { id: 'flag', name: 'Flag', polygons: [[[-0.5, -0.8], [-0.38, -0.8], [-0.38, 0.8], [-0.5, 0.8]], [[-0.38, -0.8], [0.6, -0.48], [-0.38, -0.16]]] },
  ];

  // Centre each shape on the middle of its bounding box and scale it to radius 1.
  function normalise(polygons) {
    const all = polygons.flat();
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const r = Math.max(...all.map(([x, y]) => Math.hypot(x - cx, y - cy)));
    return polygons.map((poly) => poly.map(([x, y]) => [(x - cx) / r, (y - cy) / r]));
  }

  const MOTIFS = RAW.map((m) => ({ ...m, polygons: normalise(m.polygons) }));
  const byId = Object.fromEntries(MOTIFS.map((m) => [m.id, m]));

  const FILL = 0.9; // of the largest circle in the fundamental domain

  // The motif's polygons in the plane, for a group, turned by angle (radians),
  // scaled by size (1 fills the domain) and moved by offset from its home.
  function place(group, motif, { angle = 0, size = 1, offset = [0, 0] } = {}) {
    if (!motif) return [];
    const { x, y, r } = group.home;
    const s = r * FILL * size;
    const cos = Math.cos(angle) * s, sin = Math.sin(angle) * s;
    const ox = x + offset[0], oy = y + offset[1];
    return motif.polygons.map((poly) => poly.map(([u, v]) => [ox + cos * u - sin * v, oy + sin * u + cos * v]));
  }

  root.Motifs = { MOTIFS, byId, place, FILL };
  if (typeof module === 'object') module.exports = root.Motifs;
})(globalThis);
