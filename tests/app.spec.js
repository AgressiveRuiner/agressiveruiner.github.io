const { test, expect } = require('@playwright/test');

const card = (p, name) => p.locator('.card', { hasText: name });
const qty = (p, name) => card(p, name).locator('.qty-input');
const setQty = async (p, name, n) => { await qty(p, name).fill(String(n)); await qty(p, name).blur(); };
const marks = p => p.locator('#fab-addr');
const openAddr = p => p.click('#fabs [data-act=openAddr]');
const closeAddr = p => p.click('#layer-addr [data-act=close]');
const openBackup = async p => { await p.click('[data-act=settings]'); await p.click('#layer-settings [data-act=openBackup]'); };

const toggleLock = async p => { await openAddr(p); await p.click('#a-lock'); await closeAddr(p); };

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

  test('возвращаются после случайного «−» и «+» без закрепления', async ({ page }) => {
    await toggleLock(page);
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
    await toggleLock(page);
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

test.describe('закрепление адресов', () => {
  /* [{ name, a, end, locked }] по универсам из списка на главном экране */
  const rows = p => p.evaluate(() => [...document.querySelectorAll('#result-area .plist')].flatMap(l => {
    const u = +l.previousElementSibling.previousElementSibling.children[0].textContent.match(/Universe (\d+)/)[1];
    return [...l.querySelectorAll('.prow')].map(r => {
      const t = r.children[0].textContent, [, a, end] = r.children[1].textContent.match(/(\d+)–(\d+)/);
      return { name: t.trim(), at: u + ':' + a, u, a: +a, end: +end, locked: !!r.querySelector('.lk') };
    });
  }));
  const at = async p => Object.fromEntries((await rows(p)).map(r => [r.name, r.at]));
  const step = (p, name, act) => card(p, name).locator(`[data-act=${act}]`).click();
  const frame = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const rig = async p => {
    await setQty(p, 'Scenius Profile', 4);
    await setQty(p, 'Mythos', 6);
    await setQty(p, 'K-20 B-EYE', 4);
  };

  test('добавленный прибор встаёт после адресованных, остальные на месте', async ({ page }) => {
    await rig(page); await addressAll(page);
    const before = await at(page);
    await step(page, 'Scenius Profile', 'inc');
    await expect(marks(page)).toHaveText('14/15 · U1');
    expect(await at(page)).toEqual({ ...before, 'Scenius Profile #5': '1:469' });
  });

  test('удаление прибора не сдвигает остальные, в том числе после перезагрузки', async ({ page }) => {
    await rig(page); await addressAll(page);
    const before = await at(page);
    await step(page, 'Scenius Profile', 'dec');
    await expect(marks(page)).toHaveText('13/13 · U1');
    delete before['Scenius Profile #4'];
    expect(await at(page)).toEqual(before);
    await page.waitForTimeout(400);
    await page.reload();
    await expect(marks(page)).toHaveText('13/13 · U1');
    expect(await at(page)).toEqual(before);
  });

  test('отметка вразнобой не двигает неадресованные приборы', async ({ page }) => {
    await setQty(page, 'Mythos', 17);          // 510 каналов: следующий прибор уходит в U2
    await setQty(page, 'Stormy', 1);
    await setQty(page, 'Blinder BIS', 3);
    await page.click('#result-area [data-act=openOrder]');
    await page.click('[data-act=toggleNewUni][data-cat=Strobes]');
    await page.click('#layer-order [data-act=close]');
    const before = await at(page);
    for (const n of ['Stormy', 'Blinder BIS', 'Mythos', 'Blinder BIS']) {
      await openAddr(page);
      await page.click(`#c-btns .addr-btn:has-text("${n}")`);
      await closeAddr(page);
      await frame(page);
      expect(await at(page)).toEqual(before);
    }
  });

  test('отключение сдвигает адреса подряд, включение возвращает', async ({ page }) => {
    await rig(page); await addressAll(page);
    await step(page, 'Scenius Profile', 'inc');
    await frame(page);
    const locked = await at(page);
    await toggleLock(page);
    await expect(marks(page)).toHaveText('4/15 · U1');
    expect((await at(page))['Scenius Profile #5']).toBe('1:149');
    await toggleLock(page);
    await expect(marks(page)).toHaveText('14/15 · U1');
    expect(await at(page)).toEqual(locked);
  });

  test('смена режима снимает отметки только у этого прибора', async ({ page }) => {
    await rig(page); await addressAll(page);
    const before = await at(page);
    await card(page, 'K-20 B-EYE').locator('select').selectOption('21');
    await expect(marks(page)).toHaveText('10/14 · U1');
    const after = await at(page);
    for (const n of Object.keys(before).filter(n => !n.startsWith('K-20'))) expect(after[n]).toBe(before[n]);
  });

  test('перестановка групп и начальный адрес не трогают адресованные', async ({ page }) => {
    await rig(page); await addressAll(page);
    const before = await at(page);
    await page.click('#result-area [data-act=openOrder]');
    await page.click('[data-act=moveCat][data-cat=Washes][data-v="-1"]');
    await page.click('#layer-order [data-act=close]');
    await page.click('[data-act=settings]');
    await page.fill('#s-addr', '100');
    await page.click('[data-act=saveSettings]');
    await frame(page);
    expect(await at(page)).toEqual(before);
  });

  test('сброс прогресса снова ставит адреса подряд', async ({ page }) => {
    await rig(page); await addressAll(page);
    await step(page, 'Scenius Profile', 'dec');
    await openAddr(page); await page.click('[data-act=resetProgress]'); await closeAddr(page);
    await expect(marks(page)).toHaveText('13 шт · U1');
    expect((await at(page))['Mythos #1']).toBe('1:112');
  });

  test('случайные изменения: без наложений, отмеченные не двигаются', async ({ page }) => {
    const names = ['Scenius Profile', 'Mythos', 'K-20 B-EYE', 'Stormy', 'Blinder BIS'];
    let seed = 7;
    const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % 9973 % n;
    await rig(page);
    for (let k = 0; k < 70; k++) {
      const prev = (await rows(page)).filter(r => r.locked), op = rnd(4), n = names[rnd(names.length)];
      if (op === 0) await step(page, n, 'dec');
      else if (op === 1) await setQty(page, n, rnd(9));
      else if (op === 2) await step(page, n, 'inc');
      else if (await page.locator('#fabs').isVisible()) {
        await openAddr(page);
        for (let j = 0; j < 3 && await page.locator('#a-next').isEnabled(); j++) await page.click('#a-next');
        await closeAddr(page);
      }
      await frame(page);
      const now = await rows(page), pos = new Map(now.map(r => [r.name, r]));
      now.forEach((r, i) => {
        expect(r.end).toBeLessThanOrEqual(512);
        if (i && now[i - 1].u === r.u) expect(r.a).toBeGreaterThan(now[i - 1].end);
      });
      for (const r of prev) if (pos.has(r.name)) expect(pos.get(r.name)).toEqual(r);
    }
  });
});

test.describe('язык', () => {
  const cyrillic = /[А-Яа-яЁё]/;
  const pickLang = async (p, l) => { await p.click('header [data-act=settings]'); await p.click(`[data-act=lang][data-v=${l}]`); };
  /* видимый текст и подписи для экранного диктора, кроме названий языков */
  const leftovers = p => p.evaluate(() => {
    const out = [];
    document.querySelectorAll('body *:not(script):not(style)').forEach(el => {
      if (el.closest('[data-act=lang]')) return;
      for (const n of el.childNodes) if (n.nodeType === 3) out.push(n.data);
      for (const a of ['aria-label', 'placeholder']) out.push(el.getAttribute(a) || '');
    });
    return out.filter(x => /[А-Яа-яЁё]/.test(x));
  });

  for (const [l, word] of [['en', 'Settings'], ['ro', 'Setări']]) {
    test(`${l}: на экранах не остаётся русского`, async ({ page }) => {
      await pickLang(page, l);
      await expect(page.locator('html')).toHaveAttribute('lang', l);
      await expect(page.locator('#layer-settings .t')).toHaveText(word);
      await page.click('#layer-settings [data-act=openOrder]');
      expect(await leftovers(page)).toEqual([]);
      await page.click('#layer-order [data-act=close]');
      await setQty(page, 'Scenius Profile', 20);
      expect(await leftovers(page)).toEqual([]);
      await page.click('#fabs [data-act=openPwr]');
      expect(await leftovers(page)).toEqual([]);
      await page.click('#layer-pwr [data-act=close]');
      await openAddr(page);
      await page.click('[data-act=toggleDip]');
      await page.click('#a-next');
      await page.click('#a-lock');
      expect(await leftovers(page)).toEqual([]);
      await closeAddr(page);
      await page.click('#prof-chip');
      await page.click('[data-act=pfNew]');
      expect(await leftovers(page)).toEqual([]);
      await page.click('#layer-profiles [data-act=close]');
      await card(page, 'Mythos').locator('[data-act=edit]').click();
      await page.click('#e-del');
      expect(await leftovers(page)).toEqual([]);
      await page.click('#e-del');
      await expect(page.locator('#toast')).not.toHaveText(cyrillic);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('lang', l);
    });
  }

  test('возвращается русский', async ({ page }) => {
    await pickLang(page, 'ro');
    await page.click('[data-act=lang][data-v=ru]');
    await page.click('#layer-settings [data-act=saveSettings]');
    await expect(page.locator('#prof-name')).toHaveText('Основной');
    await expect(page.locator('.add-btn')).toContainText('Новый прибор');
    await expect(card(page, 'Mythos')).toContainText('750 Вт');
  });

  for (const [locale, l] of [['ro-MD', 'ro'], ['en-US', 'en'], ['de-DE', 'en'], ['ru-RU', 'ru']]) {
    test.describe(locale, () => {
      test.use({ locale });
      test(`язык телефона ${locale}: ${l}`, async ({ page }) => {
        await expect(page.locator('html')).toHaveAttribute('lang', l);
      });
    });
  }
});
