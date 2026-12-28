const { test, expect } = require('@playwright/test');

const card = (p, name) => p.locator('.card', { hasText: name });
const qty = (p, name) => card(p, name).locator('.qty-input');
const setQty = async (p, name, n) => { await qty(p, name).fill(String(n)); await qty(p, name).blur(); };
const marks = p => p.locator('#fab-addr');
const openAddr = p => p.click('#fabs [data-act=openAddr]');
const closeAddr = p => p.click('#layer-addr [data-act=close]');
const openBackup = async p => { await p.click('[data-act=settings]'); await p.click('#layer-settings [data-act=openBackup]'); };

async function addressAll(p) {
  await openAddr(p);
  while (await p.locator('#a-next').isEnabled()) await p.click('#a-next');
  await closeAddr(p);
}

test.beforeEach(async ({ page }) => {
  await page.route('**/telegram.org/**', r => r.abort());
  await page.goto('/');
});

test.describe('отметки адресации', () => {
  test.beforeEach(async ({ page }) => {
    await setQty(page, 'Scenius Profile', 4);
    await setQty(page, 'Mythos', 6);
    await setQty(page, 'K-20 B-EYE', 4);
    await addressAll(page);
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('возвращаются после случайного «−» и «+»', async ({ page }) => {
    await card(page, 'Scenius Profile').locator('[data-act=dec]').click();
    await expect(marks(page)).toHaveText('3/13 · U1');
    await card(page, 'Scenius Profile').locator('[data-act=inc]').click();
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('возвращаются, если стереть и заново ввести количество', async ({ page }) => {
    await qty(page, 'Scenius Profile').fill('');
    await qty(page, 'Scenius Profile').fill('4');
    await qty(page, 'Scenius Profile').blur();
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('возвращаются после отмены удаления прибора', async ({ page }) => {
    await card(page, 'Scenius Profile').locator('[data-act=edit]').click();
    await page.click('#e-del');
    await page.click('#e-del');
    await page.click('#toast-btn');
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('возвращаются после отмены замены профиля', async ({ page }) => {
    await openBackup(page);
    await page.click('[data-act=importBackup]');
    await page.click('#toast-btn');
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('возвращаются после отмены сброса библиотеки', async ({ page }) => {
    await page.click('[data-act=settings]');
    await page.click('#s-reset');
    await page.click('#s-reset');
    await page.click('#toast-btn');
    await expect(marks(page)).toHaveText('14/14 · U1');
  });

  test('старая отметка не возвращается, если прибор уже переадресован', async ({ page }) => {
    await card(page, 'Scenius Profile').locator('[data-act=dec]').click();
    await openAddr(page);
    await page.click('#c-btns .addr-btn:has-text("Mythos")');   // Mythos #1 получил новый адрес
    await closeAddr(page);
    await expect(marks(page)).toHaveText('4/13 · U1');
    await card(page, 'Scenius Profile').locator('[data-act=inc]').click();
    await expect(marks(page)).toHaveText('8/14 · U1');           // 4 Scenius + 4 K-20, Mythos с #1 заново
    await openAddr(page);
    await page.click('#a-next');
    await expect(page.locator('#c-name')).toHaveText('Mythos #1');
    await expect(page.locator('#a-count')).toHaveText('Адресовано 14 из 14');
    await page.click('[data-act=undo]');
    await expect(page.locator('#a-next')).toHaveText('Далее: Mythos #1');
  });

  test('не переходят на новую площадку, если все количества обнулены', async ({ page }) => {
    for (const n of ['Scenius Profile', 'Mythos', 'K-20 B-EYE']) await setQty(page, n, 0);
    await setQty(page, 'Scenius Profile', 4);
    await expect(marks(page)).toHaveText('4 шт · U1');
  });

  test('сохраняются после перезагрузки', async ({ page }) => {
    await page.waitForTimeout(400);
    await page.reload();
    await expect(marks(page)).toHaveText('14/14 · U1');
  });
});

test('отметки единственного прибора переживают повторный ввод количества', async ({ page }) => {
  await setQty(page, 'Mythos', 6);
  await addressAll(page);
  await qty(page, 'Mythos').fill('');
  await qty(page, 'Mythos').fill('8');
  await qty(page, 'Mythos').blur();
  await expect(marks(page)).toHaveText('6/8 · U1');
});

test.describe('код профиля', () => {
  const mode = p => card(p, 'K-20 B-EYE').locator('select');

  test('передаёт выбранный режим', async ({ page }) => {
    await mode(page).selectOption('21');
    await openBackup(page);
    await page.click('[data-act=importNew]');
    await expect(page.locator('#prof-name')).toHaveText('Основной');
    await expect(page.locator('#toast-msg')).toContainText('загружен');
    await expect(mode(page)).toHaveValue('21');
  });

  test('старый код без режима загружается', async ({ page }) => {
    await openBackup(page);
    const old = 'DMX1:' + Buffer.from(JSON.stringify({ v: 1, n: 'Старый', f: [['Washes', 'K-20 B-EYE', 750, [35, 21]]], s: [2, 1] })).toString('base64url');
    await page.fill('#b-text', old);
    await page.click('[data-act=importNew]');
    await expect(page.locator('#prof-name')).toHaveText('Старый');
    await expect(mode(page)).toHaveValue('35');
  });
});
