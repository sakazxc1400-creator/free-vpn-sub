import React, { useEffect, useRef } from "react";
import coordinates from "../coordinates.json";

const rad = Math.PI / 180;
const tau = Math.PI * 2;
const wrap = delta => Math.atan2(Math.sin(delta), Math.cos(delta));

// Orthographic projection. The same rotation maps country labels onto the
// surface and samples NASA's equirectangular Black Marble texture in reverse.
function project([lon, lat], yaw, tilt) {
  const a = lon * rad - yaw;
  const b = lat * rad;
  const depth = Math.cos(b) * Math.cos(a);
  return [
    Math.cos(b) * Math.sin(a),
    depth * Math.sin(tilt) - Math.sin(b) * Math.cos(tilt),
    depth * Math.cos(tilt) + Math.sin(b) * Math.sin(tilt),
  ];
}

function paintSurface(frame, map, yaw, tilt, first, last) {
  const { width, data } = frame;
  const pitch = Math.sin(tilt), axis = Math.cos(tilt);
  const half = width / 2;
  for (let row = first; row < last; row++) {
    const y = (row + .5 - half) / half;
    const edge = Math.sqrt(1 - y * y);
    const start = Math.ceil(half * (1 - edge) - .5);
    for (let col = start; col < width - start; col++) {
      const x = (col + .5 - half) / half;
      const z = Math.sqrt(Math.max(0, 1 - x*x - y*y));
      const u = (1.5 + (Math.atan2(x, y*pitch + z*axis) + yaw) / tau) % 1;
      const v = .5 - Math.asin(z*pitch - y*axis) / Math.PI;
      const i = 4 * (Math.min(map.height - 1, Math.floor(v*map.height)) * map.width + Math.floor(u*map.width));
      const r = map.data[i], g = map.data[i+1], b = map.data[i+2];
      const sun = Math.max(0, -.24*x - .85*y + .1);
      const rim = (1-z) ** 4;
      const atmosphere = (.15 + 1.5*sun) * (rim*.72 + .08*(1-z));
      const terrain = .56 + sun*.88;
      const lights = Math.max(0, r - b*.67) * 1.1;
      const j = (row*width + col)*4;
      data[j] = r*terrain*.61 + lights + 75*atmosphere + rim*110*sun;
      data[j+1] = g*terrain*.83 + lights*.58 + 190*atmosphere + 6*sun;
      data[j+2] = b*terrain*1.08 + lights*.14 + 320*atmosphere + 12*sun;
      data[j+3] = 255;
    }
  }
}

function paintMarkers(ctx, locations, country, yaw, tilt, progress) {
  const size = ctx.canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size/2, size/2);
  ctx.scale(size/600, size/600);
  const points = locations.map(cc => {
    const [x,y,z] = project(coordinates[cc], yaw, tilt);
    return { cc, x: x*299, y: y*299, z };
  }).filter(p => p.z > .1);
  const focus = points.find(p => p.cc === country);
  if (focus) {
    const routes = points.filter(p => p.z > .16 && Math.hypot(p.x-focus.x,p.y-focus.y)>95);
    for (const p of routes.sort((a,b) => Math.abs(b.x)-Math.abs(a.x)).slice(0,6)) {
      const cx = (focus.x + p.x)/2;
      const cy = Math.min(focus.y,p.y) - Math.abs(p.x-focus.x)*.32 - 24;
      ctx.beginPath();
      ctx.moveTo(focus.x, focus.y);
      ctx.quadraticCurveTo(cx,cy,p.x,p.y);
      ctx.strokeStyle = "rgba(185,227,255,.44)";
      ctx.lineWidth = .62;
      ctx.stroke();
      if (progress < 1) {
        const a = 1-progress, t = progress;
        ctx.beginPath();
        ctx.arc(a*a*focus.x + 2*a*t*cx + t*t*p.x,a*a*focus.y + 2*a*t*cy + t*t*p.y,2,0,tau);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
    }
  }
  for (const p of points) {
    const active = p === focus;
    ctx.fillStyle = active ? "#fff" : "#c3edff";
    ctx.beginPath();
    ctx.arc(p.x,p.y,active ? 3.2 : 1.45,0,tau);
    ctx.fill();
  }
  if (focus) {
    ctx.beginPath();
    ctx.arc(focus.x,focus.y,7,0,tau);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = .85;
    ctx.stroke();
  }
  ctx.restore();
}

export default function Earth({ locations, country, wide }) {
  const surface = useRef(null);
  const markers = useRef(null);
  const scene = useRef(null);
  useEffect(() => {
    const element = surface.current;
    const mapCanvas = document.createElement("canvas");
    const ctx = element.getContext("2d");
    const overlay = markers.current.getContext("2d");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    if (!ctx || !overlay) return;
    if (innerWidth < 750) overlay.canvas.width = overlay.canvas.height = 1120;
    const small = ctx.createImageData(540,540);
    let large;
    let frame, map, dead = false, yaw = -.35, tilt = .42;
    const globe = {
      locations, country, wide,
      animate() {
        if (!map) return;
        cancelAnimationFrame(frame);
        const [lon,lat] = coordinates[globe.country] || [10,43];
        const from = yaw, startTilt = tilt, start = performance.now();
        const spin = wrap(lon*rad - from);
        const whole = globe.wide;
        const aim = (lat - (whole ? 6 : 49))*rad;
        const resolution = whole || innerWidth < 750 ? 1120 : 1920;
        if (large?.width !== resolution) large = ctx.createImageData(resolution,resolution);
        const duration = Math.abs(spin) + Math.abs(aim-startTilt) < .001 ? 0 : 1050;
        let settled = false, row = 0;
        const show = pixels => {
          if (element.width !== pixels.width) element.width = element.height = pixels.width;
          ctx.putImageData(pixels,0,0);
        };
        const tick = time => {
          const elapsed = motion.matches ? 2400 : Math.max(0,time-start);
          const t = duration ? Math.min(1,elapsed/duration) : 1;
          const ease = t*t*(3-2*t);
          yaw = from + spin*ease;
          tilt = startTilt + (aim-startTilt)*ease;
          // Keep the last moving frame visible while refining in short slices.
          if (t < 1 || row === 0) {
            paintSurface(small,map,yaw,tilt,0,small.width);
            show(small);
          }
          if (t === 1 && !settled) {
            const end = whole ? resolution : Math.ceil(.6*resolution);
            const stop = performance.now() + 6;
            do {
              const next = Math.min(row + 32,end);
              paintSurface(large,map,yaw,tilt,row,next);
              row = next;
            } while (row < end && performance.now() < stop);
            settled = row === end;
            if (settled) show(large);
          }
          paintMarkers(overlay,globe.locations,globe.country,yaw,tilt,Math.min(1,elapsed/2300));
          if (!settled || elapsed < 2300) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }
    };
    scene.current = globe;
    image.onload = () => {
      if (dead) return;
      mapCanvas.width = image.width;
      mapCanvas.height = image.height;
      const source = mapCanvas.getContext("2d");
      if (!source) return;
      source.drawImage(image,0,0);
      map = source.getImageData(0,0,image.width,image.height);
      mapCanvas.width = mapCanvas.height = 1;
      globe.animate();
    };
    image.src = "./assets/black-marble.jpg";
    motion.addEventListener("change",globe.animate);
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      motion.removeEventListener("change",globe.animate);
    };
  }, []);
  useEffect(() => {
    if (!scene.current) return;
    Object.assign(scene.current, { country, locations, wide });
    scene.current.animate();
  }, [country, locations, wide]);
  return <div className="art" aria-hidden="true">
    <div className="atmosphere" />
    <canvas className="surface" ref={surface} width={420} height={420} />
    <canvas className="markers" ref={markers} width={1800} height={1800} />
  </div>;
}
