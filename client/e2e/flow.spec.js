import { test, expect } from '@playwright/test';

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD to run this test');

test('create a quote, make a proposal, share it and accept it', async ({ page, browser }) => {
  const clientName = `E2E Client ${Date.now()}`;

  await test.step('log in as the admin', async () => {
    await page.goto('/');
    await page.getByPlaceholder('Email').fill(email);
    await page.getByPlaceholder('Password').fill(password);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page.getByRole('heading', { name: 'Packages' })).toBeVisible();
  });

  await test.step('create a quote and submit it', async () => {
    await page.getByRole('button', { name: 'Quotes' }).click();
    await page.getByRole('button', { name: 'New quote' }).click();

    await page.getByLabel('Client name').fill(clientName);
    await page.getByLabel('Client email').fill('e2e@example.com');
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await page.getByLabel(/Web Development - Starter/).check();
    await page.getByLabel(/SEO setup/).check();
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await page.getByLabel('Currency').selectOption('EUR');
    await page.getByLabel('Rush delivery').check();
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await expect(page.getByText('Total in EUR')).toBeVisible();
    await page.getByRole('button', { name: 'Submit quote' }).click();
    await expect(page.getByText('Quote submitted.')).toBeVisible();
    await expect(page.getByText(clientName)).toBeVisible();
  });

  await test.step('create a proposal from a template and edit it', async () => {
    await page.getByRole('button', { name: 'Proposals' }).click();
    const quoteSelect = page.getByRole('combobox').first();
    const quoteId = await quoteSelect
      .locator('option', { hasText: clientName })
      .getAttribute('value');
    await quoteSelect.selectOption(quoteId);
    await page.getByRole('combobox').nth(1).selectOption({ label: 'Web project proposal' });
    await page.getByRole('button', { name: 'Create from template' }).click();    
    await expect(page.getByRole('heading', { name: 'Edit proposal' })).toBeVisible();
    await expect(page.getByText(`Proposal for ${clientName}`).first()).toBeVisible();
    await page.locator('textarea').first().fill('Written by the end-to-end test.');
    await page.getByRole('button', { name: 'Save proposal' }).click();
    await expect(page.getByText('Saved.')).toBeVisible();
  });

  let link;
  await test.step('create a share link', async () => {
    await page.getByRole('button', { name: 'Create share link' }).click();
    link = await page.locator('input[readonly]').inputValue();
    expect(link).toMatch(/\/share\/[0-9a-f]{64}$/);
  });

  const clientPage = await (await browser.newContext()).newPage();

  await test.step('a changed link is rejected', async () => {
    const changed = link.slice(0, -1) + (link.endsWith('a') ? 'b' : 'a');
    await clientPage.goto(changed);
    await expect(clientPage.getByText('This link was not found')).toBeVisible();
  });

  await test.step('the client accepts the proposal', async () => {
    await clientPage.goto(link);
    await expect(
      clientPage.getByRole('heading', { name: `Proposal for ${clientName}` })
    ).toBeVisible();

    await clientPage.getByRole('button', { name: 'Accept proposal' }).click();
    await expect(clientPage.getByText(/Please type your full name/)).toBeVisible();

    await clientPage.getByLabel('Your full name').fill('E2E Tester');
    await clientPage.getByRole('button', { name: 'Accept proposal' }).click();
    await expect(clientPage.getByText('Accepted by E2E Tester')).toBeVisible();
  });

  await test.step('the admin sees the proposal as accepted', async () => {
    await page.getByRole('button', { name: /All proposals/ }).click();
    const row = page.getByRole('row', { name: new RegExp(clientName) });
    await expect(row).toContainText('accepted');
  });
});