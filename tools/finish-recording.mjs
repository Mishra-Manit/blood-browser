// Finish the current agent-browser recording in the same session and namespace.
import { setTimeout as delay } from 'node:timers/promises';
import { execFileSync } from 'node:child_process';

const [condition] = process.argv.slice(2);
if (!condition) throw Error('Pass a JavaScript expression for the final visible result');
function run(...args) {
  return execFileSync('agent-browser', args, {
    encoding: 'utf8', timeout: args[0] === 'record' ? 60000 : 15000, killSignal: 'SIGKILL'
  });
}

try {
  // A pending page promise can block stop in the same CDP session.
  // Sample between separate commands so the browser can paint and send frames.
  const deadline = performance.now() + 10000;
  let stableSince;
  while (true) {
    const ready = run('eval', `Boolean(${condition}) && !document.getAnimations().some(a =>
      a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime))`);
    const now = performance.now();
    if (ready.trim() !== 'true') stableSince = undefined;
    else if (stableSince === undefined) stableSince = now;
    else if (now - stableSince >= 350) break;
    if (now >= deadline) throw Error('Final view timed out');
    await delay(100);
  }
} finally {
  // A failed assertion must leave a playable failure clip and a failing exit code.
  process.stdout.write(run('record', 'stop'));
}
