// Use the caller's Playwright connection to a single Blood CDP server.
// Each check owns a new context. Finish every operation before releasing its pages.
async function together(items, run) {
  const results = await Promise.allSettled(items.map(run));
  const errors = results.filter(r => r.status === 'rejected').map(r => r.reason);
  if (errors.length) throw new AggregateError(errors, errors.map(e => e.message).join('\n'));
  return results.map(r => r.value);
}

export async function captureMatrix(browser, views) {
  if (!views.length || views.length > 4) throw Error('Expected one to four views');
  const contexts = views.map(async ({ viewport, storageState }) => browser.newContext({ viewport, storageState }));
  try {
    const captures = await together(views, async (view, i) => {
      try {
        const context = await contexts[i];
        const { url, ready } = view;
        const page = await context.newPage();
        let pageError;
        let failedResponses = [];
        page.on('pageerror', error => { pageError ??= error; });
        page.on('response', r => {
          if (r.status() >= 400) {
            failedResponses = [...failedResponses, { status: r.status(), path: new URL(r.url()).pathname }];
          }
        });
        const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
        if (!response?.ok()) throw Error('Navigation failed with status ' + response?.status());
        await ready(page);
        return async () => {
          const png = await page.screenshot({ animations: 'disabled', caret: 'initial' });
          if (pageError) throw Error('View ' + (i + 1) + ': ' + pageError.message, { cause: pageError });
          return { png, failedResponses };
        };
      } catch (cause) {
        throw Error('View ' + (i + 1) + ': ' + cause.message, { cause });
      }
    });
    return await together(captures, capture => capture());
  } finally {
    const opened = await Promise.allSettled(contexts);
    await together(opened.filter(r => r.status === 'fulfilled'), r => r.value.close());
  }
}
