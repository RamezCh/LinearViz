import { useState, useMemo, useCallback, useEffect, useRef } from 'react';

/*
 * Shared 2D coordinate plane for lessons: size tracking, zoom, pan and
 * world <-> screen conversion. Attach `ref` to the <svg>.
 *
 *   const [svgRef, plane] = usePlane({ extent: 6, initialZoom: 1.2 });
 *   <svg ref={svgRef} onWheel={plane.onWheel} ...>
 *     <PlaneGrid plane={plane} />
 *     <PlaneAxes plane={plane} />
 *     <Arrow from={plane.toCanvas(0, 0)} to={plane.toCanvas(3, 2)} color="red" />
 *   </svg>
 */
export function usePlane({ extent = 6, initialZoom = 1, minZoom = 0.3, maxZoom = 3 } = {}) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 600, h: 400 });
  const [zoom, setZoom] = useState(initialZoom);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panning = useRef(false);
  const last = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) setSize({ w: width, h: height });
      }
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  // Pixels per world unit.
  const ppu = useMemo(() => (Math.min(size.w, size.h) / (2 * extent)) * zoom, [size.w, size.h, extent, zoom]);

  const toCanvas = useCallback((wx, wy) => ({
    x: size.w / 2 + wx * ppu + pan.x,
    y: size.h / 2 - wy * ppu + pan.y,
  }), [size.w, size.h, ppu, pan]);

  const fromCanvas = useCallback((cx, cy) => {
    if (ppu === 0) return { x: 0, y: 0 };
    return { x: (cx - size.w / 2 - pan.x) / ppu, y: -(cy - size.h / 2 - pan.y) / ppu };
  }, [size.w, size.h, ppu, pan]);

  // Client (mouse) coordinates -> world coordinates.
  const clientToWorld = useCallback((clientX, clientY) => {
    if (!ref.current) return { x: 0, y: 0 };
    const rect = ref.current.getBoundingClientRect();
    return fromCanvas(clientX - rect.left, clientY - rect.top);
  }, [fromCanvas]);

  const clamp = useCallback(z => Math.max(minZoom, Math.min(maxZoom, z)), [minZoom, maxZoom]);
  const zoomIn = useCallback(() => setZoom(z => clamp(z * 1.2)), [clamp]);
  const zoomOut = useCallback(() => setZoom(z => clamp(z / 1.2)), [clamp]);
  const resetPan = useCallback(() => setPan({ x: 0, y: 0 }), []);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => clamp(z * delta));
  }, [clamp]);

  // Middle-click or Alt+drag pans. Return true when the event was used.
  const startPan = useCallback((e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      panning.current = true;
      last.current = { x: e.clientX, y: e.clientY };
      return true;
    }
    return false;
  }, []);
  const movePan = useCallback((e) => {
    if (!panning.current) return false;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    setPan(p => ({ x: p.x + dx, y: p.y + dy }));
    last.current = { x: e.clientX, y: e.clientY };
    return true;
  }, []);
  const endPan = useCallback(() => { panning.current = false; }, []);

  const plane = {
    size, zoom, setZoom, pan, setPan, ppu, extent,
    toCanvas, fromCanvas, clientToWorld,
    zoomIn, zoomOut, resetPan, onWheel, startPan, movePan, endPan,
  };
  // The ref is returned on its own so render code can pass `plane` around freely.
  return [ref, plane];
}
