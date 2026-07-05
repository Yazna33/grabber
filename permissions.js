/**
 * filemanager/permissions.js
 *
 * Capability / permission helpers.
 *
 * These delegate to the active behavior and provide a single source of
 * truth for what the current user can do in the current folder context.
 * Replaces repeated inline `if (isOwner || isCleaner)` blocks scattered
 * across filemanager.js.
 *
 * Depends on: behaviorRegistry.js, behaviors/standard.js, behaviors/recycle.js
 */

/**
 * Compute folder-level capabilities for the current context.
 * @param {object} mainContentData - appdata.fileManager.mainContent.data
 * @param {object} account         - active account object from getAccountActive()
 * @returns {object} capabilities map
 */
function computeFolderCapabilities(mainContentData, account) {
    const behavior = resolveCurrentBehavior(mainContentData);
    return behavior.computeCapabilities(mainContentData, account);
}

/**
 * Compute item-level capabilities for a given child item.
 * @param {object} item            - the child content object
 * @param {object} account         - active account object from getAccountActive()
 * @param {object} mainContentData - appdata.fileManager.mainContent.data
 * @returns {object} item capabilities map
 */
function computeItemCapabilities(item, account, mainContentData) {
    const behavior = resolveCurrentBehavior(mainContentData);
    return behavior.computeItemCapabilities(item, account);
}

// ---------------------------------------------------------------------------
// Convenience helpers — avoids re-computing the full capabilities object
// when only one flag is needed.
// ---------------------------------------------------------------------------

function canDeleteContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canDelete;
}

function canRestoreContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canRestore;
}

function canCopyContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canCopy;
}

function canMoveContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canMove;
}

function canImportContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canImport;
}

function canShareContent(item, account, mainContentData) {
    return computeItemCapabilities(item, account, mainContentData).canShare;
}

/**
 * Return the delete mode ('soft' or 'permanent') for the current folder.
 * 'soft'      → items may go to recycle bin (backend decides)
 * 'permanent' → items are permanently deleted immediately
 * @param {object} mainContentData
 * @returns {string}
 */
function getDeleteMode(mainContentData) {
    const behavior = resolveCurrentBehavior(mainContentData);
    // Pass a minimal stub for account since delete mode is folder-level
    return behavior.computeCapabilities(mainContentData, {}).deleteMode;
}
