import * as THREE from "three";

export function isSoftwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const str = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|softpipe|Software/i.test(str);
  } catch {
    return false;
  }
}

export function startThreeLoop(
  renderer: THREE.WebGLRenderer,
  isSw: boolean,
  onFrame: (elapsedSec: number, dtSec: number) => void,
  options?: { maxFps?: number },
): () => void {
  let disposed = false;
  let rafId = 0;
  let timerId = 0;
  const startMs = performance.now();
  let lastRenderMs = startMs;
  const minIntervalMs = options?.maxFps ? 1000 / options.maxFps : 0;
  const gl = renderer.getContext() as WebGL2RenderingContext;

  const scheduleNext = () => {
    if (disposed) return;
    if (!isSw) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    const sync =
      typeof gl.fenceSync === "function" ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      timerId = window.setTimeout(() => {
        if (!disposed) rafId = window.requestAnimationFrame(tick);
      }, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (disposed) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.clientWaitSync(sync, 0, 0);
      if (
        status === gl.ALREADY_SIGNALED ||
        status === gl.CONDITION_SATISFIED ||
        status === gl.WAIT_FAILED
      ) {
        gl.deleteSync(sync);
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 80);
      } else {
        timerId = window.setTimeout(poll, 16);
      }
    };
    timerId = window.setTimeout(poll, 16);
  };

  const tick = (now: number) => {
    if (disposed) return;
    const elapsedSinceRender = now - lastRenderMs;
    if (minIntervalMs > 0 && elapsedSinceRender < minIntervalMs - 1) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(0.08, Math.max(0.001, elapsedSinceRender / 1000));
    lastRenderMs = now;
    onFrame((now - startMs) / 1000, dt);
    scheduleNext();
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(timerId);
  };
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m) m.dispose();
      }
    }
  });
}
