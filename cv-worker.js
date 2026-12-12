// OpenCV.js runs in this Web Worker so its 10 MB load and per-frame work never block the page.
// The page sends a small RGBA frame; the worker returns lighting stats and (optionally) a Canny edge image.
const OPENCV_URL = 'https://docs.opencv.org/4.10.0/opencv.js';
let cv = null;

function ready(mod) {
  // OpenCV's module object has its own .then(); never hand it to a Promise
  // (resolving a Promise with it loops forever). Strip it once we have the real object.
  try { delete mod.then; } catch (e) { mod.then = undefined; }
  cv = mod;
  postMessage({ type: 'ready' });
}

try {
  importScripts(OPENCV_URL);
  const mod = self.cv;
  if (mod && mod.Mat) ready(mod);
  else if (mod) {
    const prev = mod.onRuntimeInitialized;
    mod.onRuntimeInitialized = () => { if (prev) prev(); ready(mod); };
    // some builds expose a thenable instead of calling onRuntimeInitialized
    if (typeof mod.then === 'function') mod.then(m => { if (!cv) ready(m && m.Mat ? m : mod); });
  } else postMessage({ type: 'error', message: 'OpenCV.js did not define cv' });
} catch (e) {
  postMessage({ type: 'error', message: String(e && e.message || e) });
}

onmessage = ({ data }) => {
  if (data.type !== 'frame' || !cv) return;
  const t0 = performance.now();
  const { width, height, buffer, wantLight, roi, edges, lo, hi } = data;
  const mats = [];
  const keep = m => (mats.push(m), m);
  const out = { type: 'result', light: null, edges: null, width, height };
  try {
    const src = keep(cv.matFromImageData(new ImageData(new Uint8ClampedArray(buffer), width, height)));
    const gray = keep(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

    if (wantLight) {
      const region = roi ? keep(gray.roi(new cv.Rect(roi.x, roi.y, roi.w, roi.h))) : gray;
      const mean = keep(new cv.Mat()), sd = keep(new cv.Mat());
      cv.meanStdDev(region, mean, sd);
      out.light = { mean: mean.data64F[0], sd: sd.data64F[0] };
    }

    if (edges) {
      const blur = keep(new cv.Mat()), canny = keep(new cv.Mat()), rgba = keep(new cv.Mat());
      cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
      cv.Canny(blur, canny, lo, hi);
      cv.cvtColor(canny, rgba, cv.COLOR_GRAY2RGBA);
      out.edges = new Uint8ClampedArray(rgba.data).buffer;   // copy out before the Mat is freed
    }
  } catch (e) {
    out.error = String(e && e.message || e);
  } finally {
    for (const m of mats.reverse()) m.delete();   // free every Mat we allocated
  }
  out.ms = performance.now() - t0;
  postMessage(out, out.edges ? [out.edges] : []);
};
