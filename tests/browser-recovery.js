async page => {
  await page.evaluate(() => {
    const original = window.__TAURI_INTERNALS__.invoke;
    let fail = true;
    window.__TAURI_INTERNALS__.invoke = (cmd, args, options) => {
      if (cmd === 'ai_request' && args.prompt.includes('Ask one concise') && fail) { fail = false; throw new Error('Network request failed. Check your connection and retry'); }
      return original(cmd, args, options);
    };
  });
  const answer = 'The questionnaire found a preference for quiet spaces.';
  await page.getByRole('textbox', { name: 'Your answer' }).fill(answer);
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await page.getByRole('alert').waitFor();
  const preserved = await page.getByRole('textbox', { name: 'Your answer' }).inputValue();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await page.getByRole('textbox', { name: 'Your follow-up answer' }).waitFor();
  return { preserved, recovered: true };
}
