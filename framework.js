// --- SPA framework (router + partial loader) ---
// Notes:
// - Preserve querystring/hash in navigation
// - Abort/ignore stale HTML partial fetches to prevent race conditions
// - Ensure dynamically injected scripts are only loaded once

let activeNavigationId = 0;
let activeNavigationController = null; // aborts async work when navigation changes
let activePageFetchController = null;
const scriptLoadPromises = Object.create(null);

function getCurrentSpaUrl() {
    return window.location.pathname + window.location.search + window.location.hash;
}

function toSpaUrl(input) {
    if (!input) return '/';
    try {
        const u = new URL(input, window.location.origin);
        return u.pathname + u.search + u.hash;
    } catch {
        // Assume it's already a path ("/x?y#z")
        return input;
    }
}

function ensureScriptLoaded(src) {
    if (!src) return Promise.resolve();
    if (scriptLoadPromises[src]) return scriptLoadPromises[src];

    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === 'true') {
        scriptLoadPromises[src] = Promise.resolve();
        return scriptLoadPromises[src];
    }

    scriptLoadPromises[src] = new Promise((resolve, reject) => {
        if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.addEventListener('load', () => {
            script.dataset.loaded = 'true';
            resolve();
        }, { once: true });
        script.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
        document.head.appendChild(script);
    });

    return scriptLoadPromises[src];
}

window.addEventListener('popstate', () => {
    loadUrl(getCurrentSpaUrl());
});

const loadUrl = async (url, eventTarget) => {
    const targetUrl = toSpaUrl(url);
    const navigationId = ++activeNavigationId;

    // Abort any previous navigation-scoped async operations
    try {
        activeNavigationController?.abort();
    } catch (_) {}
    activeNavigationController = new AbortController();

    // Expose navigation context for other modules (optional use)
    window.__spaNavigation = {
        id: navigationId,
        signal: activeNavigationController.signal
    };

    // Reset appdata.fileManager.mainContent
    appdata.fileManager.mainContent = {};

    // Check if the current URL is different from the requested URL (include query/hash)
    if (getCurrentSpaUrl() !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
    }

    // Update canonical and og:url meta tags with special handling for /home
    const parsedUrl = new URL(targetUrl, window.location.origin);
    const canonicalPath = parsedUrl.pathname === '/home' ? '/' : parsedUrl.pathname;
    updateMetaTags({
        canonical: `https://gofile.io${canonicalPath}`,
        ogUrl: `${window.location.origin}${canonicalPath}`
    });

    const parts = getUrlParts();

    // Payment success return URL handler (used by external checkout redirects too)
    try {
        window.handleBillingSuccessFromUrl?.();
    } catch (e) {
        console.error('handleBillingSuccessFromUrl failed', e);
    }

    if (parts.length > 0 && parts[0] === 'home') {
        loadUrl('/');
        return;
    }

    if (parts.length === 0) {
        // Render home without forcing the URL to become /home
        updateMetaTags({
            title: 'Gofile - Cloud Storage Made Simple',
            description: "Secure, fast and free cloud storage solution. Upload and share files instantly with Gofile's simple cloud storage platform.",
            keywords: 'cloud storage, file sharing, file upload, secure storage, free storage',
            ogTitle: 'Gofile - Cloud Storage Made Simple',
            ogDescription: 'Secure, fast and free cloud storage solution. Upload and share files instantly.'
        });
        await loadPage('home', navigationId);
    } else if (['login', 'myprofile', 'myfiles', 'recyclebin', 'd', 'contact', 'moderation', 'admin', 'test', 'speedtest'].includes(parts[0])) {
        await executeSpecificCode(parts, eventTarget, navigationId);
    } else if (parts[0] === 'desktopapp') {
        updateMetaTags({
            title: 'Gofile Desktop App - Downloads',
            description: 'Download the Gofile Desktop App (alpha). Available for Premium accounts only. Upload, download, and sync folders with Gofile from your computer.',
            keywords: 'gofile desktop app, gofile app, sync, upload, download, premium',
            ogTitle: 'Gofile Desktop App - Downloads',
            ogDescription: 'Download the Gofile Desktop App (alpha) for Windows, macOS, and Linux. Premium accounts only.'
        });
        await loadPage('desktopapp', navigationId);
    } else {
        await loadPage(parts[0], navigationId);
    }
};

const loadPage = async (part, navigationId) => {
    // This function does not propagate error in catch, because it manages the error behavior internally.
    const mainElement = document.querySelector('#index_main');
    mainElement.innerHTML = `
        <div class="w-full h-full flex items-center justify-center">
            <div class="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500"></div>
        </div>
    `;

    // Abort any previous in-flight partial fetch to avoid race conditions
    try {
        activePageFetchController?.abort();
    } catch (_) {}
    activePageFetchController = new AbortController();

    // If navigation changes, abort any in-flight partial fetch too.
    if (activeNavigationController?.signal) {
        if (activeNavigationController.signal.aborted) {
            try { activePageFetchController.abort(); } catch (_) {}
        } else {
            activeNavigationController.signal.addEventListener('abort', () => {
                try { activePageFetchController.abort(); } catch (_) {}
            }, { once: true });
        }
    }

    try {
        const response = await fetch(`/contents/${part}.html`, { signal: activePageFetchController.signal });
        if (!response.ok) throw new Error(`Error ${response.status}: ${response.statusText}`);
        const data = await response.text();

        // If the user navigated again while this was loading, ignore this response
        if (navigationId && navigationId !== activeNavigationId) return;

        mainElement.innerHTML = data;
    } catch (error) {
        // Navigation triggered an abort; do nothing because the next navigation will render.
        if (error?.name === 'AbortError') return;

        mainElement.innerHTML = `
            <div class="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gray-800 text-white">
                <i class="fas fa-exclamation-triangle text-red-500 text-6xl"></i>
                <p class="mt-4 text-xl font-semibold">Oops! Something went wrong.</p>
                <p class="text-gray-400 mt-2">${error.message}</p>
            </div>
        `;
    }
    initPopover();
};

const executeSpecificCode = async (parts, eventTarget, navigationId) => {
    const mainElement = document.querySelector('#index_content main');

    // If we got called but navigation already moved on, stop early.
    if (navigationId && navigationId !== activeNavigationId) return;

    try {
        switch (parts[0]) {
            case 'login':
                if (parts[1]) {
                    createAlert('loading', 'Fetching account details...');
                    try {
                        const result = await getAccountByTokenAndSync(parts[1]);
                        closePopup();
                        createAlert('success', `Logged in successfully as <span class="font-bold">${result}</span>.`);
                        setAccountActive(result);
                        loadUrl("/myprofile");
                    } catch (error) {
                        throw new Error("executeSpecificCode " + error.message);
                    }
                } else {
                    loadPage('home', navigationId);
                    openAddAccountWindow();
                }
                break;

            case 'myprofile':
                if (eventTarget) {
                    var account_accountItem = eventTarget.closest('.account_accountItem');
                    if (account_accountItem) {
                        var email = account_accountItem.getAttribute('data-email');
                        setAccountActive(email);
                    }
                }
                await loadPage('myprofile', navigationId);
                if (navigationId && navigationId !== activeNavigationId) return;
                await initProfilePage();
                break;

            case 'myfiles':
                if (eventTarget && eventTarget.closest('.account_accountItem')) {
                    var email = eventTarget.closest('.account_accountItem').getAttribute('data-email');
                    setAccountActive(email);
                }
                var account = await getAccountActive();
                // We force a replaceState here to avoid issue using the back history to /myfiles that will always redirect to /d/
                window.history.replaceState({}, '', '/d/' + account.rootFolder);
                loadUrl('/d/' + account.rootFolder);
                break;

            case 'recyclebin':
                if (eventTarget && eventTarget.closest('.account_accountItem')) {
                    var email = eventTarget.closest('.account_accountItem').getAttribute('data-email');
                    setAccountActive(email);
                }
                var account = await getAccountActive();
                if (account.tier !== 'premium') {
                    // Redirect to root folder first, then overlay the premium gate popup
                    window.history.replaceState({}, '', '/d/' + account.rootFolder);
                    loadUrl('/d/' + account.rootFolder);
                    createPopup({
                        icon: 'fas fa-trash text-yellow-500',
                        title: 'Premium Account Required',
                        content: `
                            <div class="flex flex-col items-center space-y-6 p-6">
                                <div class="text-center space-y-3">
                                    <p class="text-gray-300 text-lg">
                                        Recycle Bin is a Premium feature
                                    </p>
                                    <p class="text-gray-400 text-sm">
                                        Upgrade to Premium to keep deleted files in the Recycle Bin and restore them at any time!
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
                    break;
                }
                // Premium user — check if recycle bin is already set up
                if (!account.recycleFolder) {
                    // Premium but recycle bin not yet activated — show setup screen
                    const mainElement = document.querySelector('#index_main');
                    mainElement.innerHTML = `
                        <div class="min-h-[60vh] flex items-center justify-center p-6">
                            <div class="max-w-lg w-full text-center space-y-8">
                                <div class="flex justify-center">
                                    <div class="w-20 h-20 rounded-full bg-green-900 bg-opacity-30 flex items-center justify-center">
                                        <i class="fas fa-recycle text-green-400 text-3xl"></i>
                                    </div>
                                </div>

                                <div class="space-y-3">
                                    <h2 class="text-white text-2xl font-bold">Set Up Your Recycle Bin</h2>
                                    <p class="text-gray-300">
                                        When you delete files or folders, they'll be moved to the Recycle Bin instead of being permanently removed. You can restore them at any time, or empty the bin to permanently delete what's inside.
                                    </p>
                                </div>

                                <ul class="text-left space-y-2 max-w-sm mx-auto">
                                    <li class="flex items-start gap-2 text-gray-400 text-sm">
                                        <i class="fas fa-check text-green-400 mt-1"></i>
                                        <span>Deleted items are recoverable, not permanently gone</span>
                                    </li>
                                    <li class="flex items-start gap-2 text-gray-400 text-sm">
                                        <i class="fas fa-check text-green-400 mt-1"></i>
                                        <span>Restore single items or the entire bin with one click</span>
                                    </li>
                                    <li class="flex items-start gap-2 text-gray-400 text-sm">
                                        <i class="fas fa-check text-green-400 mt-1"></i>
                                        <span>Items stay in the bin for at least 24 hours before they can be permanently deleted</span>
                                    </li>
                                </ul>

                                <div class="bg-yellow-900 bg-opacity-25 border border-yellow-700 rounded-lg p-4 text-left">
                                    <div class="flex items-start gap-2">
                                        <i class="fas fa-flask text-yellow-400 mt-0.5"></i>
                                        <div>
                                            <p class="text-yellow-300 font-semibold text-sm">Beta Feature</p>
                                            <p class="text-yellow-200 text-xs mt-1">The Recycle Bin is currently in Beta. If anything does not work correctly, please contact support.</p>
                                        </div>
                                    </div>
                                </div>

                                <button id="setupRecycleBinBtn"
                                    class="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors inline-flex items-center gap-2">
                                    <i class="fas fa-plus"></i>
                                    Set Up Recycle Bin
                                </button>

                                <p class="text-gray-500 text-xs">You can disable the Recycle Bin at any time from within it.</p>
                            </div>
                        </div>
                    `;

                    document.getElementById('setupRecycleBinBtn').addEventListener('click', async function() {
                        const btn = this;
                        btn.disabled = true;
                        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Setting up...';
                        try {
                            await setupRecycleFetch();
                            // Refresh the cached account data to pick up the new recycleFolder
                            await refreshAppdataAccountsAndSync(null, true);
                            const updatedAccount = await getAccountActive();
                            window.history.replaceState({}, '', '/d/' + updatedAccount.recycleFolder);
                            loadUrl('/d/' + updatedAccount.recycleFolder);
                        } catch (err) {
                            btn.disabled = false;
                            btn.innerHTML = '<i class="fas fa-plus"></i> Set Up Recycle Bin';
                            createPopup({
                                icon: 'fas fa-exclamation-triangle text-red-500',
                                title: 'Setup Failed',
                                content: `
                                    <div class="text-center p-4">
                                        <p class="text-gray-300">Could not set up the Recycle Bin. Please try again later.</p>
                                        <p class="text-gray-500 text-xs mt-2">${err.message}</p>
                                    </div>
                                `
                            });
                        }
                    });
                    break;
                }
                // Premium user with recycle bin already set up — navigate to it
                // We force a replaceState here to avoid issue using the back history to /recyclebin that will always redirect to /d/
                window.history.replaceState({}, '', '/d/' + account.recycleFolder);
                loadUrl('/d/' + account.recycleFolder);
                break;

            case 'd':
                try {
                    const urlParams = new URLSearchParams(window.location.search);
                    var pageValue = parseInt(urlParams.get('page'));
                    var filterValue = urlParams.get('filter');

                    if (isNaN(pageValue)) {
                        pageValue = 1;
                    }

                    closePopup();
                    appdata.fileManager.contentFilter = filterValue || ""; // Use filter value if exists, empty string if not
                    await loadPage('filemanager', navigationId);
                    if (navigationId && navigationId !== activeNavigationId) return;
                    await setContentToMainContent(parts[1], appdata.fileManager.contentFilter, pageValue, 1000, appdata.fileManager.sortField, appdata.fileManager.sortDirection);
                    if (navigationId && navigationId !== activeNavigationId) return;
                    initFilemanager();
                    updateFileManagerMetaTags();
                } catch (error) {
                    loadUrl("/");
                    throw new Error("executeSpecificCode " + error.message);
                }
                break;

            case 'contact':
                await loadPage('contact', navigationId);
                if (navigationId && navigationId !== activeNavigationId) return;
                await initContactPage();
                break;

            case 'moderation':
                try {
                    await loadPage('moderation', navigationId);
                    await ensureScriptLoaded('/dist/js/moderation.js');
                    if (navigationId && navigationId !== activeNavigationId) return;
                    var reportData = await fetchReportData();
                    if (navigationId && navigationId !== activeNavigationId) return;
                    generateReportHTML(reportData);
                } catch (error) {
                    throw new Error("executeSpecificCode " + error.message);
                }
                break;

            case 'admin':
                try {
                    await loadPage('admin', navigationId);
                    await ensureScriptLoaded('/dist/js/admin.js');
                } catch (error) {
                    throw new Error("executeSpecificCode " + error.message);
                }
                break;

            case 'speedtest':
                try {
                    await loadPage('speedtest', navigationId);
                    await ensureScriptLoaded('/dist/js/speedtest.js');
                } catch (error) {
                    throw new Error("executeSpecificCode " + error.message);
                }
                break;

            case 'test':
                try {
                    await loadPage('test', navigationId);
                } catch (error) {
                    throw new Error("executeSpecificCode " + error.message);
                }
                break;

            default:
                mainElement.innerHTML = `<p>Unknown path: ${parts[0]}/${parts.slice(1).join('/')}</p>`;
        }
    } catch (error) {
        createAlert('error', error.message);
    }
};

const updateMetaTags = (options = {}) => {
    const {
        title,
        description,
        keywords,
        canonical,
        ogTitle,
        ogDescription,
        ogUrl,
        ogImage
    } = options;

    // Update regular meta tags
    if (title) {
        document.title = title;
    }

    const updateTag = (selector, content) => {
        if (content) {
            const element = document.querySelector(selector);
            if (element) {
                element.setAttribute('content', content);
            }
        }
    };

    updateTag('meta[name="description"]', description);
    updateTag('meta[name="keywords"]', keywords);

    // Update Open Graph tags
    updateTag('meta[property="og:title"]', ogTitle || title);
    updateTag('meta[property="og:description"]', ogDescription || description);
    updateTag('meta[property="og:url"]', ogUrl);
    updateTag('meta[property="og:image"]', ogImage);

    // Update canonical URL
    if (canonical) {
        let canonicalLink = document.querySelector('link[rel="canonical"]');
        if (canonicalLink) {
            canonicalLink.setAttribute('href', canonical);
        }
    }
};

const updateFileManagerMetaTags = () => {
    const content = appdata.fileManager.mainContent;
    let ogTitle, ogDescription;

    // Handle error case - folder not found
    if (content.status === 'error-notFound') {
        ogTitle = 'Folder not found';
        ogDescription = 'The requested folder does not exist or has been deleted.';
        return updateMetaTags({ ogTitle, ogDescription });
    }

    // Handle other cases where content.data exists
    if (content.status === 'ok') {
        const folderData = content.data;

        // Handle case where user cannot access the folder
        if (!folderData.canAccess) {
            ogTitle = 'Protected Content';
            ogDescription = 'This content requires special permissions to access.';
            return updateMetaTags({ ogTitle, ogDescription });
        }

        // Handle empty folder
        if (folderData.childrenCount === 0) {
            ogTitle = `Folder ${folderData.name}`;
            ogDescription = 'This folder is empty.';
            return updateMetaTags({ ogTitle, ogDescription });
        }

        // Handle multiple files
        if (folderData.childrenCount > 1) {
            ogTitle = `Folder ${folderData.name}`;
            ogDescription = `${folderData.childrenCount} files`;
            return updateMetaTags({ ogTitle, ogDescription });
        }

        // Handle single file
        if (folderData.childrenCount === 1) {
            const file = Object.values(folderData.children)[0];
            ogTitle = `${file.name}`;
            ogDescription = `${humanFileSize(file.size, true)}`;
            return updateMetaTags({ ogTitle, ogDescription });
        }
    }
};
