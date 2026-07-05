/**
 * filemanager/behaviors/standard.js
 *
 * Standard folder behavior.
 * Applied to all regular folders.
 *
 * Depends on: behaviorRegistry.js (loaded before this file)
 */

const standardFolderBehavior = {
    type: 'standard',

    /**
     * Compute folder-level capabilities for a standard folder.
     * @param {object} mainContentData - appdata.fileManager.mainContent.data
     * @param {object} account - active account from getAccountActive()
     * @returns {object} capabilities
     */
    computeCapabilities(mainContentData, account) {
        const isOwner   = mainContentData.isOwner === true;
        const isCleaner = account && account.isCleaner === true;
        const isRoot    = mainContentData.isRoot === true;

        return {
            // Toolbar actions
            canUpload:          isOwner,
            canCreateFolder:    isOwner,
            canShare:           isOwner,
            canImport:          !isOwner,
            canCopy:            isOwner,
            canMove:            isOwner,
            canDelete:          isOwner || isCleaner,
            canDeleteSelf:      (isOwner || isCleaner) && !isRoot,
            canRestore:         false,
            canEmptyRecycleBin: false,
            canRemoveRecycleBin: false,
            canSearch:          true,
            canFilter:          true,
            canSort:            true,
            canSortByRemovalDate: false,
            canDownload:        true,

            // Abuse report (shown to non-owners who can access)
            canShowAbuse:       !isOwner && mainContentData.canAccess === true,
            canShowAbuseRemove: isCleaner,

            // Delete semantics
            // 'soft' = items may move to recycle bin if the account has one;
            //          the backend decides the actual behavior.
            deleteMode: 'soft',

            // UI labels / icons for the current folder header
            folderIcon:     'fas fa-folder-open text-yellow-400',
            folderTitle:    mainContentData.name,
            emptyStateText: 'No items to display',
        };
    },

    /**
     * Compute item-level capabilities for a single child item.
     * @param {object} item    - child content object
     * @param {object} account - active account from getAccountActive()
     * @returns {object} item capabilities
     */
    computeItemCapabilities(item, account) {
        const isOwner   = item.isOwner === true;
        const isCleaner = account && account.isCleaner === true;

        return {
            canOpen:          true,
            canDownload:      true,
            canPlay:          true,
            canShare:         isOwner && item.type === 'folder',
            canImport:        !isOwner,
            canRename:        isOwner,
            canCopy:          isOwner,
            canMove:          isOwner,
            canDelete:        isOwner || isCleaner,
            canRestore:       false,
            canShowProperties: true,

            deleteLabel: 'Delete',
            deleteIcon:  'fas fa-trash',
        };
    },
};

// Self-register into the behavior registry.
if (typeof registerFolderBehavior === 'function') {
    registerFolderBehavior('standard', standardFolderBehavior);
}
