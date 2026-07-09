(function () {
  "use strict";

  var DEFAULTS = { autoSites: [] };

  function isSupportedUrl(url) {
    return /^https?:|^file:/.test(url || "");
  }

  function getUrl(url) {
    try {
      return new URL(url);
    } catch (error) {
      return null;
    }
  }

  function entryForUrl(url, exactPage) {
    var parsed = getUrl(url);
    if (!parsed) {
      return "";
    }

    if (parsed.protocol === "file:") {
      return parsed.href.replace(/#.*$/, "");
    }

    if (exactPage) {
      return (parsed.origin + parsed.pathname + parsed.search).replace(/#.*$/, "");
    }

    return parsed.hostname.toLowerCase();
  }

  function labelForUrl(url) {
    var parsed = getUrl(url);
    if (!parsed) {
      return "this page";
    }
    return parsed.hostname || parsed.pathname || "this page";
  }

  function setPageAction(tabId, state, url) {
    if (!tabId) {
      return Promise.resolve();
    }

    if (!isSupportedUrl(url)) {
      return browser.pageAction.hide(tabId).catch(function () {});
    }

    var title = state.active
      ? "Tab Loader: on for " + labelForUrl(url) + " (click to turn off)"
      : "Tab Loader: off for " + labelForUrl(url) + " (click for domain, Shift-click for page)";

    return Promise.all([
      browser.pageAction.setTitle({ tabId: tabId, title: title }),
      browser.pageAction.setIcon({
        tabId: tabId,
        path: state.active ? "icons/tab-loader-on.svg" : "icons/tab-loader-off.svg"
      }),
      browser.pageAction.show(tabId)
    ]).catch(function () {});
  }

  function getAutoSites() {
    return browser.storage.local.get(DEFAULTS).then(function (items) {
      return TabLoaderMatcher.normalizeSites(items.autoSites);
    });
  }

  function buildState(tabId, url) {
    return getAutoSites().then(function (autoSites) {
      var active = isSupportedUrl(url) && TabLoaderMatcher.matchesUrl(autoSites, url);
      return {
        active: active,
        autoSites: autoSites
      };
    });
  }

  function getTab(tabId) {
    return browser.tabs.get(tabId).catch(function () {
      return null;
    });
  }

  function sendStateToTab(tabId, tabUrl) {
    return buildState(tabId, tabUrl).then(function (state) {
      return setPageAction(tabId, state, tabUrl).then(function () {
        return browser.tabs.sendMessage(tabId, {
          type: "setState",
          autoSites: state.autoSites
        }).catch(function () {
          return null;
        });
      }).then(function () {
        return state;
      });
    });
  }

  function refreshTab(tabId, knownUrl) {
    if (knownUrl) {
      return sendStateToTab(tabId, knownUrl);
    }

    return getTab(tabId).then(function (tab) {
      if (!tab || !tab.url) {
        return null;
      }
      return sendStateToTab(tabId, tab.url);
    });
  }

  function refreshAllTabs() {
    return browser.tabs.query({}).then(function (tabs) {
      return Promise.all(tabs.map(function (tab) {
        return refreshTab(tab.id, tab.url);
      }));
    });
  }

  function removeMatchingSites(sites, url) {
    return sites.filter(function (site) {
      return !TabLoaderMatcher.entryMatchesUrl(site, url);
    });
  }

  function toggleSite(tab, exactPage) {
    if (!tab || !isSupportedUrl(tab.url)) {
      return Promise.resolve(null);
    }

    return getAutoSites().then(function (sites) {
      var active = TabLoaderMatcher.matchesUrl(sites, tab.url);
      var nextSites = active ? removeMatchingSites(sites, tab.url) : sites.slice();
      var newEntry = entryForUrl(tab.url, exactPage);

      if (!active && newEntry && nextSites.indexOf(newEntry) === -1) {
        nextSites.push(newEntry);
      }

      return browser.storage.local.set({ autoSites: nextSites });
    });
  }

  browser.runtime.onMessage.addListener(function (message, sender) {
    if (!message || !message.type) {
      return false;
    }

    if (message.type === "contentReady") {
      var tabId = sender.tab && sender.tab.id;
      if (!tabId) {
        return false;
      }
      return buildState(tabId, message.url).then(function (state) {
        if (message.topFrame) {
          return setPageAction(tabId, state, message.url).then(function () {
            return {
              autoSites: state.autoSites
            };
          });
        }
        return {
          autoSites: state.autoSites
        };
      });
    }

    return false;
  });

  browser.pageAction.onClicked.addListener(function (tab, clickInfo) {
    var modifiers = clickInfo && clickInfo.modifiers ? clickInfo.modifiers : [];
    toggleSite(tab, modifiers.indexOf("Shift") !== -1);
  });

  browser.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    if (changeInfo.url || changeInfo.status === "loading" || changeInfo.status === "complete") {
      refreshTab(tabId, tab.url);
    }
  });

  browser.tabs.onActivated.addListener(function (activeInfo) {
    refreshTab(activeInfo.tabId);
  });

  browser.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName === "local" && changes.autoSites) {
      refreshAllTabs();
    }
  });

  refreshAllTabs();
})();
