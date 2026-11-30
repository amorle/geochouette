import { expect, test } from './fixtures'

/**
 * Captures d'écran des écrans clés, pour relecture visuelle (skill « tester-le-jeu »).
 * Lancement : CAPTURES=1 npx playwright test captures
 */
test.skip(!process.env.CAPTURES, 'Captures désactivées (CAPTURES=1 pour les générer)')

test('captures des écrans clés', async ({ page }, info) => {
  const shot = (name: string) =>
    page.screenshot({ path: `captures/${info.project.name}-${name}.png` })

  await page.goto('/?e2e')
  await expect(page.getByTestId('card-nez')).toBeVisible()
  await page.waitForTimeout(600)
  await shot('01-accueil')

  await page.getByTestId('card-nez').click()
  await expect(page.getByTestId('tresor-intro')).toBeVisible()
  await page.waitForTimeout(400)
  await shot('02-nez-photo')
  await page.getByTestId('intro-go').click()
  const tap = async (d: number) => {
    const px = await page.evaluate(
      (dd) =>
        (
          window as unknown as { __jcd: { pixelNearTarget: (a: number, b: number) => number[] } }
        ).__jcd.pixelNearTarget(dd, 0),
      d,
    )
    await page.mouse.click(px[0]!, px[1]!)
  }
  await tap(0.004)
  await tap(0.0015)
  await page.waitForTimeout(400)
  await shot('03-nez-chaud')
  await tap(0)
  await expect(page.getByTestId('tresor-legend')).toBeVisible({ timeout: 5000 })
  await page.waitForTimeout(400)
  await shot('04-nez-legende')

  await page.goto('/?e2e#/chouette')
  for (let i = 0; i < 3; i++) {
    await expect(page.getByTestId('arrow')).toBeVisible({ timeout: 6000 })
    if (i === 2) break
    await page.getByTestId('arrow').dispatchEvent('pointerdown')
    if (i === 0) {
      await expect(page.getByTestId('etape-detail')).toBeVisible({ timeout: 4000 })
      await page.waitForTimeout(400)
      await shot('06-chouette-etape')
    }
    await page.getByTestId('etape-next').click()
  }
  await page.waitForTimeout(300)
  await shot('05-chouette')
})
