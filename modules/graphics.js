export function auditGraphics() {
  const results = {};

  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 50;
  const ctx = canvas.getContext('2d');

  ctx.textBaseline = 'top';
  ctx.font = '14px Arial';
  ctx.fillStyle = '#f60';
  ctx.fillRect(125, 1, 62, 20);
  ctx.fillStyle = '#069';
  ctx.fillText('FingerprintAudit', 2, 15);
  ctx.fillStyle = 'rgba(102,204,0,0.7)';
  ctx.fillText('FingerprintAudit', 4, 17);

  const dataURL = canvas.toDataURL();
  const hash = simpleHash(dataURL);

  results.canvasHash = {
    value: hash,
    raw: dataURL.slice(0, 64) + '...',
    note: 'Unique per GPU+driver combo; spoofed canvases produce identical hashes'
  };

  const gl = document.createElement('canvas').getContext('webgl') ||
             document.createElement('canvas').getContext('experimental-webgl');

  if (gl) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor   = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)   : gl.getParameter(gl.VENDOR);
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

    results.webGL = {
      vendor,
      renderer,
      risk: /swiftshader|llvmpipe|virtualbox|vmware|microsoft basic/i.test(renderer || '')
        ? 'HIGH' : 'OK',
      note: 'SwiftShader/LLVMpipe = virtual/headless GPU — high-risk signal'
    };
  } else {
    results.webGL = { value: 'unavailable', risk: 'HIGH', note: 'WebGL disabled — headless signal' };
  }

  return results;
}

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return hash.toString(16);
}
