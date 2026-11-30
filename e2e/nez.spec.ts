import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'

type Hook = { pixelNearTarget: (dLon: number, dLat: number) => [number, number] | null }

async function tapNear(page: Page, dLon: number, dLat: number) {
  const px = await page.evaluate(
    ([a, b]) => (window as unknown as { __jcd: Hook }).__jcd.pixelNearTarget(a!, b!),
    [dLon, dLat],
  )
  if (!px) throw new Error('trésor introuvable')
  await page.mouse.click(px[0], px[1])
}

test('une partie complète de « Ça monte au nez ! »', async ({ page }) => {
  await page.goto('/?e2e#/nez')

  for (let round = 1; round <= 5; round++) {
    const intro = page.getByTestId('tresor-intro')
    await expect(intro).toBeVisible()
    await expect(intro).toContainText(`Trésor ${round} sur 5`)
    // Avant d'avoir trouvé : la photo seulement, ni nom ni histoire.
    await expect(intro.locator('.fact')).toHaveCount(0)
    await page.getByTestId('intro-go').click()
    await expect(page.getByTestId('prompt')).toHaveText('Retrouve ce lieu')

    await tapNear(page, 0.012, 0)
    await expect(page.getByTestId('heat-name')).not.toHaveText('Renifle la carte')
    await tapNear(page, 0, 0)

    const legend = page.getByTestId('tresor-legend')
    await expect(legend).toBeVisible({ timeout: 5000 })
    await expect(legend).toContainText('Trouvé en 2 essais · +90 pts')
    await expect(legend.locator('.fact').first()).toBeVisible()
    await page.getByTestId('legend-next').click()
  }

  await expect(page.getByTestId('result')).toBeVisible()
  await expect(page.getByTestId('final-score')).toHaveText('90')
})

test('la vignette permet de revoir la photo sans compter un essai', async ({ page }) => {
  await page.goto('/?e2e#/nez')
  await page.getByTestId('intro-go').click()
  await page.getByTestId('thumb').click()
  await expect(page.getByTestId('intro-go')).toHaveText('Retour à la carte')
  await page.getByTestId('intro-go').click()
  await expect(page.getByTestId('nez-tray')).toContainText('Essai 0 / 10')
})
