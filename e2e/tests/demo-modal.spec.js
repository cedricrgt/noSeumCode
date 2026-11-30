const { test, expect } = require('@playwright/test');

test.describe('Modale Environnement de Démo & Instructions Stripe Test', () => {

  test('La modale de démo apparaît automatiquement à la première visite et affiche les instructions de test', async ({ page }) => {
    // Vider sessionStorage et localStorage pour simuler un premier visiteur
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.reload();

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 5000 });

    // Vérifier les contenus demandés par l'utilisateur
    await expect(demoModal).toContainText('BIENVENUE SUR NOSEUMCODE');
    await expect(demoModal).toContainText('Inscription & Connexion');
    await expect(demoModal).toContainText('Discord');
    await expect(demoModal).toContainText('Achat d\'un cours');
    await expect(demoModal).toContainText('4242 4242 4242 4242');

    // Vérifier le bouton de fermeture
    const closeBtn = demoModal.locator('button:has-text("TESTER LE SITE EN MODE DÉMO")');
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(demoModal).not.toBeVisible();

    // Vérifier que sessionStorage a enregistré l'affichage pour ne pas réapparaître sur la même session
    const seen = await page.evaluate(() => sessionStorage.getItem('noseum_demo_modal_seen'));
    expect(seen).toBe('true');
  });

  test('Le bouton dans le footer permet de rouvrir la modale de démo à tout moment', async ({ page }) => {
    await page.goto('/');
    
    // Fermer si ouvert
    const demoModal = page.locator('#demo-popover');
    const closeBtn = demoModal.locator('button:has-text("TESTER LE SITE EN MODE DÉMO")');
    if (await demoModal.isVisible()) {
      await closeBtn.click();
    }
    await expect(demoModal).not.toBeVisible();

    // Cliquer sur le lien dans le footer
    const footerDemoBtn = page.locator('button:has-text("Mode Démo & Carte Test")');
    await footerDemoBtn.scrollIntoViewIfNeeded();
    await expect(footerDemoBtn).toBeVisible();
    await footerDemoBtn.click();

    // La modale doit s'ouvrir
    await expect(demoModal).toBeVisible();
    await expect(demoModal.locator('#demo-card-digits')).toContainText('4242 4242 4242 4242');
  });

  test('Le bouton Copier copie le numéro de carte et affiche le feedback visuel', async ({ page }) => {
    await page.goto('/');
    const demoModal = page.locator('#demo-popover');
    if (!await demoModal.isVisible()) {
      const footerDemoBtn = page.locator('button:has-text("Mode Démo & Carte Test")');
      await footerDemoBtn.click();
    }

    const copyBtn = page.locator('#demo-copy-btn');
    await expect(copyBtn).toBeVisible();
    await copyBtn.click();

    await expect(page.locator('#demo-copy-text')).toHaveText('Copié !');
  });

});
