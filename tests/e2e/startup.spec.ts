import { test, expect } from '@playwright/test';

test('shows menu and starts the scene', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Biathlon' })).toBeVisible();
  await expect(page.getByText('v1.0.0')).toBeVisible();
  await page.getByRole('button', { name: 'Start race' }).click();
  await expect(page.getByRole('button', { name: 'Start race' })).toBeHidden();
  await page.keyboard.press('m');
  await expect(page.getByText('PRONE')).toBeVisible({ timeout: 5000 });
});
