import { useState, useMemo, useCallback, useEffect, useRef } from 'react';

/*
 * Shared 2D coordinate plane for lessons: size tracking, zoom, pan and
 * world <-> screen conversion. Attach `svgRef` to the <svg>.
 *
 *   const [svgRef, plane] = usePlane({ extent: 6, initialZoom: 1.2 });
 *   <svg ref={svgRef}>
 *     <PlaneGrid plane={plane} />
 *     <PlaneAxes plane={plane} />
 *   </svg>
 */
export function usePlane({ extent = 6, initialZoom = 1, minZoom = 0.3, maxZoom = 3 } = {}) {
  // The element is state (not a plain ref) so size tracking and wheel zoom
  // re-attach when a lesson swaps the canvas out and back in.
  const [node, setNode] = useState(null);
  const [size, setSize] = useState({ w: 600, h: 400 });
  const [zoom, setZoom] = useState(initialZoom);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panning = useRef(false);
  const last = useRef({ x: 0, y: 0 });

  const clamp = useCallback(z => Math.max(minZoom, Math.min(maxZoom, z)), [minZoom, maxZoom]);

  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[entries.length - 1].contentRect;
      if (width > 0 && height > 0) setSize({ w: width, h: height });
    });
    ro.observe(node);
    // React's onWheel is passive, so preventDefault needs a direct listener.
    const wheel = (e) => {
      e.preventDefault();
      setZoom(z => clamp(z * (e.deltaY > 0 ? 0.9 : 1.1)));
    };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); node.removeEventListener('wheel', wheel); };
  }, [node, clamp]);

  // Pixels per world unit.
  const ppu = useMemo(() => (Math.min(size.w, size.h) / (2 * extent)) * zoom, [size.w, size.h, extent, zoom]);

  const toCanvas = useCallback((wx, wy) => ({
    x: size.w / 2 + wx * ppu + pan.x,
    y: size.h / 2 - wy * ppu + pan.y,
  }), [size.w, size.h, ppu, pan]);

  // Client (mouse) coordinates -> world coordinates.
  const clientToWorld = useCallback((clientX, clientY) => {
    if (!node || ppu === 0) return { x: 0, y: 0 };
    const rect = node.getBoundingClientRect();
    return {
      x: (clientX - rect.left - size.w / 2 - pan.x) / ppu,
      y: -(clientY - rect.top - size.h / 2 - pan.y) / ppu,
    };
  }, [node, size.w, size.h, ppu, pan]);

  const zoomBy = useCallback((f) => setZoom(z => clamp(z * f)), [clamp]);
  const zoomIn = useCallback(() => setZoom(z => clamp(z * 1.2)), [clamp]);
  const zoomOut = useCallback(() => setZoom(z => clamp(z / 1.2)), [clamp]);
  const resetView = useCallback(() => { setPan({ x: 0, y: 0 }); setZoom(initialZoom); }, [initialZoom]);

  // Middle-click or Alt+drag pans; `force` pans anyway (one finger on empty canvas).
  // Returns true when the event was used.
  const startPan = useCallback((e, force = false) => {
    if (force || e.button === 1 || (e.button === 0 && e.altKey)) {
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

  const plane = { size, zoom, pan, ppu, extent, toCanvas, clientToWorld, zoomBy, zoomIn, zoomOut, resetView, startPan, movePan, endPan };
  return [setNode, plane];
}
