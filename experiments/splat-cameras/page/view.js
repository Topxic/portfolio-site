// Draws the sparse points and the camera path; dragging turns them.

export function showModel(canvas, model) {
  const cameras = model.images.filter((i) => i.registered).map(({ R, t }) => [
    -(R[0] * t[0] + R[3] * t[1] + R[6] * t[2]),
    -(R[1] * t[0] + R[4] * t[1] + R[7] * t[2]),
    -(R[2] * t[0] + R[5] * t[1] + R[8] * t[2]),
  ]);
  const median = (values) => values.sort((a, b) => a - b)[values.length >> 1] ?? 0;
  const points = model.points.map((p) => p.xyz);
  const centre = [0, 1, 2].map((a) => median(points.map((p) => p[a])));
  const distance = (p) => Math.hypot(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]);
  const reach = Math.max(1e-6, ...cameras.map(distance), 1.5 * median(points.map(distance)));
  let yaw = 0.4, pitch = 0.5;

  function draw() {
    const ratio = Math.min(devicePixelRatio, 2);
    const w = (canvas.width = canvas.clientWidth * ratio), h = (canvas.height = canvas.clientHeight * ratio);
    const c = canvas.getContext('2d');
    const zoom = (0.45 * Math.min(w, h)) / reach;
    const project = (p) => {
      const [x, y, z] = p.map((v, i) => v - centre[i]);
      const x1 = Math.cos(yaw) * x + Math.sin(yaw) * z, z1 = Math.cos(yaw) * z - Math.sin(yaw) * x;
      return [w / 2 + zoom * x1, h / 2 + zoom * (Math.cos(pitch) * y - Math.sin(pitch) * z1)];
    };
    for (const p of model.points) {
      const [x, y] = project(p.xyz);
      c.fillStyle = `rgb(${p.color.join(',')})`;
      c.fillRect(x, y, 1.5 * ratio, 1.5 * ratio);
    }
    c.strokeStyle = c.fillStyle = '#6f9bff';
    c.lineWidth = 1.5 * ratio;
    c.beginPath();
    cameras.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...project(p)));
    c.stroke();
    for (const p of cameras) {
      const [x, y] = project(p);
      c.fillRect(x - 2.5 * ratio, y - 2.5 * ratio, 5 * ratio, 5 * ratio);
    }
  }
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (!e.buttons) return;
    yaw += e.movementX * 0.01;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + e.movementY * 0.01));
    draw();
  };
  onresize = draw;
  draw();
}
