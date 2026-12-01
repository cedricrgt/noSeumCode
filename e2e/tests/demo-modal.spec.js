const { test, expect } = require('@playwright/test');

test.describe('Modale Environnement de Démo & Instructions Stripe Test', () => {

  test('Apparaît automatiquement à la première visite, expose toutes les instructions et ne réapparaît pas dans la même session après rechargement', async ({ page }) => {
    await page.goto('/');

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 4000 });

    // Vérification stricte de l'ensemble des informations promises au visiteur
    await expect(demoModal.locator('.demo-badge')).toHaveText(/ENVIRONNEMENT DE DÉMONSTRATION/);
    await expect(demoModal).toContainText('BIENVENUE SUR NOSEUMCODE');
    await expect(demoModal).toContainText('Inscription & Connexion');
    await expect(demoModal).toContainText('Serveur Discord');
    await expect(demoModal).toContainText("Achat d'un cours (Stripe Test)");
    await expect(demoModal.locator('#demo-card-digits')).toHaveText('4242 4242 4242 4242');
    await expect(demoModal).toContainText('Date future');
    await expect(demoModal).toContainText('Code CVC');
    await expect(demoModal).toContainText('Nom du titulaire');

    // Fermeture via le bouton principal sans cocher l'exclusion permanente
    const neverShowCheckbox = demoModal.locator('#demo-never-show-again');
    await expect(neverShowCheckbox).not.toBeChecked();

    const ctaCloseBtn = demoModal.locator('button:has-text("TESTER LE SITE EN MODE DÉMO")');
    await ctaCloseBtn.click();
    await expect(demoModal).toBeHidden();

    // Vérification de l'état exact du stockage navigateur
    const storageState = await page.evaluate(() => ({
      sessionSeen: sessionStorage.getItem('noseum_demo_modal_seen'),
      localDismissed: localStorage.getItem('noseum_demo_modal_dismissed'),
    }));
    expect(storageState.sessionSeen).toBe('true');
    expect(storageState.localDismissed).toBeNull();

    // Preuve comportementale : rechargement complet et navigation vers une autre page
    await page.reload();
    await page.waitForTimeout(1100); // Au-delà du délai d'auto-ouverture de 600ms
    await expect(demoModal).toBeHidden();

    await page.goto('/workshops.html');
    await page.waitForTimeout(1100);
    await expect(page.locator('#demo-popover')).toBeHidden();
  });

  test('Respecte la case "Ne plus afficher ce message" entre deux sessions (localStorage) et permet de révoquer ce choix', async ({ page }) => {
    await page.goto('/');

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 4000 });

    const neverShowCheckbox = demoModal.locator('#demo-never-show-again');
    await neverShowCheckbox.check();
    await expect(neverShowCheckbox).toBeChecked();

    await demoModal.locator('button:has-text("TESTER LE SITE EN MODE DÉMO")').click();
    await expect(demoModal).toBeHidden();

    expect(await page.evaluate(() => localStorage.getItem('noseum_demo_modal_dismissed'))).toBe('true');

    // Simulation d'une nouvelle session navigateur (sessionStorage purgé + rechargement)
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.waitForTimeout(1100);
    await expect(demoModal).toBeHidden();

    // Réouverture manuelle via le footer : la case doit refléter la préférence enregistrée
    const footerDemoBtn = page.locator('button:has-text("Mode Démo & Carte Test")');
    await footerDemoBtn.scrollIntoViewIfNeeded();
    await footerDemoBtn.click();
    await expect(demoModal).toBeVisible();
    await expect(neverShowCheckbox).toBeChecked();

    // Décocher l'option et fermer doit révoquer l'exclusion permanente
    await neverShowCheckbox.uncheck();
    await demoModal.locator('button:has-text("TESTER LE SITE EN MODE DÉMO")').click();
    await expect(demoModal).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('noseum_demo_modal_dismissed'))).toBeNull();

    // Une future session affiche à nouveau la modale automatiquement
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(demoModal).toBeVisible({ timeout: 4000 });
  });

  test('Se ferme proprement via le bouton croix (×) et via la touche clavier Escape', async ({ page }) => {
    await page.goto('/');

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 4000 });

    // 1. Fermeture via le bouton croix (×)
    const closeIconBtn = demoModal.locator('.popover__close');
    await expect(closeIconBtn).toBeVisible();
    await closeIconBtn.click();
    await expect(demoModal).toBeHidden();
    expect(await page.evaluate(() => sessionStorage.getItem('noseum_demo_modal_seen'))).toBe('true');

    // Vérifie qu'elle reste bien fermée au rechargement
    await page.reload();
    await page.waitForTimeout(1100);
    await expect(demoModal).toBeHidden();

    // 2. Réouverture puis fermeture via la touche clavier Escape (WCAG 2.2)
    const footerDemoBtn = page.locator('button:has-text("Mode Démo & Carte Test")');
    await footerDemoBtn.scrollIntoViewIfNeeded();
    await footerDemoBtn.click();
    await expect(demoModal).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(demoModal).toBeHidden();
  });

  test('Se rouvre à la demande depuis le lien du footer et depuis le bandeau #dev-env-indicator (souris et clavier)', async ({ page }) => {
    await page.goto('/');

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 4000 });
    await page.keyboard.press('Escape');
    await expect(demoModal).toBeHidden();

    // 1. Bouton "Mode Démo & Carte Test" dans le footer
    const footerDemoBtn = page.locator('button:has-text("Mode Démo & Carte Test")');
    await footerDemoBtn.scrollIntoViewIfNeeded();
    await footerDemoBtn.click();
    await expect(demoModal).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(demoModal).toBeHidden();

    // 2. Bandeau #dev-env-indicator (affiché sur l'environnement de staging) : clic souris + clavier Enter
    const devIndicator = page.locator('#dev-env-indicator');
    await page.evaluate(() => {
      const el = document.getElementById('dev-env-indicator');
      if (el) el.style.display = 'flex';
    });
    await expect(devIndicator).toBeVisible();
    await expect(devIndicator).toHaveAttribute('role', 'button');
    await expect(devIndicator).toHaveAttribute('tabindex', '0');

    await devIndicator.click();
    await expect(demoModal).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(demoModal).toBeHidden();

    await devIndicator.focus();
    await page.keyboard.press('Enter');
    await expect(demoModal).toBeVisible();
  });

  test('Copie réellement 4242424242424242 dans le presse-papier et restaure le libellé même après double-clic rapide', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.evaluate(() => navigator.clipboard.writeText('INITIAL_EMPTY'));

    const demoModal = page.locator('#demo-popover');
    await expect(demoModal).toBeVisible({ timeout: 4000 });

    const copyBtn = page.locator('#demo-copy-btn');
    const copyText = page.locator('#demo-copy-text');

    await expect(copyBtn).toBeVisible();
    await expect(copyText).toHaveAttribute('aria-live', 'polite');
    await expect(copyText).toHaveText('Copier');

    // Double-clic rapide (< 2s) pour vérifier que le timer ne fige pas le texte sur "Copié !"
    await copyBtn.click();
    await expect(copyText).toHaveText('Copié !');
    await page.waitForTimeout(150);
    await copyBtn.click();
    await expect(copyText).toHaveText('Copié !');

    // Lecture effective du presse-papier navigateur
    const clipboardValue = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardValue).toBe('4242424242424242');

    // Retour automatique à "Copier" après expiration du délai de 2 secondes
    await expect(copyText).toHaveText('Copier', { timeout: 3500 });
  });

});
