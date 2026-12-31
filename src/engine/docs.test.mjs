import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('the public README holds the setup steps and no list of open security work', () => {
  const t = readFileSync('README.md', 'utf8');
  expect(t).toMatch(/npm install|npm ci/); expect(t).toMatch(/## Security/);
  expect(t).not.toMatch(/now that sign-ups are public|still to check|leaked-password|CAPTCHA|custom SMTP/i);
});
