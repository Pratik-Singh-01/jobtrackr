// End-to-end smoke test: drives the real UI in headless Chrome and saves README screenshots.
// Prereqs: docker compose up -d, npm run seed, npm run dev:server, npm run dev:client.
// Run: cd e2e && npm install && CHROME_PATH=/path/to/chrome npm test
import { chromium } from 'playwright-core';
const shots = process.argv[2];
const BASE = 'http://localhost:5173';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const step = (s) => console.log('✔', s);

// 1. Unauthenticated → redirected to login
await page.goto(BASE + '/');
await page.waitForURL('**/login'); step('protected route redirects to /login');
await page.screenshot({ path: `${shots}/login.png` });

// 2. Wrong password shows error
await page.fill('#email', 'demo@jobtrackr.dev'); await page.fill('#password', 'wrong');
await page.click('button[type=submit]');
await page.getByText('Invalid email or password').waitFor(); step('wrong password shows server error');

// 3. Register validation
await page.goto(BASE + '/register');
await page.click('button[type=submit]');
await page.getByText('Name must be at least 2 characters').waitFor(); step('register client validation');

// 4. Login demo
await page.goto(BASE + '/login');
await page.fill('#email', 'demo@jobtrackr.dev'); await page.fill('#password', 'Demo1234');
await page.click('button[type=submit]');
await page.waitForURL(BASE + '/'); await page.getByText('Frigga Cloud Labs', { exact: true }).waitFor(); step('login → dashboard with seeded data');
await page.screenshot({ path: `${shots}/dashboard.png` });

// 5. Filter by stat card
await page.click('.stat-interview');
await page.waitForURL('**status=interview'); await page.waitForTimeout(400);
const rows = await page.locator('tbody tr').count();
if (rows !== 2) throw new Error('expected 2 interview rows, got ' + rows); step('status filter (2 interview rows)');
await page.screenshot({ path: `${shots}/filtered.png` });

// 6. Search (debounced)
await page.click('.stat:first-child');
await page.fill('input[type=search]', 'quantix'); await page.waitForTimeout(800);
if ((await page.locator('tbody tr').count()) !== 1) throw new Error('search failed'); step('debounced search');
await page.fill('input[type=search]', ''); await page.waitForTimeout(800);

// 7. Create with validation
await page.click('text=+ Add application');
await page.fill('#jobUrl', 'not a url'); await page.click('button[type=submit]');
await page.getByText('Company is required').waitFor(); await page.getByText(/valid URL/).waitFor();
await page.screenshot({ path: `${shots}/form-validation.png` }); step('create form validation');
await page.fill('#company', 'E2E Test Co'); await page.fill('#role', 'QA Intern'); await page.fill('#jobUrl', 'https://e2e.example.com');
await page.click('button[type=submit]');
await page.waitForURL(BASE + '/'); await page.getByText('E2E Test Co', { exact: true }).waitFor(); step('create application');

// 8. Inline status change updates stats
const offerBefore = Number(await page.locator('.stat-offer .stat-value').textContent());
await page.locator('tr', { hasText: 'E2E Test Co' }).locator('select').selectOption('offer');
await page.waitForFunction((n) => Number(document.querySelector('.stat-offer .stat-value').textContent) === n + 1, offerBefore);
step('inline status change updates stats');

// 9. Edit
await page.locator('tr', { hasText: 'E2E Test Co' }).getByText('Edit').click();
await page.waitForURL('**/edit'); await page.locator('#company').waitFor();
if ((await page.inputValue('#company')) !== 'E2E Test Co') throw new Error('edit not prefilled');
await page.fill('#notes', 'Edited via e2e'); await page.click('button[type=submit]');
await page.waitForURL(BASE + '/'); step('edit application');

// 10. Delete
page.once('dialog', (d) => d.accept());
await page.locator('tr', { hasText: 'E2E Test Co' }).getByText('Delete').click();
await page.getByText('E2E Test Co', { exact: true }).waitFor({ state: 'detached' }); step('delete application');

// 11. Refresh keeps session; 404 page; mobile view
await page.reload(); await page.getByText('Frigga Cloud Labs', { exact: true }).waitFor(); step('session persists on reload');
await page.goto(BASE + '/nope'); await page.getByText('404').waitFor(); step('404 page');
await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + '/');
await page.getByText('Frigga Cloud Labs', { exact: true }).waitFor(); await page.screenshot({ path: `${shots}/mobile.png`, fullPage: true }); step('mobile layout');

// 12. Logout
await page.setViewportSize({ width: 1280, height: 800 });
await page.click('text=Log out'); await page.waitForURL('**/login'); step('logout');

const real = errors.filter((e) => !e.includes('401'));
console.log(real.length ? 'Console errors:\n' + real.join('\n') : 'No console errors');
await browser.close();
