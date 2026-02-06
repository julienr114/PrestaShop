import testContext from '@utils/testContext';
import {expect} from 'chai';

// Import common tests
import setOnePageCheckoutFeatureFlag from '@commonTests/BO/advancedParameters/onePageCheckout';

import {
  boDashboardPage,
  boFeatureFlagPage,
  boLoginPage,
  type BrowserContext,
  foHummingbirdCartPage,
  foHummingbirdCheckoutPage,
  foHummingbirdHomePage,
  foHummingbirdModalBlockCartPage,
  foHummingbirdModalQuickViewPage,
  type Page,
  utilsPlaywright,
} from '@prestashop-core/ui-testing';

const baseContext: string = 'sanity_checkoutFO_onePageCheckout';

/*
Pre-condition:
- Enable one_page_checkout feature flag

Scenario:
- Go to FO and add product to cart
- Go to checkout and verify one-page checkout is displayed
- Disable the feature flag via BO
- Return to checkout and verify standard checkout is displayed
 */
describe('BO - Checkout : One Page Checkout', () => {
  // Pre-condition: Enable feature flag
  setOnePageCheckoutFeatureFlag(true, `${baseContext}_preTest`);

  let browserContext: BrowserContext;
  let page: Page;

  before(async function () {
    browserContext = await utilsPlaywright.createBrowserContext(this.browser);
    page = await utilsPlaywright.newTab(browserContext);
  });

  after(async () => {
    await utilsPlaywright.closeBrowserContext(browserContext);
  });

  describe('Test with feature flag ENABLED', async () => {
    it('should open the shop page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'goToShopFO', baseContext);

      await foHummingbirdHomePage.goTo(page, global.FO.URL);

      const result = await foHummingbirdHomePage.isHomePage(page);
      expect(result).to.eq(true);
    });

    it('should quick view the first product', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'quickViewFirstProduct', baseContext);

      await foHummingbirdHomePage.quickViewProduct(page, 1);

      const isQuickViewModalVisible = await foHummingbirdModalQuickViewPage.isQuickViewProductModalVisible(page);
      expect(isQuickViewModalVisible).to.equal(true);
    });

    it('should add first product to cart and Proceed to checkout', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'addProductToCart', baseContext);

      await foHummingbirdModalQuickViewPage.addToCartByQuickView(page);
      await foHummingbirdModalBlockCartPage.proceedToCheckout(page);

      const pageTitle = await foHummingbirdCartPage.getPageTitle(page);
      expect(pageTitle).to.equal(foHummingbirdCartPage.pageTitle);
    });

    it('should proceed to checkout page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'proceedToCheckout', baseContext);

      await foHummingbirdCartPage.clickOnProceedToCheckout(page);

      const isCheckoutPage = await foHummingbirdCheckoutPage.isCheckoutPage(page);
      expect(isCheckoutPage).to.equal(true);
    });

    it('should verify one page checkout feature flag is active', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'verifyOnePageCheckoutFeatureFlag', baseContext);

      // Check for the specific one-page checkout container
      const onePageCheckoutContainer = await page.locator('.checkout-process-one-page').isVisible();
      expect(onePageCheckoutContainer).to.equal(true);

      // Verify the specific welcome title from the one-page checkout template
      const welcomeTitle = await page.locator('h1:has-text("Welcome to the Future")').isVisible();
      expect(welcomeTitle).to.equal(true);

      // Verify the one-page checkout zone message
      const onePageZoneTitle = await page.locator('h2:has-text("One-Page Checkout Zone")').isVisible();
      expect(onePageZoneTitle).to.equal(true);

      // Verify the feature flag mention
      const featureFlagText = await page.locator('text=Feature Flag:').isVisible();
      expect(featureFlagText).to.equal(true);
    });
  });

  describe('Disable feature flag and verify standard checkout', async () => {
    it('should login in BO', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'loginBOToDisableFF', baseContext);

      await boLoginPage.goTo(page, global.BO.URL);
      await boLoginPage.successLogin(page, global.BO.EMAIL, global.BO.PASSWD);

      const pageTitle = await boDashboardPage.getPageTitle(page);
      expect(pageTitle).to.contains(boDashboardPage.pageTitle);
    });

    it('should go to \'Advanced Parameters > New & Experimental Features\' page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'goToFeatureFlagPageToDisable', baseContext);

      await boDashboardPage.goToSubMenu(
        page,
        boDashboardPage.advancedParametersLink,
        boDashboardPage.featureFlagLink,
      );
      await boFeatureFlagPage.closeSfToolBar(page);

      const pageTitle = await boFeatureFlagPage.getPageTitle(page);
      expect(pageTitle).to.contains(boFeatureFlagPage.pageTitle);
    });

    it('should disable one page checkout feature flag', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'disableOnePageCheckout', baseContext);

      // Custom selector for one_page_checkout feature flag (beta status)
      const selector = '#feature_flag_beta_feature_flags_one_page_checkout_enabled_0';
      const isChecked = await page.locator(selector).isChecked();

      if (isChecked) {
        // Already disabled
        expect(true).to.equal(true);
      } else {
        // Click to disable
        await page.locator(selector).click();

        // Wait for the submit button to be enabled
        const submitButton = page.locator('#feature_flag_beta_submit');
        await page.waitForFunction(() => {
          const btn = document.querySelector('#feature_flag_beta_submit');
          return btn && !btn.hasAttribute('disabled');
        });

        // Click submit button
        await submitButton.click();

        // If there's a confirmation modal, click confirm (with timeout)
        const confirmButton = page.locator('#modal-confirm-submit-feature-flag button.btn-confirm-submit');
        const isConfirmVisible = await confirmButton.isVisible({timeout: 2000}).catch(() => false);
        if (isConfirmVisible) {
          await confirmButton.click();
        }

        // Wait for success message
        await page.waitForSelector('div.alert.alert-success[role="alert"]', {state: 'visible'});
        const successMessage = await page.locator('div.alert.alert-success[role="alert"]').textContent();
        expect(successMessage).to.contain('Update successful');
      }
    });

    it('should go to cart page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'goToCartPage', baseContext);

      // Navigate directly to cart page using the cart URL
      await page.goto(`${global.FO.URL}?controller=cart&action=show`, {waitUntil: 'networkidle'});

      const pageTitle = await foHummingbirdCartPage.getPageTitle(page);
      expect(pageTitle).to.equal(foHummingbirdCartPage.pageTitle);
    });

    it('should proceed to checkout page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'proceedToCheckoutDisabled', baseContext);

      await foHummingbirdCartPage.clickOnProceedToCheckout(page);

      const isCheckoutPage = await foHummingbirdCheckoutPage.isCheckoutPage(page);
      expect(isCheckoutPage).to.equal(true);
    });

    it('should reload the checkout page to clear cache', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'reloadCheckoutPage', baseContext);

      // Force reload the page to ensure feature flag changes are reflected
      await page.reload({waitUntil: 'networkidle'});

      const isCheckoutPage = await foHummingbirdCheckoutPage.isCheckoutPage(page);
      expect(isCheckoutPage).to.equal(true);
    });

    it('should verify one page checkout elements are NOT visible', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'verifyOnePageCheckoutDisabled', baseContext);

      // Verify the one-page checkout container is NOT visible
      const onePageCheckoutContainerCount = await page.locator('.checkout-process-one-page').count();
      expect(onePageCheckoutContainerCount).to.equal(0);

      // Verify the welcome title is NOT visible
      const welcomeTitleCount = await page.locator('h1:has-text("Welcome to the Future")').count();
      expect(welcomeTitleCount).to.equal(0);

      // Verify the one-page checkout zone message is NOT visible
      const onePageZoneTitleCount = await page.locator('h2:has-text("One-Page Checkout Zone")').count();
      expect(onePageZoneTitleCount).to.equal(0);
    });
  });
});
