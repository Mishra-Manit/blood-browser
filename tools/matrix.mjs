// Use the caller's Playwright connection to one Blood CDP server.
async function together(items, run) {
  // Finish every operation before closing any contexts, even if one view fails.
  const results = await Promise.allSettled(items.map(run));
  const errors = results.flatMap((r, i) => r.status === 'rejected'
    ? [Error('View ' + (i + 1) + ': ' + (r.reason?.message ?? r.reason), { cause: r.reason })]
    : []);
  if (errors.length) throw new AggregateError(errors, errors.map(e => e.message).join('\n'));
  return results.map(r => r.value);
}

async function describeFailures(page, failures) {
  if (!failures.length) return [];
  // Only attribute an error when the resource timeline is unambiguous. A preload
  // and a real script request can share a URL. Never return query parameters.
  const sources = await page.evaluate(urls => urls.map(url => {
    const entries = performance.getEntriesByName(url, 'resource');
    return entries.length === 1 ? entries[0].initiatorType : null;
  }), failures.map(f => f.url));
  return failures.map(({ url, status }, i) => ({
    status, path: new URL(url).pathname, initiator: sources[i] || null
  }));
}

// Playwright page.evaluate has no timeout. Closing the owned context in
// captureMatrix's finally also cancels an evaluation still waiting on the page.
async function bounded(work, timeout, stage) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error(stage + ' timed out after ' + timeout + ' ms')), timeout);
  });
  try {
    return await Promise.race([work, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

async function prepare(context, { url, ready, timeout }) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
  const navigationTimeout = timeout ?? (local ? 90000 : 30000);
  timeout ??= 30000;
  if (!Number.isInteger(timeout) || timeout <= 0 || timeout > 2147483647)
    throw Error('Expected a positive timeout in milliseconds');
  const page = await context.newPage();
  let pageError;
  let failures = [];
  page.on('pageerror', error => { pageError ??= error; });
  page.on('response', r => {
    if (r.status() >= 400) failures = [...failures, { status: r.status(), url: r.url() }];
  });
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: navigationTimeout });
  if (!response?.ok()) throw Error('Navigation failed with status ' + response?.status());
  if (await bounded(ready(page), timeout, 'Readiness') === false) throw Error('Readiness check returned false');
  return async () => {
    const png = await page.screenshot({ animations: 'disabled', caret: 'initial', timeout });
    const failedResponses = await bounded(describeFailures(page, failures), timeout, 'Resource timing');
    if (pageError) throw pageError;
    return { png, failedResponses };
  };
}

export async function captureMatrix(browser, views) {
  if (!views.length || views.length > 4) throw Error('Expected one to four views');
  const contexts = views.map(async ({ viewport, storageState }) => browser.newContext({ viewport, storageState }));
  try {
    const captures = await together(contexts, async (context, i) => prepare(await context, views[i]));
    return await together(captures, capture => capture());
  } finally {
    const opened = await Promise.allSettled(contexts);
    await together(opened, async r => {
      if (r.status === 'fulfilled') await r.value.close();
    });
  }
}
