import { expect, test } from './fixtures'

test('rattraper la chouette sur tout le parcours', async ({ page }) => {
  // 11 étapes animées : environ 30 s, au-delà du délai par défaut sur une machine chargée.
  test.setTimeout(60_000)
  await page.goto('/?e2e#/chouette')
  for (let step = 1; step <= 11; step++) {
    const arrow = page.getByTestId('arrow')
    await expect(arrow).toBeVisible({ timeout: 6000 })
    await expect(arrow.locator('img')).toHaveCount(1)
    await arrow.dispatchEvent('pointerdown')
    // Le score est une moyenne : il ne bouge pas forcément, mais ne doit plus être nul.
    await expect(page.getByTestId('score').locator('b')).not.toHaveText('0')
    await expect(page.getByTestId('etape-detail')).toBeVisible({ timeout: 4000 })
    await page.getByTestId('etape-next').click()
  }
  await expect(page.getByTestId('result')).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('La chouette est rentrée !')).toBeVisible()
})

test('toucher un pigeon coûte une vie', async ({ page }) => {
  await page.goto('/?e2e#/chouette')
  for (let step = 1; step <= 3; step++) {
    await expect(page.getByTestId('arrow')).toBeVisible({ timeout: 6000 })
    if (step === 3) break
    await page.getByTestId('arrow').dispatchEvent('pointerdown')
    await page.getByTestId('etape-next').click()
  }
  await page.getByTestId('pigeon').first().dispatchEvent('pointerdown')
  await expect(page.getByLabel('2 vies sur 3')).toBeVisible()
  await expect(page.getByTestId('prompt')).toBeVisible()
})
