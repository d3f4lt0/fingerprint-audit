export async function auditEnvironment() {
  const results = {};

  results.webdriver = {
    value: navigator.webdriver,
    risk: navigator.webdriver ? 'HIGH' : 'OK',
    note: 'Automation frameworks set this to true'
  };

  const chromeObj = window.chrome;
  results.chromeRuntime = {
    value: !!(chromeObj && chromeObj.runtime),
    risk: !(chromeObj && chromeObj.runtime) ? 'MEDIUM' : 'OK',
    note: 'Real Chrome always has chrome.runtime; headless often missing'
  };

  const puppeteerArtifacts = [
    '__nightmare', '_phantom', '__webdriver_script_fn',
    '__driver_evaluate', '__webdriver_evaluate',
    '__selenium_evaluate', '__fxdriver_evaluate'
  ];
  const found = puppeteerArtifacts.filter(k => window[k] !== undefined);
  results.automationGlobals = {
    value: found.length > 0 ? found : 'none',
    risk: found.length > 0 ? 'HIGH' : 'OK',
    note: 'Known automation framework global leaks'
  };

  results.headless = {
    plugins: {
      value: navigator.plugins.length,
      risk: navigator.plugins.length === 0 ? 'HIGH' : 'OK',
      note: 'Headless Chrome has 0 plugins; real browsers have 3+'
    },
    languages: {
      value: navigator.languages,
      risk: !navigator.languages || navigator.languages.length === 0 ? 'HIGH' : 'OK',
      note: 'Empty languages array signals headless'
    },
    hardwareConcurrency: {
      value: navigator.hardwareConcurrency,
      risk: navigator.hardwareConcurrency < 2 ? 'MEDIUM' : 'OK',
      note: 'Very low core count unusual in real environments'
    }
  };

  try {
    const perm = await navigator.permissions.query({ name: 'notifications' });
    results.permissionsBehavior = {
      value: perm.state,
      risk: perm.state === 'denied' && Notification.permission === 'default' ? 'HIGH' : 'OK',
      note: 'Mismatch between permissions API and Notification API = headless tell'
    };
  } catch (e) {
    results.permissionsBehavior = { value: 'error', risk: 'UNKNOWN' };
  }

  return results;
}
