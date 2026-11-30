import { expect, test } from './fixtures'

test('affiche les deux jeux et les crédits photos', async ({ page }) => {
  await page.goto('/?e2e')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('GéoChouette')
  await expect(page.getByTestId('card-nez')).toBeVisible()
  await expect(page.getByTestId('card-chouette')).toBeVisible()
  await page.getByText('Crédits photos (Wikimedia Commons)').click()
  await expect(page.getByRole('link', { name: 'La chouette porte-bonheur' })).toBeVisible()
})

test.describe('sans fonds IGN', () => {
  test.use({ network: { ign: false, photos: false } })
  test('prévient et reste jouable sur la carte simplifiée', async ({ page }) => {
    await page.goto('/?e2e')
    await expect(page.getByText('Fonds IGN injoignables')).toBeVisible()
    await page.getByTestId('card-nez').click()
    await expect(page.getByTestId('tresor-intro')).toBeVisible()
  })
})

test.describe('mode sombre du système', () => {
  test.use({ colorScheme: 'dark' })

  test('les fiches restent en thème clair', async ({ page }) => {
    await page.goto('/?e2e#/nez')
    await expect(page.getByTestId('tresor-intro')).toBeVisible()
    await expect(page.locator('html')).not.toHaveClass(/dark/)
    await page.screenshot({ path: 'captures/mobile-sombre-nez.png' })
  })
})
