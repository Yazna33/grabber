/**
 * filemanager/actions.js
 *
 * File manager click-action registry.
 * Phase 5 extraction — replaces the ~38 inline `if (eventTarget.closest(...))` blocks
 * that were previously embedded in main.js.
 *
 * Public API:
 *   dispatchFilemanagerAction(eventTarget, event) → Promise<boolean>
 *     Returns true when an action was matched and handled; false otherwise.
 *     Call with `await` from the main document click listener.
 *
 * Depends on globals defined by other scripts loaded before main.js:
 *   appdata, loadUrl, processAllCheckboxes, importContent, shareContent,
 *   downloadContent, downloadBulkContents, copyContent, copyHere, cancelCopyMove,
 *   moveContent, moveHere, deleteContents, emptyRecycleBin, createFolderFetch,
 *   refreshFilemanager, playAllContent, closeAllContent, playContent, openContent,
 *   renameContent, restoreContent, showProperties, showSettings,
 *   setContentToMainContent, loadPage, initFilemanager, showAbuseReportPopup,
 *   createPopup, createAlert, searchFetch, humanFileSize, getIconForMimeType,
 *   getAccountActive, hideMainButtons, closePopup, updateURLParameter
 */

// ---------------------------------------------------------------------------
// Internal helper
// ---------------------------------------------------------------------------

/**
 * Return the data-item-id from the nearest ancestor that carries it,
 * or null if none found (guards against null-dereference in handlers).
 */
function _fmGetItemId(event) {
    const el = event.target.closest('[data-item-id]');
    return el ? el.getAttribute('data-item-id') : null;
}

// ---------------------------------------------------------------------------
// Action registry — ordered array of [cssSelector, asyncHandlerFn] pairs.
// dispatchFilemanagerAction() walks the list and calls the first match.
// ---------------------------------------------------------------------------

const _filemanagerClickRegistry = [

    // ── Navigation ──────────────────────────────────────────────────────────

    ['#filemanager_maincontent_back', async (et, ev) => {
        const parentLink = appdata.fileManager.mainContent.data.parentFolder
            || sessionStorage.getItem(appdata.fileManager.mainContent.data.id + "_parentFolder");
        loadUrl("/d/" + parentLink);
    }],

    // ── Toolbar: selection ───────────────────────────────────────────────────

    ['#filemanager_mainbuttons_checkboxAll_input', async (et, ev) => {
        processAllCheckboxes(et.checked, true);
    }],

    // ── Toolbar: import current folder ────────────────────────────────────

    ['#filemanager_mainbuttons_import', async (et, ev) => {
        await importContent(appdata.fileManager.mainContent.data);
    }],

    // ── Toolbar: share current folder ────────────────────────────────────

    ['#filemanager_mainbuttons_share', async (et, ev) => {
        shareContent(appdata.fileManager.mainContent.data);
    }],

    // ── Toolbar: bulk download selected items ─────────────────────────────

    ['#filemanager_mainbuttons_download', async (et, ev) => {
        const items = appdata.fileManager.contentsSelected;
        if (Object.keys(items).length === 1) {
            downloadContent(Object.keys(items)[0]);
        } else {
            createAlert('loading', 'Generating download link ...');
            const itemsString = Object.keys(items).join(',');
            try {
                await downloadBulkContents(appdata.fileManager.mainContent.data.id, itemsString);
            } catch (error) {
                createAlert('error', error.message);
            }
        }
        processAllCheckboxes(false, true);
    }],

    // ── Toolbar: stage selected items for copy ────────────────────────────

    ['#filemanager_mainbuttons_copy', async (et, ev) => {
        const items = JSON.parse(JSON.stringify(appdata.fileManager.contentsSelected));
        copyContent(items);
        processAllCheckboxes(false, false);
    }],

    // ── Toolbar: complete a pending copy here ─────────────────────────────

    ['#filemanager_mainbuttons_copyhere', async (et, ev) => {
        await copyHere();
    }],

    // ── Toolbar: cancel copy ──────────────────────────────────────────────

    ['#filemanager_mainbuttons_copycancel', async (et, ev) => {
        cancelCopyMove();
    }],

    // ── Toolbar: stage selected items for move ────────────────────────────

    ['#filemanager_mainbuttons_move', async (et, ev) => {
        const items = JSON.parse(JSON.stringify(appdata.fileManager.contentsSelected));
        moveContent(items);
        processAllCheckboxes(false, false);
    }],

    // ── Toolbar: complete a pending move here ─────────────────────────────

    ['#filemanager_mainbuttons_movehere', async (et, ev) => {
        await moveHere();
    }],

    // ── Toolbar: cancel move ──────────────────────────────────────────────

    ['#filemanager_mainbuttons_movecancel', async (et, ev) => {
        cancelCopyMove();
    }],

    // ── Toolbar: delete selected items ────────────────────────────────────

    ['#filemanager_mainbuttons_delete', async (et, ev) => {
        const items = appdata.fileManager.contentsSelected;
        const itemsString = Object.keys(items).join(',');
        deleteContents(itemsString);
    }],

    // ── Toolbar: bulk restore selected items (recycle bin only) ───────────

    ['#filemanager_mainbuttons_restore', async (et, ev) => {
        const items = appdata.fileManager.contentsSelected;
        const itemsString = Object.keys(items).join(',');
        await restoreContents(itemsString);
    }],

    // ── Toolbar: restore current folder (recycle subfolder only) ─────────

    ['#filemanager_mainbuttons_restoreFolder', async (et, ev) => {
        restoreContent(appdata.fileManager.mainContent.data.id);
    }],

    // ── Toolbar: empty recycle bin ────────────────────────────────────────

    ['#filemanager_mainbuttons_emptyRecycleBin', async (et, ev) => {
        emptyRecycleBin();
    }],

    // ── Toolbar: disable recycle bin (remove the feature entirely) ────────

    ['#filemanager_mainbuttons_removeRecycleBin', async (et, ev) => {
        removeRecycleBin();
    }],

    // ── Toolbar: create folder ────────────────────────────────────────────

    ['#filemanager_mainbuttons_createFolder', async (et, ev) => {
        createPopup({
            icon: 'fas fa-folder-plus',
            title: 'Create Folder',
            content: `
                <form id="popup_createFolderForm" class="space-y-4">
                    <div class="space-y-1">
                        <p class="text-sm text-gray-400">Enter the name of the new folder</p>
                        <div class="relative">
                            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <i class="fas fa-folder text-gray-400"></i>
                            </div>
                            <input 
                                type="text" 
                                id="popup_folderName" 
                                name="folderName" 
                                placeholder="Enter folder name..." 
                                required 
                                class="w-full pl-10 pr-3 py-2 bg-gray-700 text-white placeholder-gray-400 rounded-lg border border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition duration-200"
                                maxlength="255"
                            >
                        </div>
                        <p class="text-xs text-gray-400 text-left">
                            <i class="fas fa-info-circle mr-1"></i>
                            Maximum 255 characters allowed
                        </p>
                    </div>
                    <div class="flex justify-center pt-2">
                        <button 
                            type="submit" 
                            class="inline-flex items-center px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            <i class="fas fa-folder-plus mr-2"></i>
                            Create Folder
                        </button>
                    </div>
                </form>
            `
        });
        document.getElementById('popup_folderName').focus();
    }],

    // ── Toolbar: upload files ─────────────────────────────────────────────

    ['#filemanager_mainbuttons_uploadFiles', async (et, ev) => {
        document.querySelector('.uploadInput').click();
    }],

    // ── Toolbar: change sort field/direction ──────────────────────────────

    ['.filemanager_mainbuttons_sort_value', async (et, ev) => {
        const selectedSortField = et.closest('.filemanager_mainbuttons_sort_value').getAttribute('data-sort');
        if (appdata.fileManager.sortField === selectedSortField) {
            appdata.fileManager.sortDirection = appdata.fileManager.sortDirection === -1 ? 1 : -1;
        } else {
            appdata.fileManager.sortField = selectedSortField;
            appdata.fileManager.sortDirection = (appdata.fileManager.sortField === 'name') ? 1 : -1;
        }
        localStorage.setItem('fileManagerSortField', appdata.fileManager.sortField);
        localStorage.setItem('fileManagerSortDirection', appdata.fileManager.sortDirection);
        await refreshFilemanager();
    }],

    // ── Toolbar: filter ───────────────────────────────────────────────────

    ['#filemanager_mainbuttons_filter', async (et, ev) => {
        createPopup({
            icon: 'fas fa-filter',
            title: 'Filter Folder Content',
            content: `
                <div class="min-h-full space-y-6">
                    <div class="flex items-center space-x-3 pb-4 border-b border-gray-600">
                        <i class="fas fa-folder text-yellow-400 text-2xl"></i>
                        <div>
                            <span class="text-gray-400 text-sm">Current folder:</span>
                            <h2 class="text-lg font-bold text-white">${appdata.fileManager.mainContent.data.name}</h2>
                        </div>
                    </div>
        
                    ${appdata.fileManager.contentFilter ? `
                        <div class="bg-yellow-900 bg-opacity-20 border border-yellow-800 rounded-lg p-4">
                            <div class="flex space-x-3">
                                <i class="fas fa-exclamation-triangle text-yellow-400 text-xl mt-1"></i>
                                <div class="space-y-2">
                                    <p class="text-gray-300 text-sm">
                                        Content is currently being filtered. To disable filtering, clear the input field and click "Apply Filter".
                                    </p>
                                </div>
                            </div>
                        </div>
                    ` : ''}
        
                    <div class="bg-blue-900 bg-opacity-20 border border-blue-800 rounded-lg p-4">
                        <div class="flex space-x-3">
                            <i class="fas fa-info-circle text-blue-400 text-xl mt-1"></i>
                            <div class="space-y-2">
                                <p class="text-gray-300 text-sm">
                                    Filter lets you quickly find specific items within the current folder by showing only the items whose <strong>name</strong> or <strong>tags</strong> match your input.
                                </p>
                                <div class="flex items-center space-x-2 text-xs text-gray-400">
                                    <i class="fas fa-exclamation-circle"></i>
                                    <p>Unlike search, filtering only applies to the current folder and is not recursive.</p>
                                </div>
                            </div>
                        </div>
                    </div>
        
                    <div class="bg-gray-800 bg-opacity-50 border border-gray-700 p-4 rounded-xl shadow-lg">
                        <form id="popup_filterForm" class="space-y-4">
                            <div class="space-y-2">
                                <label for="popup_filterInput" class="block text-sm font-medium text-gray-300">
                                    Filter Term
                                </label>
                                <div class="relative">
                                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <i class="fas fa-search text-gray-400"></i>
                                    </div>
                                    <input 
                                        type="text" 
                                        id="popup_filterInput" 
                                        name="filterInput" 
                                        placeholder="Enter text to filter items..." 
                                        value="${appdata.fileManager.contentFilter}"
                                        class="w-full pl-10 pr-4 py-2 bg-gray-700 rounded-lg border border-gray-600 
                                            text-white placeholder-gray-400
                                            focus:ring-2 focus:ring-blue-500 focus:border-transparent 
                                            transition duration-200 ease-in-out"
                                    >
                                    ${appdata.fileManager.contentFilter ? `
                                        <button type="button" 
                                            class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white"
                                            onclick="document.getElementById('popup_filterInput').value = ''">
                                            <i class="fas fa-times"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
            
                            <div class="flex space-x-3 pt-4">
                                <button type="submit" 
                                    class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg
                                        transition duration-200 ease-in-out inline-flex items-center justify-center">
                                    <i class="fas fa-filter mr-2"></i>
                                    Apply Filter
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            `
        });
        document.getElementById('popup_filterInput').focus();
    }],

    // ── Toolbar: search ───────────────────────────────────────────────────

    ['#filemanager_mainbuttons_search', async (et, ev) => {
        const accountActive = await getAccountActive();
        if (accountActive.tier !== 'premium') {
            return createPopup({
                icon: 'fas fa-crown text-yellow-500',
                title: 'Premium Account Required',
                content: `
                    <div class="flex flex-col items-center space-y-6 p-6">
                        <div class="text-center space-y-3">
                            <p class="text-gray-300 text-lg">
                                Search is a Premium feature
                            </p>
                            <p class="text-gray-400 text-sm">
                                Upgrade to Premium to search through your files and folders and unlock all premium features!
                            </p>
                        </div>
                        
                        <div class="flex flex-col sm:flex-row gap-4 justify-center w-full max-w-md mx-auto">
                            <a href="/premium" 
                                class="closePopup w-full sm:w-auto px-6 py-2.5 rounded-lg bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-medium transition-all duration-200 flex items-center justify-center transform hover:scale-105">
                                <i class="fas fa-rocket mr-2"></i>
                                Upgrade to Premium
                            </a>
                            
                            <button onclick="closePopup()" 
                                class="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 transition-all duration-200 flex items-center justify-center transform hover:scale-105">
                                <i class="fas fa-clock mr-2"></i>
                                Maybe Later
                            </button>
                        </div>
                    </div>
                `
            });
        }
        createPopup({
            icon: 'fas fa-search',
            title: 'Search Files',
            content: `
                <div class="min-h-full space-y-6">
                    <div class="flex items-center space-x-3 pb-4 border-b border-gray-600">
                        <i class="fas fa-folder text-yellow-400 text-2xl"></i>
                        <div>
                            <span class="text-gray-400 text-sm">Searching in:</span>
                            <h2 class="text-lg font-bold text-white">${appdata.fileManager.mainContent.data.name}</h2>
                        </div>
                    </div>
        
                    <div class="bg-blue-900 bg-opacity-20 border border-blue-800 rounded-lg p-4">
                        <div class="flex space-x-3">
                            <i class="fas fa-info-circle text-blue-400 text-xl mt-1"></i>
                            <div class="space-y-2">
                                <p class="text-gray-300 text-sm">
                                    Search recursively through all files and folders within the current directory.
                                    You can search by:
                                </p>
                                <ul class="text-sm text-gray-300 space-y-1 ml-4">
                                    <li class="flex items-center space-x-2">
                                        <i class="fas fa-dot-circle text-xs text-blue-400"></i>
                                        <span>File or folder names</span>
                                    </li>
                                    <li class="flex items-center space-x-2">
                                        <i class="fas fa-dot-circle text-xs text-blue-400"></i>
                                        <span>Tags (if available)</span>
                                    </li>
                                </ul>
                                <div class="flex items-center space-x-2 text-xs text-gray-400 mt-2">
                                    <i class="fas fa-code-branch"></i>
                                    <p>More search criteria coming soon</p>
                                </div>
                            </div>
                        </div>
                    </div>
        
                    <div class="bg-gray-800 bg-opacity-50 border border-gray-700 p-4 rounded-xl shadow-lg">
                        <form id="popup_searchForm" class="space-y-4">
                            <div class="space-y-2">
                                <label for="popup_searchInput" class="block text-sm font-medium text-gray-300">
                                    Search Term
                                </label>
                                <div class="relative">
                                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <i class="fas fa-search text-gray-400"></i>
                                    </div>
                                    <input 
                                        type="text" 
                                        id="popup_searchInput" 
                                        name="searchInput" 
                                        placeholder="Enter text to search..." 
                                        required
                                        class="w-full pl-10 pr-4 py-2 bg-gray-700 rounded-lg border border-gray-600 
                                            text-white placeholder-gray-400
                                            focus:ring-2 focus:ring-blue-500 focus:border-transparent 
                                            transition duration-200 ease-in-out"
                                    >
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div class="space-y-2">
                                    <label for="popup_searchCreatedFrom" class="block text-sm font-medium text-gray-300">
                                        Created from
                                    </label>
                                    <input
                                        type="datetime-local"
                                        id="popup_searchCreatedFrom"
                                        name="searchCreatedFrom"
                                        class="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 
                                            text-white placeholder-gray-400
                                            focus:ring-2 focus:ring-blue-500 focus:border-transparent 
                                            transition duration-200 ease-in-out"
                                    >
                                </div>
                                <div class="space-y-2">
                                    <label for="popup_searchCreatedTo" class="block text-sm font-medium text-gray-300">
                                        Created to
                                    </label>
                                    <input
                                        type="datetime-local"
                                        id="popup_searchCreatedTo"
                                        name="searchCreatedTo"
                                        class="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 
                                            text-white placeholder-gray-400
                                            focus:ring-2 focus:ring-blue-500 focus:border-transparent 
                                            transition duration-200 ease-in-out"
                                    >
                                </div>
                            </div>
            
                            <div class="flex space-x-3 pt-4">
                                <button type="submit" 
                                    class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg
                                        transition duration-200 ease-in-out inline-flex items-center justify-center">
                                    <i class="fas fa-search mr-2"></i>
                                    Start Search
                                </button>
                            </div>
                        </form>
                    </div>
        
                    <div id="searchLoading" class="hidden">
                        <div class="flex items-center justify-center space-x-3 text-gray-400">
                            <i class="fas fa-circle-notch fa-spin"></i>
                            <span>Searching...</span>
                        </div>
                    </div>
                </div>
            `
        });
        document.getElementById('popup_searchInput').focus();
    }],

    // ── Toolbar: refresh ──────────────────────────────────────────────────

    ['#filemanager_mainbuttons_refresh', async (et, ev) => {
        await refreshFilemanager();
    }],

    // ── Item: play all media ──────────────────────────────────────────────

    ['.item_playallmedia', async (et, ev) => {
        playAllContent();
    }],

    // ── Item: close all media ─────────────────────────────────────────────

    ['.item_closeallmedia', async (et, ev) => {
        closeAllContent();
    }],

    // ── Item: download ────────────────────────────────────────────────────

    ['.item_download', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) downloadContent(itemId);
    }],

    // ── Item: import ──────────────────────────────────────────────────────

    ['.item_import', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (!itemId) return;
        let content;
        if (itemId === appdata.fileManager.mainContent.data.id) {
            content = appdata.fileManager.mainContent.data;
        } else if (appdata.fileManager.mainContent.data.children[itemId] !== undefined) {
            content = appdata.fileManager.mainContent.data.children[itemId];
        }
        if (content) await importContent(content);
    }],

    // ── Item: share ───────────────────────────────────────────────────────

    ['.item_share', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (!itemId) return;
        let content;
        if (itemId === appdata.fileManager.mainContent.data.id) {
            content = appdata.fileManager.mainContent.data;
        } else if (appdata.fileManager.mainContent.data.children[itemId] !== undefined) {
            content = appdata.fileManager.mainContent.data.children[itemId];
        }
        if (content) shareContent(content);
    }],

    // ── Item: open (folder navigate / file download) ──────────────────────
    // Note: <a class="item_open"> links are already skipped by the general <a>
    // SPA handler in main.js. This entry catches both the button and the link,
    // calls preventDefault, and delegates to openContent().

    ['.item_open', async (et, ev) => {
        if (!ev.ctrlKey && !ev.metaKey && ev.button !== 1) {
            ev.preventDefault();
            const itemId = _fmGetItemId(ev);
            if (itemId) {
                sessionStorage.setItem(itemId + "_parentFolder", appdata.fileManager.mainContent.data.id);
                openContent(itemId);
            }
        }
    }],

    // ── Item: play media ──────────────────────────────────────────────────

    ['.item_play', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) playContent(itemId, true, true);
    }],

    // ── Item: thumbnail click (same as play) ──────────────────────────────

    ['.item_thumbnail', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) playContent(itemId, true, true);
    }],

    // ── Item: close media player ──────────────────────────────────────────

    ['.item_close', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) closeContent(itemId);
    }],

    // ── Item: rename ──────────────────────────────────────────────────────

    ['.item_rename', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) renameContent(itemId);
    }],

    // ── Item: copy ────────────────────────────────────────────────────────

    ['.item_copy', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) copyContent({ [itemId]: true });
    }],

    // ── Item: move ────────────────────────────────────────────────────────

    ['.item_move', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) moveContent({ [itemId]: true });
    }],

    // ── Item: restore from recycle bin ────────────────────────────────────

    ['.item_restore', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) restoreContent(itemId);
    }],

    // ── Dropdown: disable recycle bin (folder dropdown on recycle root) ───

    ['.item_removeRecycleBin', async (et, ev) => {
        removeRecycleBin();
    }],

    // ── Item: delete ──────────────────────────────────────────────────────

    ['.item_delete', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) deleteContents(itemId);
    }],

    // ── Item: properties ──────────────────────────────────────────────────

    ['.item_properties', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        if (itemId) showProperties(itemId);
    }],

    // ── Item: settings (configure a specific attribute) ───────────────────

    ['.item_settings', async (et, ev) => {
        const itemId = _fmGetItemId(ev);
        const setting = ev.target.closest('[data-setting]')?.getAttribute('data-setting');
        if (itemId && setting) showSettings(itemId, setting);
    }],

    // ── Pagination: previous page ─────────────────────────────────────────

    ['.filemanager_mainbuttons_pagination_previous', async (et, ev) => {
        await loadPage('filemanager');
        await setContentToMainContent(
            appdata.fileManager.mainContent.data.id,
            appdata.fileManager.contentFilter,
            appdata.fileManager.mainContent.metadata.page - 1,
            appdata.fileManager.mainContent.metadata.pageSize,
            appdata.fileManager.sortField,
            appdata.fileManager.sortDirection
        );
        initFilemanager();
    }],

    // ── Pagination: next page ─────────────────────────────────────────────

    ['.filemanager_mainbuttons_pagination_next', async (et, ev) => {
        await loadPage('filemanager');
        await setContentToMainContent(
            appdata.fileManager.mainContent.data.id,
            appdata.fileManager.contentFilter,
            appdata.fileManager.mainContent.metadata.page + 1,
            appdata.fileManager.mainContent.metadata.pageSize,
            appdata.fileManager.sortField,
            appdata.fileManager.sortDirection
        );
        initFilemanager();
    }],

    // ── Abuse report ──────────────────────────────────────────────────────

    ['#filemanager_abuse_button', async (et, ev) => {
        showAbuseReportPopup();
    }],

    // ── Abuse remove (cleaner action) ─────────────────────────────────────

    ['#filemanager_abuse_remove_button', async (et, ev) => {
        deleteContents(appdata.fileManager.mainContent.data.id);
    }],
];

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

/**
 * Walk the action registry and invoke the first handler whose selector
 * matches the clicked element (or one of its ancestors).
 *
 * @param {EventTarget} eventTarget - event.target from the document click listener
 * @param {MouseEvent}  event       - the original click event
 * @returns {Promise<boolean>} true if a file manager action was matched and executed
 */
async function dispatchFilemanagerAction(eventTarget, event) {
    for (const [selector, handler] of _filemanagerClickRegistry) {
        if (eventTarget.closest(selector)) {
            await handler(eventTarget, event);
            return true;
        }
    }
    return false;
}
