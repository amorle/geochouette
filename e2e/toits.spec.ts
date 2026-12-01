import { expect, test } from './fixtures'

interface Jcd {
  state: () => { etape: number; locked: boolean }
  chemin: () => number[] | null
  pixelDuToit: (i: number) => number[] | null
}
declare const window: Window & { __jcd: Jcd }

test('sauter de toit en toit du jardin Darcy à Notre-Dame', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/?e2e#/toits')
  await expect(page.getByTestId('toits-cible')).toBeVisible()
  for (let etape = 0; etape < 5; etape++) {
    await expect
      .poll(() => page.evaluate(() => window.__jcd.state()), { timeout: 10_000 })
      .toMatchObject({ etape, locked: false })
    const chemin = await page.evaluate(() => window.__jcd.chemin())
    expect(chemin).not.toBeNull()
    for (const [k, i] of chemin!.entries()) {
      const px = await page.evaluate((t) => window.__jcd.pixelDuToit(t), i)
      await page.mouse.click(px![0]!, px![1]!)
      if (k < chemin!.length - 1)
        await expect.poll(() => page.evaluate(() => window.__jcd.state().locked)).toBe(false)
    }
  }
  await expect(page.getByTestId('result')).toBeVisible({ timeout: 8000 })
  await expect(page.getByTestId('prompt')).toHaveText('Parcours des toits terminé !')
})

test('un saut trop lointain est refusé', async ({ page }) => {
  await page.goto('/?e2e#/toits')
  await expect(page.getByTestId('toits-cible')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__jcd.state().locked)).toBe(false)
  const loin = await page.evaluate(() => {
    const c = window.__jcd.chemin()!
    return c[c.length - 1]!
  })
  const px = await page.evaluate((t) => window.__jcd.pixelDuToit(t), loin)
  await page.mouse.click(px![0]!, px![1]!)
  await expect(page.getByText(/Trop (loin|haut)/)).toBeVisible()
})
