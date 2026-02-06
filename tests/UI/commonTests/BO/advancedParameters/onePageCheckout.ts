import testContext from '@utils/testContext';
import {expect} from 'chai';

import {
  boDashboardPage,
  boFeatureFlagPage,
  boLoginPage,
  type BrowserContext,
  type Page,
  utilsPlaywright,
} from '@prestashop-core/ui-testing';

let browserContext: BrowserContext;
let page: Page;

/**
 * Function to enable/disable one_page_checkout feature flag
 * This is a custom implementation because the feature flag is not yet in @prestashop-core/ui-testing
 */
function setOnePageCheckoutFeatureFlag(expectedStatus: boolean, baseContext: string = 'commonTests-setOnePageCheckoutFF'): void {
  const title = 'One-page checkout';

  describe(`${expectedStatus ? 'Enable' : 'Disable'} the feature flag "${title}"`, async () => {
    // before and after functions
    before(async function () {
      browserContext = await utilsPlaywright.createBrowserContext(this.browser);
      page = await utilsPlaywright.newTab(browserContext);
    });

    after(async () => {
      await utilsPlaywright.closeBrowserContext(browserContext);
    });

    it('should login in BO', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'loginBO', baseContext);

      await boLoginPage.goTo(page, global.BO.URL);
      await boLoginPage.successLogin(page, global.BO.EMAIL, global.BO.PASSWD);

      const pageTitle = await boDashboardPage.getPageTitle(page);
      expect(pageTitle).to.contains(boDashboardPage.pageTitle);
    });

    it('should go to \'Advanced Parameters > New & Experimental Features\' page', async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'goToFeatureFlagPage', baseContext);

      await boDashboardPage.goToSubMenu(
        page,
        boDashboardPage.advancedParametersLink,
        boDashboardPage.featureFlagLink,
      );
      await boFeatureFlagPage.closeSfToolBar(page);

      const pageTitle = await boFeatureFlagPage.getPageTitle(page);
      expect(pageTitle).to.contains(boFeatureFlagPage.pageTitle);
    });

    it(`should ${expectedStatus ? 'enable' : 'disable'} "${title}"`, async function () {
      await testContext.addContextItem(this, 'testIdentifier', 'setFeatureFlag', baseContext);

      // Custom selector for one_page_checkout feature flag (beta status)
      const selector = `#feature_flag_beta_feature_flags_one_page_checkout_enabled_${expectedStatus ? 1 : 0}`;
      const isChecked = await page.locator(selector).isChecked();

      if ((isChecked && expectedStatus) || (!isChecked && !expectedStatus)) {
        // Already in the desired state
        expect(true).to.equal(true);
      } else {
        // Click to toggle the feature flag
        await page.locator(selector).click();

        // Wait for the submit button to be enabled
        const submitButton = page.locator('#feature_flag_beta_submit');
        await page.waitForFunction(() => {
          const btn = document.querySelector('#feature_flag_beta_submit');
          return btn && !btn.hasAttribute('disabled');
        });

        // Click submit button
        await submitButton.click();

        // If there's a confirmation modal, click confirm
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
  });
}

export default setOnePageCheckoutFeatureFlag;
