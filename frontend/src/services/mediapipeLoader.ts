// Robust loader for MediaPipe Hands and Camera
// Avoids bundler (Rollup/Vite) UMD export namespace collisions

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = (e) => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

export async function getMediaPipe(): Promise<{ Hands: any; Camera: any }> {
  // 1. Check if already present on window
  const win = window as any;
  if (win.Hands && win.Camera) {
    return { Hands: win.Hands, Camera: win.Camera };
  }

  // 2. Otherwise load via CDN scripts
  await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
  await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');

  // Wait a tick for execution
  if (!win.Hands || !win.Camera) {
    await new Promise(r => setTimeout(r, 100));
  }

  if (!win.Hands) {
    throw new Error('MediaPipe Hands could not be initialized on window');
  }

  return {
    Hands: win.Hands,
    Camera: win.Camera
  };
}
