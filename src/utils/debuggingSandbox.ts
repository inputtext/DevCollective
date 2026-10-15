export type RuntimeTestResult = {
  label: string;
  passed: boolean;
  detail: string;
};

export type RuntimeRunResult = {
  passed: boolean;
  tests: RuntimeTestResult[];
  output: string;
};

type ChallengeId = 'js-equality' | 'js-array-total' | 'js-async-order';

const RUN_TIMEOUT_MS = 1500;

const SANDBOX_DOCUMENT = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; img-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none';">
</head>
<body>
<script>
(() => {
  const safePostMessage = window.parent.postMessage.bind(window.parent);
  const stringify = (value) => {
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value); } catch { return String(value); }
  };
  window.addEventListener('message', async (event) => {
    if (event.source !== window.parent || !event.data || event.data.type !== 'dc-debug-run') return;
    const { token, challengeId, code } = event.data;
    const tests = [];
    let output = '';
    const add = (label, passed, detail) => tests.push({ label, passed: Boolean(passed), detail });
    try {
      if (typeof code !== 'string' || code.length > 12000) throw new Error('Code must be under 12,000 characters.');
      const fetchUser = (id) => Promise.resolve({ id, name: 'Ada' });
      const execute = new Function('fetchUser', code + '\\n;return { isFive: typeof isFive === "function" ? isFive : undefined, total: typeof total === "function" ? total : undefined, getUserName: typeof getUserName === "function" ? getUserName : undefined };');
      const api = execute(fetchUser);
      if (challengeId === 'js-equality') {
        add('isFive(5) returns true', typeof api.isFive === 'function' && api.isFive(5) === true, 'Expected true for the number 5.');
        add('isFive("5") returns false', typeof api.isFive === 'function' && api.isFive('5') === false, 'Expected false for the string "5".');
        add('Other numbers are rejected', typeof api.isFive === 'function' && api.isFive(6) === false, 'Expected false for 6.');
      } else if (challengeId === 'js-array-total') {
        add('Adds every array value', typeof api.total === 'function' && api.total([2, 3, 4]) === 9, 'Expected total([2, 3, 4]) to equal 9.');
        add('Handles an empty array', typeof api.total === 'function' && api.total([]) === 0, 'Expected total([]) to equal 0.');
        add('Handles a single value', typeof api.total === 'function' && api.total([7]) === 7, 'Expected total([7]) to equal 7.');
      } else if (challengeId === 'js-async-order') {
        let value;
        try { value = typeof api.getUserName === 'function' ? await api.getUserName(1) : undefined; }
        catch (error) { value = error instanceof Error ? 'ERROR: ' + error.message : 'ERROR'; }
        add('Returns the resolved user name', value === 'Ada', 'Expected awaiting getUserName(1) to produce "Ada".');
        add('Returns a promise-compatible result', typeof api.getUserName === 'function' && api.getUserName(1) != null && typeof api.getUserName(1).then === 'function', 'Expected getUserName to return a Promise.');
      } else {
        throw new Error('Unknown challenge.');
      }
      output = tests.every((test) => test.passed) ? 'All runtime tests passed.' : 'Some runtime tests failed. Review the results and try again.';
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      output = 'Execution error: ' + message.slice(0, 300);
      if (!tests.length) add('Code executes without throwing', false, output);
    }
    safePostMessage({ type: 'dc-debug-result', token, result: { passed: tests.length > 0 && tests.every((test) => test.passed), tests, output } }, '*');
  });
})();
</script>
</body>
</html>`;

export function runSandboxedChallenge(challengeId: ChallengeId, code: string): Promise<RuntimeRunResult> {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    const token = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    let settled = false;
    const finish = (result: RuntimeRunResult) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timeout);
      iframe.remove();
      resolve(result);
    };
    const timeout = window.setTimeout(() => {
      finish({
        passed: false,
        output: 'Execution timed out and was stopped. Check for an infinite loop or a function that never resolves.',
        tests: [{ label: 'Completes within the time limit', passed: false, detail: `The run exceeded ${RUN_TIMEOUT_MS} ms and the isolated frame was terminated.` }],
      });
    }, RUN_TIMEOUT_MS);
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow || !event.data || event.data.type !== 'dc-debug-result' || event.data.token !== token) return;
      finish(event.data.result as RuntimeRunResult);
    };
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.position = 'fixed';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.left = '-10000px';
    iframe.style.top = '0';
    iframe.style.border = '0';
    iframe.srcdoc = SANDBOX_DOCUMENT;
    window.addEventListener('message', onMessage);
    iframe.onload = () => {
      iframe.contentWindow?.postMessage({ type: 'dc-debug-run', token, challengeId, code }, '*');
    };
    document.body.appendChild(iframe);
  });
}
