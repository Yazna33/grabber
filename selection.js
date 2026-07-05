/**
 * filemanager/selection.js
 *
 * Item selection helpers extracted from filemanager.js.
 *
 * Manages checkbox state for file manager items, including
 * shift-click range selection and the "select all" control.
 *
 * Depends on globals: appdata, getAccountActive, hideMainButtons, cancelCopyMove
 */

/**
 * Handle a single checkbox change event for a file manager item.
 *
 * @param {HTMLElement} eventTarget       - the checkbox element that changed
 * @param {boolean}     processDomGeneral  - update the toolbar UI (count, bulk buttons)
 * @param {boolean}     processDomCopyMove - cancel any in-progress copy/move operation
 */
async function itemCheckboxChangeEvent(eventTarget, processDomGeneral, processDomCopyMove) {
    const itemId = eventTarget.closest('[data-item-id]').getAttribute('data-item-id');
    if (eventTarget.checked) {
        appdata.fileManager.contentsSelected[itemId] = true;
    } else {
        delete appdata.fileManager.contentsSelected[itemId];
    }

    // Shift-click: fill the range between the last selected item and this one
    if (appdata.pressedKeys[16] == true && appdata.fileManager.lastContentSelected.processing == false && appdata.fileManager.lastContentSelected.id) {
        appdata.fileManager.lastContentSelected.processing = true;

        var lastIndex = Array.prototype.indexOf.call(document.querySelectorAll(".item_checkbox"), document.querySelector(`[data-item-id='${appdata.fileManager.lastContentSelected.id}']`).querySelector(".item_checkbox"));
        var index = Array.prototype.indexOf.call(document.querySelectorAll(".item_checkbox"), document.querySelector(`[data-item-id='${itemId}']`).querySelector(".item_checkbox"));

        while (index != lastIndex) {
            document.querySelectorAll(".item_checkbox")[index].checked = appdata.fileManager.lastContentSelected.checked;
            document.querySelectorAll(".item_checkbox")[index].dispatchEvent(new Event('change', { bubbles: true }));
            if (index > lastIndex) {
                index--;
            } else {
                index++;
            }
        }

        appdata.fileManager.lastContentSelected.processing = false;
    } else {
        appdata.fileManager.lastContentSelected.id = itemId;
        appdata.fileManager.lastContentSelected.checked = eventTarget.checked;
    }

    if (processDomGeneral == true) {
        if (Object.keys(appdata.fileManager.contentsSelected).length == document.querySelectorAll(".item_checkbox").length) {
            document.getElementById("filemanager_mainbuttons_checkboxAll_input").checked = true;
        } else {
            document.getElementById("filemanager_mainbuttons_checkboxAll_input").checked = false;
        }

        if (Object.keys(appdata.fileManager.contentsSelected).length == 0) {
            document.getElementById("filemanager_mainbuttons_checkboxAll_count").classList.add('hidden');
            document.getElementById("filemanager_mainbuttons_download").classList.add('hidden');
            document.getElementById("filemanager_mainbuttons_copy").classList.add('hidden');
            document.getElementById("filemanager_mainbuttons_move").classList.add('hidden');
            document.getElementById("filemanager_mainbuttons_delete").classList.add('hidden');
            document.getElementById("filemanager_mainbuttons_restore").classList.add('hidden');

            if (appdata.fileManager.toCopy == null && appdata.fileManager.toMove == null) {
                hideMainButtons(false);
            }
        } else {
            var accountActive = await getAccountActive();
            hideMainButtons(true);

            document.getElementById("filemanager_mainbuttons_checkboxAll_count").classList.remove('hidden');
            document.getElementById("filemanager_mainbuttons_checkboxAll_countvalue").innerText = Object.keys(appdata.fileManager.contentsSelected).length;

            // Use the folder behavior/capabilities system to decide which bulk
            // action buttons to reveal. This correctly handles the recycle bin
            // (where copy, move and download are forbidden) and any future
            // folder types without needing changes here.
            const mainData = appdata.fileManager.mainContent.data;
            const folderCaps = computeFolderCapabilities(mainData, accountActive);
            if (folderCaps.canDownload) {
                document.getElementById("filemanager_mainbuttons_download").classList.remove('hidden');
            }
            if (folderCaps.canCopy) {
                document.getElementById("filemanager_mainbuttons_copy").classList.remove('hidden');
            }
            if (folderCaps.canMove) {
                document.getElementById("filemanager_mainbuttons_move").classList.remove('hidden');
            }
            if (folderCaps.canDelete) {
                document.getElementById("filemanager_mainbuttons_delete").classList.remove('hidden');
            }
            if (folderCaps.canRestore) {
                document.getElementById("filemanager_mainbuttons_restore").classList.remove('hidden');
            }
        }
    }

    // Cancel any in-progress copy/move when the user starts selecting
    if (processDomCopyMove == true && (appdata.fileManager.toCopy != null || appdata.fileManager.toMove != null)) {
        cancelCopyMove();
    }
}

/**
 * Select or deselect all visible item checkboxes.
 *
 * @param {boolean} checked           - true to check all, false to uncheck all
 * @param {boolean} processDomCopyMove - cancel any in-progress copy/move operation
 */
async function processAllCheckboxes(checked, processDomCopyMove) {
    const checkboxes = document.querySelectorAll('.item_checkbox');
    const lastIndex = checkboxes.length - 1;
    if (checked) {
        for (const [index, checkbox] of checkboxes.entries()) {
            checkbox.checked = true;
            await itemCheckboxChangeEvent(checkbox, index === lastIndex, processDomCopyMove);
        }
    } else {
        for (const [index, checkbox] of checkboxes.entries()) {
            checkbox.checked = false;
            await itemCheckboxChangeEvent(checkbox, index === lastIndex, processDomCopyMove);
        }
    }
}
