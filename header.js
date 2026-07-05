/**
 * filemanager/render/header.js
 *
 * Renders the file manager main-content header area (#filemanager_maincontent).
 * Extracted from initFilemanager() during Phase 5 cleanup.
 *
 * Signature:
 *   renderFilemanagerHeader(mainData, folderCaps)
 *
 * @param {object} mainData   - appdata.fileManager.mainContent.data
 * @param {object} folderCaps - result of computeFolderCapabilities(mainData, account)
 *
 * Depends on global: appdata (for direct-links and properties data which mirrors mainData)
 */
function renderFilemanagerHeader(mainData, folderCaps) {
    // Short-hand helpers to reduce repetition
    const el  = id  => document.getElementById(id);
    const qs  = sel => document.querySelector(sel);

    // Reveal the main content section and tag it with the folder id
    el("filemanager_maincontent").classList.remove("hidden");
    el("filemanager_maincontent").setAttribute('data-item-id', mainData.id);

    // Back button — shown when there is a parent folder
    if (mainData.parentFolder || sessionStorage.getItem(mainData.id + "_parentFolder")) {
        el("filemanager_maincontent_back").classList.remove("hidden");
    }

    // Folder icon and title (behavior-driven)
    el("filemanager_maincontent_icon").innerHTML = `<i class="${folderCaps.folderIcon} text-2xl mr-2"></i>`;
    el("filemanager_maincontent_name").innerText = folderCaps.folderTitle;

    // Creation time — only shown for sortable (standard) folders
    if (folderCaps.canSort) {
        el("filemanager_maincontent_createtime").classList.remove("hidden");
        el("filemanager_maincontent_createtimevalue").innerText = new Date(mainData.createTime * 1000).toLocaleString();
    }

    // Folder-level action dropdown
    const dropdown = el("filemanager_maincontent_dropdown");
    dropdown.classList.remove("hidden");

    if (folderCaps.canSort) {
        dropdown.querySelector(".item_playallmedia").classList.remove("hidden");
    }
    if (folderCaps.canDownload) {
        dropdown.querySelector(".item_download").classList.remove("hidden");
    }
    if (folderCaps.canShare) {
        dropdown.querySelector(".item_share").classList.remove("hidden");
    }
    // Use capability flags so special folder types (recycle bin, etc.) correctly
    // suppress rename / copy / move even when the user is the owner.
    // canCopy/canMove are already false for the recycle bin behavior.
    if (mainData.isOwner && folderCaps.canCopy) {
        dropdown.querySelector(".item_rename").classList.remove("hidden");
        if (!mainData.isRoot) {
            dropdown.querySelector(".item_copy").classList.remove("hidden");
        }
    }
    if (mainData.isOwner && folderCaps.canMove && !mainData.isRoot) {
        dropdown.querySelector(".item_move").classList.remove("hidden");
    }
    if (folderCaps.canImport) {
        dropdown.querySelector(".item_import").classList.remove("hidden");
    }
    if (folderCaps.canRestoreFolder) {
        dropdown.querySelector(".item_restore").classList.remove("hidden");
    }
    if (folderCaps.canEmptyRecycleBin) {
        dropdown.querySelector(".item_emptyRecycleBin").classList.remove("hidden");
    }
    if (folderCaps.canRemoveRecycleBin) {
        dropdown.querySelector(".item_removeRecycleBin").classList.remove("hidden");
    }
    if (folderCaps.canDeleteSelf) {
        dropdown.querySelector(".item_delete").classList.remove("hidden");
    }
    dropdown.querySelector(".item_properties").classList.remove("hidden");

    // Property badges (public / password / expire / tags)
    if (mainData.isOwner) {
        ['public', 'password', 'expire', 'tags'].forEach(prop => {
            if (mainData[prop]) {
                qs(`#filemanager_maincontent_properties_${prop}`)?.classList.remove('hidden');
            }
        });
    }

    // Direct-links badge
    if (mainData.directLinks && Object.keys(mainData.directLinks).length > 0) {
        const directLinksCount = Object.keys(mainData.directLinks).length;
        const directLinkText = `${directLinksCount} direct link${directLinksCount > 1 ? 's' : ''}`;
        qs('#filemanager_maincontent_properties_directlink_value').textContent = directLinkText;
        qs('#filemanager_maincontent_properties_directlink').classList.remove('hidden');
    }

    // Item count
    el("filemanager_maincontent_itemscount").innerText = mainData.childrenCount;
}
