/**
 * filemanager/render/items.js
 *
 * Item row rendering — Phase 3 capability-driven version.
 *
 * Builds and inserts the HTML for a single file manager list item.
 * All show/hide decisions for actions are driven by the capabilities object
 * computed from the active folder behavior (standard / recycle / etc.).
 *
 * Depends on globals: isItemPlayable, getIconForMimeType, humanFileSize,
 *                     computeItemCapabilities, appdata
 */

/**
 * Build and append the HTML row for a single file manager item.
 *
 * @param {object}      item         - child content object from the API
 * @param {object}      account      - active account from getAccountActive()
 * @param {object|null} capabilities - optional pre-computed item capabilities.
 *                                     If not provided, computed from the behavior layer.
 */
function buildFilemanagerItemHTML(item, account, capabilities) {
    // Resolve capabilities from the behavior layer if not provided.
    if (!capabilities) {
        const mainContentData = appdata?.fileManager?.mainContent?.data;
        if (mainContentData && typeof computeItemCapabilities === 'function') {
            capabilities = computeItemCapabilities(item, account, mainContentData);
        }
    }

    // Safe fallback matching standard-folder behavior so nothing breaks if
    // capabilities cannot be computed (e.g. called before behaviors load).
    const caps = capabilities || {
        canOpen:           true,
        canDownload:       true,
        canPlay:           true,
        canShare:          item.isOwner && item.type === 'folder',
        canImport:         !item.isOwner,
        canRename:         item.isOwner,
        canCopy:           item.isOwner,
        canMove:           item.isOwner,
        canDelete:         item.isOwner || (account && account.isCleaner),
        canRestore:        false,
        canShowProperties: true,
        deleteLabel:       'Delete',
        deleteIcon:        'fas fa-trash',
    };

    const playableMedia = caps.canPlay && isItemPlayable(item);
    const iconClass = item.type === 'file' ? getIconForMimeType(item.mimetype) : 'fas fa-folder text-yellow-400';

    // Client-side preference: disable thumbnails (stored in localStorage per account)
    const disableThumbsKey = account?.email ? `fileManagerDisableThumbnails|${account.email}` : null;
    const disableThumbnails = disableThumbsKey ? localStorage.getItem(disableThumbsKey) === 'true' : false;

    // Open link: only navigate if opening is allowed; otherwise use a no-op href.
    const openHref = caps.canOpen && item.type === 'folder' ? `/d/${item.id}` : 'javascript:void(0);';

    const html = `
        <div class="border-b border-gray-600" data-item-id="${item.id}">
            <div class="flex items-center justify-between p-1 space-x-2">
                <div class="flex items-center overflow-auto">
                    <div class="min-w-4">
                        <input type="checkbox" class="item_checkbox text-blue-500 mr-2">
                    </div>
                    <div class="min-w-8">
                    ${item.type === 'file' ?
                        `<div class="relative inline-flex">
                            <i class="${iconClass} text-blue-400 text-2xl mr-2"></i>
                            ${item.isFrozen ?
                                `<div class="absolute inline-flex items-center justify-center w-auto min-w-5 h-5 text-xs font-bold text-white bg-slate-400 border border-gray-900 rounded-full -bottom-1 -start-1">
                                    <i class="fas fa-snowflake"></i>
                                </div>`
                                : ''
                            }
                        </div>` :
                        `<div class="relative inline-flex">
                            <i class="fas fa-folder text-yellow-400 text-2xl mr-2"></i>
                            <div class="absolute inline-flex items-center justify-center w-auto min-w-5 h-5 text-xs font-bold text-white ${item.canAccess ? 'bg-gray-500' : 'bg-red-500'} border border-gray-900 rounded-full -bottom-1 -start-1">
                                ${item.canAccess ? item.childrenCount : '<i class="fas fa-lock"></i>'}
                            </div>
                        </div>`}
                    </div>
                    <div class="truncate">
                        <a href="${openHref}" class="item_open font-semibold text-sm text-white hover:underline">${item.name}</a>
                        <div class="flex flex-col text-xs text-gray-400 mt-1">
                            <div class="min-w-24"><span>${new Date(item.createTime * 1000).toLocaleString()}</span></div>
                            ${item.type === 'file' ? `<div class="min-w-24"><span>${humanFileSize(item.size, true)}</span></div>` : ''}
                            ${item.type === 'file' && item.isOwner ? `<div class="min-w-24"><span>${item.downloadCount} downloads</span></div>` : ''}
                        </div>
                        ${item.isOwner ? `
                        <div class="text-xs text-white flex flex-row mt-1">
                            ${item.public ? '<span class="bg-gray-500 text-white rounded px-1 py-0.5 mr-1"><i class="fas fa-globe mr-1"></i>public</span>' : ''}
                            ${item.password ? '<span class="bg-gray-500 text-white rounded px-1 py-0.5 mr-1"><i class="fas fa-lock mr-1"></i>protected</span>' : ''}
                            ${item.expire ? '<span class="bg-gray-500 text-white rounded px-1 py-0.5 mr-1"><i class="fas fa-hourglass-end mr-1"></i>expire</span>' : ''}
                            ${item.tags ? '<span class="bg-gray-500 text-white rounded px-1 py-0.5 mr-1"><i class="fas fa-tag mr-1"></i>tags</span>' : ''}
                            ${(item.directLinks && Object.keys(item.directLinks).length > 0) ? `<span class="bg-gray-500 text-white rounded px-1 py-0.5 mr-1"><i class="fas fa-link mr-1"></i>${Object.keys(item.directLinks).length} direct link${Object.keys(item.directLinks).length > 1 ? 's' : ''}</span>` : ''}
                        </div>
                        ` : ''}
                        ${(!disableThumbnails && item.thumbnail) ? `<div class="thumbnail mt-2">
                            <img class="item_thumbnail max-h-36" src="${item.thumbnail}" alt="Thumbnail" loading="lazy">
                        </div>` : ''}
                    </div>
                </div>
                <div>
                    <div class="flex flex-row space-x-2">
                        ${caps.canOpen && item.type === 'folder' ?
                            `<button class="item_open border border-gray-600 text-white text-sm px-2 py-1 rounded shadow hover:bg-gray-700 flex items-center">
                                <i class="fas fa-folder-open mr-1"></i>
                                <span class="hidden lg:inline">Open</span>
                            </button>` : ''}
                        ${playableMedia ?
                            `<button class="item_play border border-gray-600 text-white text-sm px-2 py-1 rounded shadow hover:bg-gray-700 flex items-center">
                                <i class="fas fa-play mr-1"></i>
                                <span class="hidden lg:inline">Play</span>
                            </button>
                            <button class="item_close hidden border border-gray-600 text-white text-sm px-2 py-1 rounded shadow hover:bg-gray-700 flex items-center">
                                <i class="fas fa-times mr-1"></i>
                                <span class="hidden lg:inline">Close</span>
                            </button>` : ''}
                        ${caps.canDownload ?
                            `<button class="item_download border border-gray-600 text-white text-sm px-2 py-1 rounded shadow hover:bg-gray-700 flex items-center">
                                <i class="fas fa-download mr-1"></i>
                                <span class="hidden lg:inline">Download</span>
                            </button>` : ''}
                        ${caps.canRestore ?
                            `<button class="item_restore border border-gray-600 text-white text-sm px-2 py-1 rounded shadow hover:bg-gray-700 flex items-center">
                                <i class="fas fa-undo mr-1"></i>
                                <span class="hidden lg:inline">Restore</span>
                            </button>` : ''}
                        <div class="relative">
                            <button class="dropdown-toggle border border-gray-600 text-sm px-2 py-1 rounded hover:bg-gray-700">
                                <i class="fas fa-ellipsis-v"></i>
                            </button>
                            <div class="dropdown absolute z-10 right-0 bg-gray-700 mt-1 rounded shadow border w-52 border-gray-600 hidden">
                                ${caps.canOpen && item.type === 'folder' ? `<a href="/d/${item.id}" class="item_open p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-folder-open"></i>Open</a>` : ''}
                                ${caps.canDownload ? `<a href="javascript:void(0)" class="item_download p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-download"></i>Download</a>` : ''}
                                ${caps.canImport ? `<a href="javascript:void(0)" class="item_import p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-file-import"></i>Import</a>` : ''}
                                ${caps.canShare ? `<a href="javascript:void(0)" class="item_share p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-share-alt"></i>Share</a>` : ''}
                                ${playableMedia ? `<a href="javascript:void(0)" class="item_play p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-play"></i>Play</a>
                                <a href="javascript:void(0)" class="item_close p-2 flex items-center gap-2 hover:bg-gray-600 hidden"><i class="fas fa-times"></i>Close</a>` : ''}
                                <hr class="border-gray-600">
                                ${caps.canRename ? `<a href="javascript:void(0)" class="item_rename p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-pencil-alt"></i>Rename</a>` : ''}
                                ${caps.canCopy ? `<a href="javascript:void(0)" class="item_copy p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-copy"></i>Copy</a>` : ''}
                                ${caps.canMove ? `<a href="javascript:void(0)" class="item_move p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-arrows-alt"></i>Move</a>` : ''}
                                ${caps.canRestore ? `<a href="javascript:void(0)" class="item_restore p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-undo"></i>Restore</a>` : ''}
                                ${caps.canDelete ? `<a href="javascript:void(0)" class="item_delete p-2 flex items-center gap-2 hover:bg-gray-600"><i class="${caps.deleteIcon}"></i>${caps.deleteLabel}</a>` : ''}
                                <hr class="border-gray-600">
                                ${caps.canShowProperties ? `<a href="javascript:void(0)" class="item_properties p-2 flex items-center gap-2 hover:bg-gray-600"><i class="fas fa-info-circle"></i>Properties</a>` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.getElementById('filemanager_itemslist').insertAdjacentHTML('beforeend', html);
}
