/**
 * filemanager/render/toolbar.js
 *
 * Renders the file manager toolbar area (#filemanager_mainbuttons).
 * Extracted from initFilemanager() during Phase 5 cleanup.
 *
 * Signature:
 *   renderFilemanagerToolbar(mainData, folderCaps)
 *
 * @param {object} mainData   - appdata.fileManager.mainContent.data
 * @param {object} folderCaps - result of computeFolderCapabilities(mainData, account)
 *
 * Depends on globals: appdata, hideMainButtons
 */
function renderFilemanagerToolbar(mainData, folderCaps) {
    const el = id => document.getElementById(id);

    el("filemanager_mainbuttons").classList.remove("hidden");

    // Select-all checkbox — only useful when there are items
    if (mainData.childrenCount > 0) {
        el("filemanager_mainbuttons_checkboxAll").classList.remove("hidden");
    }

    // Sort / filter / search buttons
    if (folderCaps.canSort) {
        el("filemanager_mainbuttons_sort").classList.remove("hidden");
    }
    if (folderCaps.canFilter) {
        el("filemanager_mainbuttons_filter").classList.remove("hidden");
    }
    if (folderCaps.canSearch) {
        el("filemanager_mainbuttons_search").classList.remove("hidden");
    }

    // Refresh is always visible once the toolbar is shown
    el("filemanager_mainbuttons_refresh").classList.remove("hidden");

    // Owner-specific action buttons
    if (folderCaps.canShare) {
        el("filemanager_mainbuttons_share").classList.remove("hidden");
    }
    if (folderCaps.canCreateFolder) {
        el("filemanager_mainbuttons_createFolder").classList.remove("hidden");
    }
    if (folderCaps.canUpload) {
        el("filemanager_mainbuttons_uploadFiles").classList.remove("hidden");
    }
    if (folderCaps.canImport) {
        el("filemanager_mainbuttons_import").classList.remove("hidden");
    }

    // Recycle bin: restore folder button (shown for subfolders inside the bin)
    if (folderCaps.canRestoreFolder) {
        el("filemanager_mainbuttons_restoreFolder").classList.remove("hidden");
    }

    // Recycle bin: empty button (shown only on the recycle bin root)
    if (folderCaps.canEmptyRecycleBin) {
        el("filemanager_mainbuttons_emptyRecycleBin").classList.remove("hidden");
    }

    // Recycle bin: disable button (shown only on the recycle bin root, owner only)
    if (folderCaps.canRemoveRecycleBin) {
        el("filemanager_mainbuttons_removeRecycleBin").classList.remove("hidden");
    }

    // Copy / move pending state — restore buttons if a clipboard operation is in progress
    if (folderCaps.canUpload) {
        if (appdata.fileManager.toCopy != null) {
            el('filemanager_mainbuttons_copyhere_countvalue').innerText = appdata.fileManager.toCopy.split(",").length;
            el('filemanager_mainbuttons_copyhere').classList.remove('hidden');
            el('filemanager_mainbuttons_copycancel').classList.remove('hidden');
            hideMainButtons(true);
        }
        if (appdata.fileManager.toMove != null) {
            el('filemanager_mainbuttons_movehere_countvalue').innerText = appdata.fileManager.toMove.split(",").length;
            el('filemanager_mainbuttons_movehere').classList.remove('hidden');
            el('filemanager_mainbuttons_movecancel').classList.remove('hidden');
            hideMainButtons(true);
        }
    }

    // Sort icons and active-filter highlight
    if (folderCaps.canSort) {
        // Reset all sort icons then apply the active one
        document.querySelectorAll('.sort-icon').forEach(icon => icon.innerHTML = '');
        document.querySelectorAll('.filemanager_mainbuttons_sort_value').forEach(link => {
            if (link.dataset.sort === appdata.fileManager.sortField) {
                const icon = link.querySelector('.sort-icon');
                icon.innerHTML = appdata.fileManager.sortDirection === 1
                    ? '<i class="fas fa-sort-up"></i>'
                    : '<i class="fas fa-sort-down"></i>';
            }
        });

        // Highlight filter button when a filter is active
        if (appdata.fileManager.contentFilter !== "") {
            const filterBtn = el("filemanager_mainbuttons_filter");
            filterBtn.classList.replace("bg-gray-600", "bg-yellow-600");
            filterBtn.classList.replace("hover:bg-gray-700", "hover:bg-yellow-700");
        }
    }

    // Show or hide the "Removal date" sort option depending on the folder type.
    // It is only relevant inside the recycle bin where recycleDeletedAt is populated.
    const removalDateOption = el("filemanager_sort_recycleDeletedAt");
    if (removalDateOption) {
        if (folderCaps.canSortByRemovalDate) {
            removalDateOption.classList.remove("hidden");
        } else {
            removalDateOption.classList.add("hidden");
        }
    }
}
