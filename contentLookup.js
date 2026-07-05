/**
 * filemanager/contentLookup.js
 *
 * Helpers for looking up content from the currently loaded file manager state.
 * These replace repeated inline lookups that appear throughout filemanager.js.
 *
 * Depends on globals: appdata
 */

/**
 * Return the main content data object (the currently open folder).
 * @returns {object}
 */
function getMainContentData() {
    return appdata.fileManager.mainContent.data;
}

/**
 * Look up a child item by ID from the currently loaded folder.
 * Returns null if not found.
 * @param {string} contentId
 * @returns {object|null}
 */
function getChildContent(contentId) {
    const children = appdata.fileManager.mainContent.data.children;
    if (children && children[contentId] !== undefined) {
        return children[contentId];
    }
    return null;
}

/**
 * Resolve a content object by ID.
 * Checks the main content first, then children.
 * Returns null if not found.
 * @param {string} contentId
 * @returns {object|null}
 */
function resolveContent(contentId) {
    const mainData = appdata.fileManager.mainContent.data;
    if (contentId === mainData.id) {
        return mainData;
    }
    if (mainData.children && mainData.children[contentId] !== undefined) {
        return mainData.children[contentId];
    }
    return null;
}
