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
    // Un pigeon peut renvoyer la chouette d'où elle vient : on vise le prochain toit du plus
    // court chemin depuis là où elle est, jusqu'à l'étape suivante (chaque pigeon ne frappe qu'une fois).
    for (let essai = 0; ; essai++) {
      expect(essai).toBeLessThan(30)
      const chemin = await page.evaluate(() => window.__jcd.chemin())
      expect(chemin?.length).toBeGreaterThan(0)
      const px = await page.evaluate((t) => window.__jcd.pixelDuToit(t), chemin![0]!)
      await page.mouse.click(px![0]!, px![1]!)
      let suivante = false
      await expect
        .poll(
          async () => {
            const s = await page.evaluate(() => window.__jcd.state())
            suivante = s.etape !== etape
            return suivante || !s.locked
          },
          { timeout: 10_000 },
        )
        .toBe(true)
      if (suivante) break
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
