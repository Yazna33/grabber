/**
 * filemanager/behaviors/recycle.js
 *
 * Recycle bin folder behavior.
 * Applied when the opened folder has isRecycle === true (API field).
 *
 * Depends on: behaviorRegistry.js (loaded before this file)
 */

const recycleFolderBehavior = {
    type: 'recycle',

    /**
     * Compute folder-level capabilities for the recycle bin.
     * @param {object} mainContentData - appdata.fileManager.mainContent.data
     * @param {object} account - active account from getAccountActive()
     * @returns {object} capabilities
     */
    computeCapabilities(mainContentData, account) {
        const isOwner       = mainContentData.isOwner === true;
        // Distinguish the recycle bin root from subfolders that live inside it.
        // Root:    isRecycle === true  (the bin itself)
        // Subfolder: recycleDeletedAt is set (a folder that was recycled into the bin)
        const isRecycleRoot = mainContentData.isRecycle === true;

        return {
            // Toolbar actions — most are disabled inside the recycle bin
            canUpload:          false,
            canCreateFolder:    false,
            canShare:           false,
            canImport:          false,
            canCopy:            false,
            canMove:            false,
            canDelete:          isOwner,                      // permanent delete of items inside
            canRestore:         isOwner,                      // restore selected items — all recycle contexts
            canRestoreFolder:   isOwner && !isRecycleRoot,    // restore this folder itself — subfolders only
            canEmptyRecycleBin: isOwner && isRecycleRoot,     // empty bin — root only
            canRemoveRecycleBin: isOwner && isRecycleRoot,    // disable the recycle bin — root only
            canSearch:          false,
            canFilter:          false,
            canSort:            true,
            canSortByRemovalDate: true,
            canDownload:        false,

            canShowAbuse:       false,
            canShowAbuseRemove: false,

            // The recycle bin (root or subfolder) cannot be deleted from its own context menu.
            canDeleteSelf:      false,

            // Delete semantics — always permanent inside the recycle bin
            deleteMode: 'permanent',

            // UI labels / icons for the current folder header
            folderIcon:     'fas fa-trash text-gray-400',
            folderTitle:    mainContentData.name,
            emptyStateText: 'Recycle bin is empty',
        };
    },

    /**
     * Compute item-level capabilities for items inside the recycle bin.
     * @param {object} item    - child content object
     * @param {object} account - active account from getAccountActive()
     * @returns {object} item capabilities
     */
    computeItemCapabilities(item, account) {
        const isOwner = item.isOwner === true;

        return {
            canOpen:           item.type === 'folder',
            canDownload:       false,
            canPlay:           false,
            canShare:          false,
            canImport:         false,
            canRename:         false,
            canCopy:           false,
            canMove:           false,
            canDelete:         isOwner,   // permanent delete
            canRestore:        isOwner,
            canShowProperties: true,

            deleteLabel: 'Delete permanently',
            deleteIcon:  'fas fa-trash',
        };
    },
};

// Self-register into the behavior registry.
if (typeof registerFolderBehavior === 'function') {
    registerFolderBehavior('recycle', recycleFolderBehavior);
}
