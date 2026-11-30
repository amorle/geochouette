import { expect, test } from './fixtures'

test('visite express : parcours optimisé, étape par étape', async ({ page }) => {
  await page.goto('/?e2e')
  await page.getByTestId('card-visite').click()
  await expect(page.getByTestId('visite-bilan')).toContainText(/km · \d h \d\d/)
  await expect(page.getByTestId('visite-pin')).toHaveCount(12)
  await expect(page.getByTestId('visite-nom')).toHaveText('Jardin Darcy')
  await page.getByTestId('visite-suivante').click()
  await expect(page.getByTestId('visite-etape')).toContainText('Étape 2 sur 12')
  await page.getByRole('button', { name: /^Étape 12 :/ }).dispatchEvent('click')
  await expect(page.getByTestId('visite-etape')).toContainText('Étape 12 sur 12')
  await page.screenshot({ path: `captures/${test.info().project.name}-visite.png` })
})

test('visite express : option puits de Moïse et lac Kir', async ({ page }) => {
  await page.goto('/?e2e#/visite')
  await expect(page.getByTestId('visite-pin')).toHaveCount(12)
  const avant = await page.getByTestId('visite-bilan').innerText()
  await page.getByTestId('visite-options').click()
  await expect(page.getByTestId('visite-pin')).toHaveCount(14)
  await expect(page.getByTestId('visite-bilan')).not.toHaveText(avant)
  await expect(page.getByRole('button', { name: /puits de Moïse/ })).toBeAttached()
  await page.screenshot({ path: `captures/${test.info().project.name}-visite-options.png` })
})
