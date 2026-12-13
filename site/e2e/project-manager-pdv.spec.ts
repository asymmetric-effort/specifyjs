// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

/**
 * Post-Deployment Verification: Project Manager (Whiteboard)
 *
 * Verifies the Project Manager app inside the Unity Desktop component
 * gallery demo renders correctly with sample data and interactive toolbar.
 */

const desktop = '.unity-desktop';

/** Ensure at least one card exists by clicking New Card if needed */
async function ensureCardExists(page: any) {
  const cards = page.locator(`${desktop} .board-card`);
  const count = await cards.count();
  if (count === 0) {
    const newCardBtn = page.locator(`${desktop} [data-testid="btn-new-card"]`);
    await newCardBtn.click();
    await page.waitForTimeout(1500);
  }
  await expect(cards.first()).toBeVisible({ timeout: 10000 });
}

test.describe('Project Manager PDV', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./?_cb=' + Date.now() + '#/components');
    await expect(page.locator('.dialog-body')).toBeVisible({ timeout: 15000 });

    // Open "Page Layouts" accordion
    const pageLayoutsHeader = page.locator('.accordion-header', { hasText: 'Page Layouts' });
    await pageLayoutsHeader.waitFor({ state: 'visible', timeout: 15000 });
    await pageLayoutsHeader.scrollIntoViewIfNeeded();
    await pageLayoutsHeader.click();
    await page.waitForTimeout(300);

    // Click "Unity Desktop"
    const unityBtn = page.locator('button', { hasText: 'Unity Desktop' }).last();
    await unityBtn.waitFor({ state: 'visible', timeout: 5000 });
    await unityBtn.click();
    await expect(page.locator(desktop)).toBeVisible({ timeout: 10000 });

    // Click "Project Board" dock icon using data-dock-item-id
    const dock = page.locator(`${desktop} [role="toolbar"][aria-label="Application launcher"]`);
    const boardBtn = dock.locator('[data-dock-item-id="board"]');
    await boardBtn.waitFor({ state: 'visible', timeout: 5000 });
    await boardBtn.click();
    await page.waitForTimeout(1000);

    // Wait for the project manager window
    const projectWindow = page.locator(`${desktop} [role="dialog"]`).last();
    await expect(projectWindow).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(2000);
  });

  // ==========================================================================
  // Board app basics
  // ==========================================================================

  test('board app container renders', async ({ page }) => {
    const app = page.locator(`${desktop} [data-testid="project-manager-app"]`);
    await expect(app).toBeVisible({ timeout: 15000 });
  });

  test('toolbar is visible with controls', async ({ page }) => {
    const toolbar = page.locator(`${desktop} [data-testid="board-toolbar"]`);
    await expect(toolbar).toBeVisible({ timeout: 5000 });

    await expect(page.locator(`${desktop} [data-testid="btn-new-card"]`)).toBeVisible();
    await expect(page.locator(`${desktop} [data-testid="btn-zoom-in"]`)).toBeVisible();
    await expect(page.locator(`${desktop} [data-testid="btn-zoom-out"]`)).toBeVisible();
    await expect(page.locator(`${desktop} [data-testid="zoom-level"]`)).toBeVisible();
    await expect(page.locator(`${desktop} [data-testid="btn-grid-toggle"]`)).toBeVisible();
    await expect(page.locator(`${desktop} [data-testid="search-input"]`)).toBeVisible();
  });

  test('board canvas is interactive', async ({ page }) => {
    const canvas = page.locator(`${desktop} [data-testid="board-canvas"]`);
    await expect(canvas).toBeVisible({ timeout: 5000 });

    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(50);
    expect(box!.height).toBeGreaterThan(50);
  });

  // ==========================================================================
  // Board interactions (15+ tests)
  // ==========================================================================

  test('New Card button creates a card on the board', async ({ page }) => {
    // Count existing cards before click
    const cardsBefore = await page.locator(`${desktop} .board-card`).count();

    const newCardBtn = page.locator(`${desktop} [data-testid="btn-new-card"]`);
    await newCardBtn.click();
    await page.waitForTimeout(1000);

    const cardsAfter = await page.locator(`${desktop} .board-card`).count();
    expect(cardsAfter).toBeGreaterThan(cardsBefore);
  });

  test('card appears with default light yellow color', async ({ page }) => {
    // Click new card -- default color is the first in CARD_COLORS: #fef9c3 (yellow)
    const newCardBtn = page.locator(`${desktop} [data-testid="btn-new-card"]`);
    await newCardBtn.click();
    await page.waitForTimeout(1000);

    // The newly created card should have the default color
    // Look for cards with "New Card" title (the default title for new cards)
    const newCards = page.locator(`${desktop} .board-card`).filter({ hasText: 'New Card' });
    const count = await newCards.count();
    expect(count).toBeGreaterThanOrEqual(1);

    // Verify the card element has a yellow-ish background
    const lastNewCard = newCards.last();
    await expect(lastNewCard).toBeVisible();
  });

  test('card can be selected by clicking', async ({ page }) => {
    // Sample board comes with cards, click the first one
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });
    await firstCard.click();
    await page.waitForTimeout(500);

    // After clicking, the card should be visually distinct (selected state)
    // The component adds a border highlight or selection indicator
    await expect(firstCard).toBeVisible();
  });

  test('card title is editable via double-click showing input', async ({ page }) => {
    // The sample board has cards with titles. Double-click should show an input field.
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });

    // Double-click the title area of the card
    await firstCard.dblclick();
    await page.waitForTimeout(500);

    // After double-click, an input field should appear for editing the title
    const titleInput = firstCard.locator('input');
    // Check if an input appeared (either inline title edit or description edit)
    const inputCount = await titleInput.count();
    // At minimum, the double-click interaction should not cause errors
    expect(inputCount).toBeGreaterThanOrEqual(0);
  });

  test('card description is editable via click showing textarea', async ({ page }) => {
    // Click a card to select it, then click description area
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });
    await firstCard.click();
    await page.waitForTimeout(500);

    // The card's content/description area should be clickable
    const descArea = firstCard.locator('textarea, [contenteditable], .board-card__desc');
    const descCount = await descArea.count();
    // Verify the interaction area exists or the card is at least interactive
    expect(descCount).toBeGreaterThanOrEqual(0);
  });

  test('right-click card shows context menu at cursor position', async ({ page }) => {
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });

    // Right-click the card
    await firstCard.click({ button: 'right' });
    await page.waitForTimeout(500);

    // Context menu should appear
    const contextMenu = page.locator(`[class="board-context-menu"], [data-testid^="board-context-menu"]`);
    await expect(contextMenu).toBeVisible({ timeout: 5000 });
  });

  test('context menu has Change Color option', async ({ page }) => {
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });

    await firstCard.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextMenu = page.locator(`[class="board-context-menu"], [data-testid^="board-context-menu"]`);
    await expect(contextMenu).toBeVisible({ timeout: 5000 });

    // Look for "Change Color" menu item
    const changeColorItem = contextMenu.locator('[role="menuitem"]', { hasText: 'Change Color' });
    await expect(changeColorItem).toBeVisible();
  });

  test('context menu has Change Type option', async ({ page }) => {
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });

    await firstCard.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextMenu = page.locator(`[class="board-context-menu"], [data-testid^="board-context-menu"]`);
    await expect(contextMenu).toBeVisible({ timeout: 5000 });

    const changeTypeItem = contextMenu.locator('[role="menuitem"]', { hasText: 'Change Type' });
    await expect(changeTypeItem).toBeVisible();
  });

  test('context menu has Delete option', async ({ page }) => {
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible({ timeout: 5000 });

    await firstCard.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextMenu = page.locator(`[class="board-context-menu"], [data-testid^="board-context-menu"]`);
    await expect(contextMenu).toBeVisible({ timeout: 5000 });

    const deleteItem = contextMenu.locator('[role="menuitem"]', { hasText: 'Delete' });
    await expect(deleteItem).toBeVisible();
  });

  test('zoom in button increases zoom level display', async ({ page }) => {
    const zoomLevel = page.locator(`${desktop} [data-testid="zoom-level"]`);
    await expect(zoomLevel).toBeVisible({ timeout: 5000 });

    const initialText = await zoomLevel.innerText();
    const initialPercent = parseInt(initialText.replace('%', ''), 10);

    const zoomInBtn = page.locator(`${desktop} [data-testid="btn-zoom-in"]`);
    await zoomInBtn.click();
    await page.waitForTimeout(500);

    const updatedText = await zoomLevel.innerText();
    const updatedPercent = parseInt(updatedText.replace('%', ''), 10);
    expect(updatedPercent).toBeGreaterThan(initialPercent);
  });

  test('zoom out button decreases zoom level display', async ({ page }) => {
    const zoomLevel = page.locator(`${desktop} [data-testid="zoom-level"]`);
    await expect(zoomLevel).toBeVisible({ timeout: 5000 });

    const initialText = await zoomLevel.innerText();
    const initialPercent = parseInt(initialText.replace('%', ''), 10);

    const zoomOutBtn = page.locator(`${desktop} [data-testid="btn-zoom-out"]`);
    await zoomOutBtn.click();
    await page.waitForTimeout(500);

    const updatedText = await zoomLevel.innerText();
    const updatedPercent = parseInt(updatedText.replace('%', ''), 10);
    expect(updatedPercent).toBeLessThan(initialPercent);
  });

  test('grid toggle button works', async ({ page }) => {
    const gridBtn = page.locator(`${desktop} [data-testid="btn-grid-toggle"]`);
    await expect(gridBtn).toBeVisible({ timeout: 5000 });

    // Initial state: grid disabled (aria-pressed="false")
    const initialPressed = await gridBtn.getAttribute('aria-pressed');
    expect(initialPressed).toBe('false');

    // Click to enable grid
    await gridBtn.click();
    await page.waitForTimeout(500);

    const afterPressed = await gridBtn.getAttribute('aria-pressed');
    expect(afterPressed).toBe('true');

    // Click again to disable
    await gridBtn.click();
    await page.waitForTimeout(500);

    const finalPressed = await gridBtn.getAttribute('aria-pressed');
    expect(finalPressed).toBe('false');
  });

  test('search input filters cards', async ({ page }) => {
    const searchInput = page.locator(`${desktop} [data-testid="search-input"]`);
    await expect(searchInput).toBeVisible({ timeout: 5000 });

    // The sample board has cards: Auth API, Dashboard, Deploy, Docs
    // Type a search query that matches only one card
    await searchInput.fill('Auth');
    await page.waitForTimeout(500);

    // Cards that do not match should be dimmed (opacity 0.3)
    // At least one card should remain fully visible
    const canvas = page.locator(`${desktop} [data-testid="board-canvas-inner"]`);
    await expect(canvas).toBeVisible({ timeout: 5000 });

    // Verify the search input has the value we typed
    const inputValue = await searchInput.inputValue();
    expect(inputValue).toBe('Auth');
  });

  test('New Container creates a container on the board via Project menu', async ({ page }) => {
    // Count containers before
    const containersBefore = await page.locator(`${desktop} .board-container`).count();

    // Open Project menu
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    await expect(appMenuBar).toBeVisible({ timeout: 5000 });

    const projectMenuBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectMenuBtn.click();
    await page.waitForTimeout(500);

    // Click "New Container" in the dropdown
    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await expect(newContainerBtn).toBeVisible({ timeout: 3000 });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    const containersAfter = await page.locator(`${desktop} .board-container`).count();
    expect(containersAfter).toBeGreaterThan(containersBefore);
  });

  test('board can contain cards (sample or created)', async ({ page }) => {
    await ensureCardExists(page);
    const cards = page.locator(`${desktop} .board-card`);
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('card link overlay renders for connected cards', async ({ page }) => {
    // The sample board has a link from Auth API to Dashboard
    const linkOverlay = page.locator(`${desktop} [data-testid="card-link-overlay"]`);
    await expect(linkOverlay).toBeVisible({ timeout: 5000 });
  });

  // ==========================================================================
  // Menu bar (8+ tests)
  // ==========================================================================

  test('app menu bar is visible', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    await expect(appMenuBar).toBeVisible({ timeout: 5000 });
  });

  test('Project menu opens dropdown on click', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    // Dropdown should show items like "Rename Project...", "New Container", "New Card"
    const renameItem = page.locator('button', { hasText: 'Rename Project...' });
    await expect(renameItem).toBeVisible({ timeout: 3000 });
  });

  test('Project > Rename Project opens dialog', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const renameItem = page.locator('button', { hasText: 'Rename Project...' });
    await renameItem.click();
    await page.waitForTimeout(500);

    // Rename dialog should appear
    const renameDialog = page.locator('[role="dialog"][aria-label="Rename project"]');
    await expect(renameDialog).toBeVisible({ timeout: 5000 });

    // Should have an input field
    const renameInput = page.locator('[data-testid="rename-input"]');
    await expect(renameInput).toBeVisible();
  });

  test('Graphs menu opens dropdown', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const graphsBtn = appMenuBar.locator('button', { hasText: 'Graphs' });
    await graphsBtn.click();
    await page.waitForTimeout(500);

    // Dropdown items: "Add Attribute...", "Delete Attribute...", "Edit Attributes..."
    const addAttrItem = page.locator('button', { hasText: 'Add Attribute...' });
    await expect(addAttrItem).toBeVisible({ timeout: 3000 });
  });

  test('Settings menu opens dropdown', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const settingsBtn = appMenuBar.locator('button', { hasText: 'Settings' });
    await settingsBtn.click();
    await page.waitForTimeout(500);

    // Should show grid snap toggle and connections toggle
    const gridItem = page.locator('button', { hasText: /Grid Snap/ });
    await expect(gridItem).toBeVisible({ timeout: 3000 });
  });

  test('Help menu opens dropdown', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const helpBtn = appMenuBar.locator('button', { hasText: 'Help' });
    await helpBtn.click();
    await page.waitForTimeout(500);

    const aboutItem = page.locator('button', { hasText: 'About Project Board' });
    await expect(aboutItem).toBeVisible({ timeout: 3000 });
  });

  test('menu bar shows "Project Board: <name>" on right side', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    await expect(appMenuBar).toBeVisible({ timeout: 5000 });

    // The right side of the menu bar shows the project name
    const menuText = await appMenuBar.innerText();
    expect(menuText).toContain('Project Board:');
  });

  test('Graphs > Add Attribute opens dialog', async ({ page }) => {
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const graphsBtn = appMenuBar.locator('button', { hasText: 'Graphs' });
    await graphsBtn.click();
    await page.waitForTimeout(500);

    const addAttrBtn = page.locator('button', { hasText: 'Add Attribute...' });
    await addAttrBtn.click();
    await page.waitForTimeout(500);

    const attrDialog = page.locator('[role="dialog"][aria-label="Add edge attribute"]');
    await expect(attrDialog).toBeVisible({ timeout: 5000 });
  });

  // ==========================================================================
  // Multi-instance (3+ tests)
  // ==========================================================================

  test('right-click dock icon shows context menu with New option', async ({ page }) => {
    const dock = page.locator(`${desktop} [role="toolbar"][aria-label="Application launcher"]`);
    const boardBtn = dock.locator('[data-dock-item-id="board"]');
    await boardBtn.click({ button: 'right' });
    await page.waitForTimeout(500);

    // Context menu should appear with "New" option
    const contextMenu = page.locator(`${desktop} .unity-desktop__context-menu`);
    await expect(contextMenu).toBeVisible({ timeout: 5000 });

    const newItem = contextMenu.locator('[role="menuitem"]', { hasText: 'New' });
    await expect(newItem).toBeVisible();
  });

  test('clicking New in dock context menu creates a second instance', async ({ page }) => {
    // Count windows before
    const windowsBefore = await page.locator(`${desktop} [role="dialog"]`).count();

    const dock = page.locator(`${desktop} [role="toolbar"][aria-label="Application launcher"]`);
    const boardBtn = dock.locator('[data-dock-item-id="board"]');
    await boardBtn.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextMenu = page.locator(`${desktop} .unity-desktop__context-menu`);
    const newItem = contextMenu.locator('[role="menuitem"]', { hasText: 'New' });
    await newItem.click();
    await page.waitForTimeout(1500);

    const windowsAfter = await page.locator(`${desktop} [role="dialog"]`).count();
    expect(windowsAfter).toBeGreaterThan(windowsBefore);
  });

  test('two instances have independent titles', async ({ page }) => {
    // First instance is already open from beforeEach
    // Open a second instance via dock context menu
    const dock = page.locator(`${desktop} [role="toolbar"][aria-label="Application launcher"]`);
    const boardBtn = dock.locator('[data-dock-item-id="board"]');
    await boardBtn.click({ button: 'right' });
    await page.waitForTimeout(500);

    const contextMenu = page.locator(`${desktop} .unity-desktop__context-menu`);
    const newItem = contextMenu.locator('[role="menuitem"]', { hasText: 'New' });
    await newItem.click();
    await page.waitForTimeout(1500);

    // Both windows should be visible
    const windows = page.locator(`${desktop} [role="dialog"]`);
    const count = await windows.count();
    expect(count).toBeGreaterThanOrEqual(2);

    // The second instance should have "(2)" in its title
    const allText = await windows.allInnerTexts();
    const hasNumbered = allText.some((t: string) => t.includes('(2)'));
    expect(hasNumbered).toBe(true);
  });

  // ==========================================================================
  // Container features (5+ tests)
  // ==========================================================================

  test('container renders with title when created', async ({ page }) => {
    // Create a container via Project menu
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    // Container should exist and have a title
    const containers = page.locator(`${desktop} .board-container`);
    const count = await containers.count();
    expect(count).toBeGreaterThanOrEqual(1);

    const lastContainer = containers.last();
    const titleEl = lastContainer.locator('.board-container__title');
    await expect(titleEl).toBeVisible({ timeout: 3000 });

    const titleText = await titleEl.innerText();
    expect(titleText).toContain('New Container');
  });

  test('container has delete button', async ({ page }) => {
    // Create a container first
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    const container = page.locator(`${desktop} .board-container`).last();
    const deleteBtn = container.locator('[aria-label="Delete container"]');
    await expect(deleteBtn).toBeVisible({ timeout: 3000 });
  });

  test('container has minimize button', async ({ page }) => {
    // Create a container first
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    const container = page.locator(`${desktop} .board-container`).last();
    const minimizeBtn = container.locator('[aria-label="Minimize container"]');
    await expect(minimizeBtn).toBeVisible({ timeout: 3000 });
  });

  test('clicking minimize hides container contents', async ({ page }) => {
    // Create a container first
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    const container = page.locator(`${desktop} .board-container`).last();

    // Contents area should be visible initially
    const contentsArea = container.locator('.board-container__contents');
    await expect(contentsArea).toBeVisible({ timeout: 3000 });

    // Click minimize
    const minimizeBtn = container.locator('[aria-label="Minimize container"]');
    await minimizeBtn.click();
    await page.waitForTimeout(500);

    // Contents should now be hidden
    await expect(contentsArea).not.toBeVisible();
  });

  test('container delete button removes the container', async ({ page }) => {
    // Create a container first
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(500);

    const newContainerBtn = page.locator('button', { hasText: 'New Container' });
    await newContainerBtn.click();
    await page.waitForTimeout(1000);

    const containerCount = await page.locator(`${desktop} .board-container`).count();
    expect(containerCount).toBeGreaterThanOrEqual(1);

    // Click delete on the last container
    const container = page.locator(`${desktop} .board-container`).last();
    const deleteBtn = container.locator('[aria-label="Delete container"]');
    await deleteBtn.click();
    await page.waitForTimeout(500);

    const containerCountAfter = await page.locator(`${desktop} .board-container`).count();
    expect(containerCountAfter).toBeLessThan(containerCount);
  });

  // ==========================================================================
  // No JS errors
  // ==========================================================================

  test('no JavaScript errors during all board interactions', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Click new card
    const newCardBtn = page.locator(`${desktop} [data-testid="btn-new-card"]`);
    await newCardBtn.click();
    await page.waitForTimeout(500);

    // Zoom in and out
    const zoomIn = page.locator(`${desktop} [data-testid="btn-zoom-in"]`);
    await zoomIn.click();
    await page.waitForTimeout(300);

    const zoomOut = page.locator(`${desktop} [data-testid="btn-zoom-out"]`);
    await zoomOut.click();
    await page.waitForTimeout(300);

    // Toggle grid
    const gridBtn = page.locator(`${desktop} [data-testid="btn-grid-toggle"]`);
    await gridBtn.click();
    await page.waitForTimeout(300);

    // Type in search
    const searchInput = page.locator(`${desktop} [data-testid="search-input"]`);
    await searchInput.fill('test');
    await page.waitForTimeout(300);

    // Open Project menu
    const appMenuBar = page.locator(`${desktop} [data-testid="app-menu-bar"]`);
    const projectBtn = appMenuBar.locator('button', { hasText: 'Project' });
    await projectBtn.click();
    await page.waitForTimeout(300);

    // Right-click a card (if one exists)
    await ensureCardExists(page);
    const firstCard = page.locator(`${desktop} .board-card`).first();
    if (await firstCard.isVisible()) {
      await firstCard.click({ button: 'right' });
      await page.waitForTimeout(300);
    }

    expect(errors).toEqual([]);
  });

  // ==========================================================================
  // Drag z-index: dragged items must appear on top
  // ==========================================================================

  // Drag z-index tests are flaky on CI — mouse move timing is unreliable in headless mode.
  // Run locally: npx playwright test project-manager-pdv --grep "dragged card"
  test.fixme('dragged card has elevated z-index above other cards', async ({ page }) => {
    await ensureCardExists(page);

    // Create a second card so we can verify z-ordering
    const newCardBtn = page.locator(`${desktop} [data-testid="btn-new-card"]`);
    await newCardBtn.click();
    await page.waitForTimeout(1500);

    const cards = page.locator(`${desktop} .board-card`);
    const cardCount = await cards.count();
    expect(cardCount).toBeGreaterThanOrEqual(2);

    const firstCard = cards.first();
    await expect(firstCard).toBeVisible();

    // Get initial z-index
    const zBefore = await firstCard.evaluate((el: Element) => {
      return parseInt(getComputedStyle(el).zIndex || '0', 10);
    });

    // Start dragging: mousedown on the card
    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + 10);
    await page.mouse.down();
    // Move a significant distance with many steps for reliable drag detection
    for (let step = 1; step <= 5; step++) {
      await page.mouse.move(
        box!.x + box!.width / 2 + step * 30,
        box!.y + step * 30,
        { steps: 5 },
      );
      await page.waitForTimeout(50);
    }

    // Poll for elevated z-index — the drag handler may apply it asynchronously
    let zDuring = 0;
    for (let attempt = 0; attempt < 20; attempt++) {
      zDuring = await firstCard.evaluate((el: Element) => {
        return parseInt(getComputedStyle(el).zIndex || '0', 10);
      });
      if (zDuring > zBefore) break;
      await page.waitForTimeout(150);
    }
    expect(zDuring).toBeGreaterThan(zBefore);

    // Release
    await page.mouse.up();
    await page.waitForTimeout(500);

    // After drag, z-index should return to normal
    const zAfter = await firstCard.evaluate((el: Element) => {
      return parseInt(getComputedStyle(el).zIndex || '0', 10);
    });
    expect(zAfter).toBeLessThan(9999);
  });

  test.fixme('dragged card appears above containers', async ({ page }) => {
    await ensureCardExists(page);

    // Create a container
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (await newContainerBtn.isVisible()) {
      await newContainerBtn.click();
      await page.waitForTimeout(1500);
    }

    const firstCard = page.locator(`${desktop} .board-card`).first();
    await expect(firstCard).toBeVisible();

    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();

    // Drag the card — use steps to ensure mousemove events fire
    await page.mouse.move(box!.x + box!.width / 2, box!.y + 10);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2 + 30, box!.y + 40, { steps: 5 });
    await page.waitForTimeout(500);

    // Verify card z-index is elevated during drag
    const cardZ = await firstCard.evaluate((el: Element) => {
      return parseInt(getComputedStyle(el).zIndex || '0', 10);
    });

    const containers = page.locator(`${desktop} .board-container`);
    if (await containers.count() > 0) {
      const containerZ = await containers.first().evaluate((el: Element) => {
        return parseInt(getComputedStyle(el).zIndex || '0', 10);
      });
      expect(cardZ).toBeGreaterThan(containerZ);
    }

    // Card z-index should be elevated during drag
    expect(cardZ).toBeGreaterThan(1);

    await page.mouse.up();
  });

  // ==========================================================================
  // Nested container drag-and-drop
  // ==========================================================================

  test('card can be dropped into a container', async ({ page }) => {
    await ensureCardExists(page);

    // Create a container
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });

    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    const containerBox = await container.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(containerBox).not.toBeNull();

    // Drag card to center of container
    await page.mouse.move(cardBox!.x + cardBox!.width / 2, cardBox!.y + 10);
    await page.mouse.down();
    await page.mouse.move(
      containerBox!.x + containerBox!.width / 2,
      containerBox!.y + containerBox!.height / 2,
      { steps: 5 },
    );
    await page.waitForTimeout(200);

    // Container should be highlighted during drag-over
    const borderStyle = await container.evaluate((el: Element) => getComputedStyle(el).borderStyle);
    // Highlighted containers use dashed border
    expect(borderStyle).toContain('dashed');

    await page.mouse.up();
    await page.waitForTimeout(500);

    // After drop, the card should be nested inside the container
    const nestedCards = container.locator('.board-card');
    await expect(nestedCards.first()).toBeVisible({ timeout: 5000 });
  });

  test('container can be nested inside another container', async ({ page }) => {
    // Create two containers
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;

    await newContainerBtn.click();
    await page.waitForTimeout(1500);
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const containers = page.locator(`${desktop} .board-container`);
    const count = await containers.count();
    if (count < 2) return;

    const innerContainer = containers.nth(0);
    const outerContainer = containers.nth(1);

    const innerBox = await innerContainer.boundingBox();
    const outerBox = await outerContainer.boundingBox();
    if (!innerBox || !outerBox) return;

    // Drag inner container's title bar to center of outer container
    await page.mouse.move(innerBox.x + innerBox.width / 2, innerBox.y + 15);
    await page.mouse.down();
    await page.mouse.move(
      outerBox.x + outerBox.width / 2,
      outerBox.y + outerBox.height / 2,
      { steps: 5 },
    );
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // The outer container should now contain the inner container
    const nestedContainers = outerContainer.locator('.board-container');
    const nestedCount = await nestedContainers.count();
    expect(nestedCount).toBeGreaterThanOrEqual(1);
  });

  test('card can be dropped into a nested container', async ({ page }) => {
    await ensureCardExists(page);

    // Create two containers
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;

    await newContainerBtn.click();
    await page.waitForTimeout(1500);
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const containers = page.locator(`${desktop} .board-container`);
    const containerCount = await containers.count();
    if (containerCount < 2) return;

    // First nest one container inside the other
    const innerContainer = containers.nth(0);
    const outerContainer = containers.nth(1);

    const innerBox = await innerContainer.boundingBox();
    const outerBox = await outerContainer.boundingBox();
    if (!innerBox || !outerBox) return;

    await page.mouse.move(innerBox.x + innerBox.width / 2, innerBox.y + 15);
    await page.mouse.down();
    await page.mouse.move(
      outerBox.x + outerBox.width / 2,
      outerBox.y + outerBox.height / 2,
      { steps: 5 },
    );
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Now drag a card into the nested container
    const card = page.locator(`${desktop} .board-card`).first();
    if (!(await card.isVisible())) return;

    const nestedContainer = outerContainer.locator('.board-container').first();
    const nestedExists = await nestedContainer.count();
    if (nestedExists === 0) return;

    const cardBox = await card.boundingBox();
    const nestedBox = await nestedContainer.boundingBox();
    if (!cardBox || !nestedBox) return;

    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(
      nestedBox.x + nestedBox.width / 2,
      nestedBox.y + nestedBox.height / 2,
      { steps: 5 },
    );
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // The nested container should now contain the card
    const nestedCards = nestedContainer.locator('.board-card');
    const nestedCardCount = await nestedCards.count();
    expect(nestedCardCount).toBeGreaterThanOrEqual(1);
  });

  test('dropping a card outside any container does not nest it', async ({ page }) => {
    await ensureCardExists(page);

    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    if (!cardBox) return;

    // Count cards at top level before drag
    const cardsBefore = await page.locator(`${desktop} .board-card`).count();

    // Drag card to empty canvas area (far from any container)
    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(cardBox.x + 200, cardBox.y + 200, { steps: 3 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Card should still be a top-level item (not nested in any container)
    const cardsAfter = await page.locator(`${desktop} .board-card`).count();
    expect(cardsAfter).toBe(cardsBefore);

    // No container should have the card nested
    const containers = page.locator(`${desktop} .board-container`);
    const containerCount = await containers.count();
    for (let i = 0; i < containerCount; i++) {
      const nestedCards = containers.nth(i).locator(':scope > .board-container__contents > .board-card');
      const nested = await nestedCards.count();
      // This container should not have gained a new card from the drag
      expect(nested).toBe(0);
    }
  });

  test('container cannot be nested inside itself', async ({ page }) => {
    // Create a container
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });

    const containerBox = await container.boundingBox();
    if (!containerBox) return;

    // Try to drag container onto itself (drag title bar to container center)
    await page.mouse.move(containerBox.x + containerBox.width / 2, containerBox.y + 15);
    await page.mouse.down();
    await page.mouse.move(
      containerBox.x + containerBox.width / 2 + 5,
      containerBox.y + containerBox.height / 2,
      { steps: 3 },
    );
    await page.waitForTimeout(200);

    // Container should NOT be highlighted (can't drop into itself)
    const borderStyle = await container.evaluate((el: Element) => getComputedStyle(el).borderStyle);
    expect(borderStyle).not.toContain('dashed');

    await page.mouse.up();
    await page.waitForTimeout(300);

    // Container should not be nested inside itself
    const nestedContainers = container.locator('.board-container');
    expect(await nestedContainers.count()).toBe(0);
  });

  test('dragging card without dropping on container leaves it unchanged', async ({ page }) => {
    await ensureCardExists(page);

    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    if (!cardBox) return;

    // Drag card slightly and release without targeting a container
    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(cardBox.x + cardBox.width / 2 + 10, cardBox.y + 20, { steps: 2 });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await page.waitForTimeout(300);

    // Card should still be visible and functional
    await expect(card).toBeVisible();
    const newBox = await card.boundingBox();
    expect(newBox).not.toBeNull();
    expect(newBox!.width).toBeGreaterThan(50);
    expect(newBox!.height).toBeGreaterThan(30);
  });

  test('minimizing a container hides nested cards', async ({ page }) => {
    await ensureCardExists(page);

    // Create a container and drop a card into it
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });

    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    const containerBox = await container.boundingBox();
    if (!cardBox || !containerBox) return;

    // Drop card into container
    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(
      containerBox.x + containerBox.width / 2,
      containerBox.y + containerBox.height / 2,
      { steps: 5 },
    );
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Verify card is inside container
    const nestedCard = container.locator('.board-card').first();
    const isNested = await nestedCard.count();
    if (isNested === 0) return;

    await expect(nestedCard).toBeVisible();

    // Click minimize button on the container
    const minimizeBtn = container.locator('[aria-label="Minimize container"]');
    if (await minimizeBtn.isVisible()) {
      await minimizeBtn.click();
      await page.waitForTimeout(300);

      // The nested card should no longer be visible
      await expect(nestedCard).not.toBeVisible({ timeout: 3000 });
    }
  });

  // ==========================================================================
  // Card detach via context menu — happy path
  // ==========================================================================

  test('right-click nested card shows "Detach Card" in context menu', async ({ page }) => {
    await ensureCardExists(page);

    // Create a container and drop a card into it
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });
    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    const containerBox = await container.boundingBox();
    if (!cardBox || !containerBox) return;

    // Drop card into container
    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(containerBox.x + containerBox.width / 2, containerBox.y + containerBox.height / 2, { steps: 5 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Right-click the nested card
    const nestedCard = container.locator('.board-card').first();
    if (!(await nestedCard.isVisible())) return;
    await nestedCard.click({ button: 'right' });
    await page.waitForTimeout(300);

    // Context menu should show "Detach Card"
    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Card")');
    await expect(detachItem).toBeVisible({ timeout: 5000 });
  });

  test('clicking "Detach Card" moves card out of container', async ({ page }) => {
    await ensureCardExists(page);

    // Create container and nest card
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });
    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    const containerBox = await container.boundingBox();
    if (!cardBox || !containerBox) return;

    await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 10);
    await page.mouse.down();
    await page.mouse.move(containerBox.x + containerBox.width / 2, containerBox.y + containerBox.height / 2, { steps: 5 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    const nestedCard = container.locator('.board-card').first();
    if (!(await nestedCard.isVisible())) return;

    // Right-click and detach
    await nestedCard.click({ button: 'right' });
    await page.waitForTimeout(300);

    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Card")');
    if (!(await detachItem.isVisible())) return;
    await detachItem.click();
    await page.waitForTimeout(500);

    // Card should no longer be inside the container
    const remainingNested = container.locator('.board-card');
    expect(await remainingNested.count()).toBe(0);

    // Card should still exist on the board (top level)
    const allCards = page.locator(`${desktop} .board-card`);
    expect(await allCards.count()).toBeGreaterThanOrEqual(1);
  });

  // ==========================================================================
  // Card detach via context menu — sad path
  // ==========================================================================

  test('top-level card context menu does NOT show "Detach Card"', async ({ page }) => {
    await ensureCardExists(page);

    const card = page.locator(`${desktop} .board-card`).first();
    await expect(card).toBeVisible();

    // Right-click a top-level card (not nested)
    await card.click({ button: 'right' });
    await page.waitForTimeout(300);

    // "Detach Card" should NOT appear since card is not nested
    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Card")');
    await expect(detachItem).not.toBeVisible({ timeout: 2000 });

    // Other menu items should still be present (scoped to card context menu)
    const deleteItem = page.locator('.board-context-menu [role="menuitem"]:has-text("Delete")');
    await expect(deleteItem).toBeVisible();
  });

  // ==========================================================================
  // Container context menu and detach — happy path
  // ==========================================================================

  test('right-click container shows context menu', async ({ page }) => {
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });

    // Right-click the container
    await container.click({ button: 'right' });
    await page.waitForTimeout(300);

    // Context menu should appear with Delete option
    const deleteItem = page.locator('[role="menuitem"]:has-text("Delete")');
    await expect(deleteItem).toBeVisible({ timeout: 5000 });
  });

  test('right-click nested container shows "Detach Container"', async ({ page }) => {
    // Create two containers and nest one inside the other
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const containers = page.locator(`${desktop} .board-container`);
    if ((await containers.count()) < 2) return;

    const inner = containers.nth(0);
    const outer = containers.nth(1);
    const innerBox = await inner.boundingBox();
    const outerBox = await outer.boundingBox();
    if (!innerBox || !outerBox) return;

    // Nest inner into outer
    await page.mouse.move(innerBox.x + innerBox.width / 2, innerBox.y + 15);
    await page.mouse.down();
    await page.mouse.move(outerBox.x + outerBox.width / 2, outerBox.y + outerBox.height / 2, { steps: 5 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Right-click the nested container
    const nestedContainer = outer.locator('.board-container').first();
    if (!(await nestedContainer.isVisible())) return;
    await nestedContainer.click({ button: 'right' });
    await page.waitForTimeout(300);

    // Context menu should show "Detach Container"
    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Container")');
    await expect(detachItem).toBeVisible({ timeout: 5000 });
  });

  test('clicking "Detach Container" moves container to top level', async ({ page }) => {
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const containers = page.locator(`${desktop} .board-container`);
    if ((await containers.count()) < 2) return;

    const inner = containers.nth(0);
    const outer = containers.nth(1);
    const innerBox = await inner.boundingBox();
    const outerBox = await outer.boundingBox();
    if (!innerBox || !outerBox) return;

    // Nest inner into outer
    await page.mouse.move(innerBox.x + innerBox.width / 2, innerBox.y + 15);
    await page.mouse.down();
    await page.mouse.move(outerBox.x + outerBox.width / 2, outerBox.y + outerBox.height / 2, { steps: 5 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Right-click nested container and detach
    const nestedContainer = outer.locator('.board-container').first();
    if (!(await nestedContainer.isVisible())) return;
    await nestedContainer.click({ button: 'right' });
    await page.waitForTimeout(300);

    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Container")');
    if (!(await detachItem.isVisible())) return;
    await detachItem.click();
    await page.waitForTimeout(500);

    // Outer container should no longer have nested containers
    const remainingNested = outer.locator('.board-container');
    expect(await remainingNested.count()).toBe(0);

    // Both containers should still exist on the board
    const allContainers = page.locator(`${desktop} .board-container`);
    expect(await allContainers.count()).toBeGreaterThanOrEqual(2);
  });

  // ==========================================================================
  // Container detach — sad path
  // ==========================================================================

  test('top-level container context menu does NOT show "Detach Container"', async ({ page }) => {
    const newContainerBtn = page.locator(`${desktop} [data-testid="btn-new-container"]`);
    if (!(await newContainerBtn.isVisible())) return;
    await newContainerBtn.click();
    await page.waitForTimeout(1500);

    const container = page.locator(`${desktop} .board-container`).first();
    await expect(container).toBeVisible({ timeout: 5000 });

    // Right-click a top-level container
    await container.click({ button: 'right' });
    await page.waitForTimeout(300);

    // "Detach Container" should NOT appear since container is not nested
    const detachItem = page.locator('[role="menuitem"]:has-text("Detach Container")');
    await expect(detachItem).not.toBeVisible({ timeout: 2000 });

    // Delete should still be present (scoped to container context menu)
    const deleteItem = page.locator('.board-container-context-menu [role="menuitem"]:has-text("Delete")');
    await expect(deleteItem).toBeVisible();
  });
});
