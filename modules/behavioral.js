export function auditBehavioral() {
  const results = {};

  const hasTouch   = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const touchPoints = navigator.maxTouchPoints;

  results.touchSupport = {
    ontouchstart: 'ontouchstart' in window,
    maxTouchPoints: touchPoints,
    risk: hasTouch && touchPoints === 0 ? 'MEDIUM' : 'OK',
    note: 'Inconsistent touch signals suggest spoofed UA on desktop'
  };

  const t1 = performance.now();
  const t2 = performance.now();
  results.timerResolution = {
    value: (t2 - t1).toFixed(6) + 'ms',
    risk: (t2 - t1) === 0 ? 'MEDIUM' : 'OK',
    note: 'Zero-resolution timers indicate some sandboxed/hardened environments'
  };

  results.mouseSupportDeclared = {
    value: typeof MouseEvent !== 'undefined',
    note: 'MouseEvent existence — not conclusive alone'
  };

  results.iframeSandbox = {
    value: window.top !== window.self,
    risk: window.top !== window.self ? 'MEDIUM' : 'OK',
    note: 'Running inside iframe — common in embedded automation flows'
  };

  let devtoolsOpen = false;
  const threshold = 160;
  const start = performance.now();
  // eslint-disable-next-line no-debugger
  debugger;
  devtoolsOpen = (performance.now() - start) > threshold;

  results.devtoolsHeuristic = {
    value: devtoolsOpen,
    note: 'Heuristic only — debugger statement timing gap'
  };

  return results;
}
