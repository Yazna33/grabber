function isNSFWReferer() {
    const nsfwDomains = [
        'simpcity.cr',
        'socialmediagirls.com',
        'sexbebin.com',
        'azginkizlar.com',
        'dobaklife24.com'
    ];
    try {
        const ref = document.referrer;
        if (!ref) return false;
        return nsfwDomains.some(domain => ref.includes(domain));
    } catch (e) {
        return false;
    }
}

async function launchAds() {
    var currentTimestamp = Math.floor(new Date().getTime() / 1000)
    const accountActive = await getAccountActive();
    console.log(accountActive.ipinfo.country)
    
    // Extract forceAd parameter for testing (bypasses ALL conditions)
    const forceAd = new URLSearchParams(window.location.search).get('forceAd')?.toLowerCase();

    // Premium message constant (reduces code duplication)
    const premiumMessage = '<small class="mb-2">To disable ads, <a href="/premium" class="text-blue-500 hover:text-blue-700 underline">upgrade</a> your account to Premium</small>';

    // Always respect premium tier - never show ads to premium users (bypassed by forceAd)
    if(!forceAd && accountActive.tier == "premium") {
        return
    }

    // Content owner has ads disabled (e.g. owner is premium) - skip ads (bypassed by forceAd)
    if(!forceAd && appdata.fileManager.mainContent.data.noAds === true) {
        return
    }

    // Normal checks (not applied when forceAd is used)
    if(!forceAd && (appdata.fileManager.mainContent.data.totalDownloadCount < 20 || appdata.fileManager.mainContent.data.isOwner)) {
        return
    }

    document.getElementById('index_ads').classList.remove('hidden');

    // Force specific ad provider for testing (bypasses all conditions except premium)
    if(forceAd) {
        if(forceAd === 'adltbeta') {
            //Adltbeta
            if(document.getElementById("index_ads").innerHTML == "") {
                document.getElementById("index_ads").innerHTML = premiumMessage + '<div data-bpid="0QK9Z2P04K3XW"></div>';
                appdata.ads.mustLoadAdltbeta = true;
            }
        }
        else if(forceAd === 'aads') {
            //Aads ATF
            if(document.getElementById("index_ads").innerHTML == "") {
                document.getElementById("index_ads").innerHTML = premiumMessage + '<iframe data-aa="2059298" src="//ad.a-ads.com/2059298?size=300x250" style="width:300px; height:250px; border:0px; padding:0; overflow:hidden; background-color: transparent;"></iframe>';
            }
        }
        else if(forceAd === 'adcash') {
            //AdcashPop
            if(document.getElementById("index_ads").innerHTML == "") {
                document.getElementById("index_ads").innerHTML = premiumMessage;
                appdata.ads.mustLoadAdcashPop = true;
            }
        }
        else if(forceAd === 'galaksion') {
            //Galaksion
            if(document.getElementById("index_ads").innerHTML == "") {
                document.getElementById("index_ads").innerHTML = premiumMessage;
                var adScript = document.createElement('script');
                adScript.setAttribute('data-cfasync','false');
                adScript.setAttribute('src','//sv.mobablestorm.com/tyDvXf8HwC3C/125755');
                document.getElementById("index_ads").appendChild(adScript);
            }
        }
        else if(forceAd === 'clickadu') {
            //ClickaduATF
            if(document.getElementById("index_ads").innerHTML == "") {
                document.getElementById("index_ads").innerHTML = premiumMessage;
                appdata.ads.mustLoadClickadu = true;
            }
        }
    }
    // Normal ad selection flow (existing logic with timestamp, random, and country checks)
    if (appdata.random > 0.90 && isNSFWReferer() && (localStorage.getItem('adltbetaTimestamp') == undefined || currentTimestamp - localStorage.getItem('adltbetaTimestamp') > 43200)) {
        //Adltbeta - 10% traffic share, adult ad provider, enabled only for NSFW referer traffic
        if(document.getElementById("index_ads").innerHTML == "") {
            document.getElementById("index_ads").innerHTML = premiumMessage + '<div data-bpid="0QK9Z2P04K3XW"></div>';
            appdata.ads.mustLoadAdltbeta = true;
            localStorage.setItem('adltbetaTimestamp', currentTimestamp);
        }
    }
    else if (appdata.random > 0 && accountActive.ipinfo.country != "JP" && (localStorage.getItem('aadsTimestamp') == undefined || currentTimestamp - localStorage.getItem('aadsTimestamp') > 43200)) {
        //Aads ATF
        if(document.getElementById("index_ads").innerHTML == "") {
            document.getElementById("index_ads").innerHTML = premiumMessage + '<iframe data-aa="2059298" src="//ad.a-ads.com/2059298?size=300x250" style="width:300px; height:250px; border:0px; padding:0; overflow:hidden; background-color: transparent;"></iframe>';
            localStorage.setItem('aadsTimestamp', currentTimestamp);
        }
    }
    else if(appdata.random > 0 && (localStorage.getItem('adcashTimestamp') == undefined || currentTimestamp - localStorage.getItem('adcashTimestamp') > 43200)) {
        //AdcashPop
        if(document.getElementById("index_ads").innerHTML == "") {
            document.getElementById("index_ads").innerHTML = premiumMessage;
            appdata.ads.mustLoadAdcashPop = true;
            localStorage.setItem('adcashTimestamp', currentTimestamp);
        }
    }
    else if(appdata.random > 0.45) {
        //Galaksion - 45% traffic share
        if(document.getElementById("index_ads").innerHTML == "") {
            document.getElementById("index_ads").innerHTML = premiumMessage;
            var adScript = document.createElement('script');
            adScript.setAttribute('data-cfasync','false');
            adScript.setAttribute('src','//sv.mobablestorm.com/tyDvXf8HwC3C/125755');
            document.getElementById("index_ads").appendChild(adScript);
        }
    } else {
        //ClickaduATF - 45% traffic share
        if(document.getElementById("index_ads").innerHTML == "") {
            document.getElementById("index_ads").innerHTML = premiumMessage;
            appdata.ads.mustLoadClickadu = true;
        }
    }

    // Load ad scripts when needed
    if(appdata.ads.mustLoadAdltbeta == true && appdata.ads.adltbetaScriptLoaded == false) {
        var adltbetaScript = document.createElement('script');
        adltbetaScript.setAttribute('src', 'https://rapidfire.cc/s.js');
        adltbetaScript.setAttribute('data-sid', '0QJZ3W95H3AFW');
        document.head.appendChild(adltbetaScript);
        appdata.ads.adltbetaScriptLoaded = true;
    }
    if(appdata.ads.mustLoadAdcashPop == true && appdata.ads.adcashPopScriptLoaded == false) {
        var acLibScript = document.createElement('script');
        acLibScript.setAttribute('id', 'aclib');
        acLibScript.setAttribute('type', 'text/javascript');
        acLibScript.setAttribute('src', '//acscdn.com/script/aclib.js');
        acLibScript.onload = function() {
            var popScript = document.createElement('script');
            popScript.setAttribute('type', 'text/javascript');
            popScript.textContent = `
                aclib.runPop({
                    zoneId: '10002398',
                });
            `;
            document.head.appendChild(popScript);
        };
        document.head.appendChild(acLibScript);
        appdata.ads.adcashPopScriptLoaded = true
    }
    if(appdata.ads.mustLoadClickadu == true && appdata.ads.clickaduScriptLoaded == false) {
        var adScript = document.createElement('script');
        adScript.setAttribute('data-cfasync','false');
        adScript.setAttribute('class','__clb-2035294'); 
        adScript.setAttribute('src','//brittlesturdyunlovable.com/lv/esnk/2035294/code.js');
        document.getElementById("index_ads").appendChild(adScript);
        appdata.ads.clickaduScriptLoaded = true
    }
}
