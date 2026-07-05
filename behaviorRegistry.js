/**
 * filemanager/behaviorRegistry.js
 *
 * Folder behavior registry and resolver.
 *
 * A "behavior" object describes how the file manager should behave for a
 * given folder type (standard, recycle, etc.).  It is the single
 * centralized place where the current folder type is resolved.
 *
 * Usage:
 *   const behavior = resolveCurrentBehavior(appdata.fileManager.mainContent.data);
 *   const caps = behavior.computeCapabilities(mainContentData, account);
 *
 * Depends on: nothing (behaviors register themselves after this file loads)
 */

const _folderBehaviorRegistry = {};

/**
 * Register a behavior object under the given type key.
 * Behavior files (standard.js, recycle.js, …) call this at load time.
 * @param {string} type - e.g. 'standard', 'recycle'
 * @param {object} behavior
 */
function registerFolderBehavior(type, behavior) {
    _folderBehaviorRegistry[type] = behavior;
}

/**
 * Resolve the behavior type string for the currently open folder.
 *
 * Rules (add more here as new folder types are introduced):
 *   - isRecycle === true       →  'recycle'  (the recycle bin root folder itself)
 *   - recycleDeletedAt is set  →  'recycle'  (a subfolder that lives inside the recycle bin;
 *                                             the API propagates this field recursively to all
 *                                             descendants when a folder is recycled, and unsets
 *                                             it recursively when a folder is restored)
 *   - everything else          →  'standard'
 *
 * @param {object} mainContentData - appdata.fileManager.mainContent.data
 * @returns {string} behavior type key
 */
function resolveFolderBehaviorType(mainContentData) {
    if (mainContentData && mainContentData.isRecycle === true) {
        return 'recycle';
    }
    // Subfolders inside the recycle bin carry a recycleDeletedAt timestamp set by the
    // server.  Treat them identically to the recycle bin root so that no upload /
    // download / copy / paste / share buttons are shown while inside the recycle bin.
    if (mainContentData && mainContentData.recycleDeletedAt) {
        return 'recycle';
    }
    return 'standard';
}

/**
 * Return the registered behavior object for the given type.
 * Falls back to 'standard' if the type is not registered.
 * @param {string} type
 * @returns {object} behavior
 */
function getFolderBehavior(type) {
    return _folderBehaviorRegistry[type] || _folderBehaviorRegistry['standard'];
}

/**
 * Resolve and return the behavior object for the current folder.
 * This is the main entry point for all behavior-based decisions.
 * @param {object} mainContentData - appdata.fileManager.mainContent.data
 * @returns {object} behavior
 */
function resolveCurrentBehavior(mainContentData) {
    const type = resolveFolderBehaviorType(mainContentData);
    return getFolderBehavior(type);
}
