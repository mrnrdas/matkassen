import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

test('en kund kan beställa en kasse och får ett kvitto med moms och frakt', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1 });
  await expect(page.getByRole('heading', { name: 'Tack för din beställning' })).toBeVisible();
  await expect(kvittorad(page, 'delsumma')).toHaveText('549,00 kr');
  await expect(kvittorad(page, 'frakt')).toHaveText('59,00 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('608,00 kr');
  await expect(kvittorad(page, 'moms')).toHaveText('65,14 kr');
  await expect(kvittorad(page, 'status')).toHaveText('Betald');
});

test('en beställning går att avboka från kvittot', async ({ page }) => {
  await bestall(page);
  await page.getByRole('button', { name: 'Avboka' }).click();
  await expect(kvittorad(page, 'status')).toHaveText('Avbokad');
});

test('rabattkoden VALKOMMEN20 ger 20 procent på kvittot', async ({ page }) => {
  await bestall(page, { kasse: 'vego', antal: 1, rabattkod: 'VALKOMMEN20' });
  await expect(kvittorad(page, 'rabatt')).toHaveText('109,80 kr');
  await expect(kvittorad(page, 'attBetala')).toHaveText('498,20 kr');
});

test('ogiltiga fält visar tydliga svenska felmeddelanden', async ({ page }) => {
  await bestall(page, { epost: 'anna.example.com' });
  await expect(page.getByRole('alert')).toHaveText('E-postadressen ser inte ut att stämma.');

  await bestall(page, { postnummer: '90325' });
  await expect(page.getByRole('alert')).toHaveText('Vi levererar tyvärr inte till det postnumret.');

  await bestall(page, { antal: 4 });
  await expect(page.getByRole('alert')).toHaveText('Du kan beställa mellan 1 och 3 kassar.');
});
