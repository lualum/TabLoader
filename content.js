(function () {
  "use strict";

  var originalOwnDescriptors = {};
  var autoSites = [];
  var active = false;
  var installed = false;
  var topFrame = window.top === window;

  function getPageWindow() {
    return window.wrappedJSObject || window;
  }

  function getPageDocument() {
    var pageWindow = getPageWindow();
    return pageWindow.document || document.wrappedJSObject || document;
  }

  function pageFunction(fn) {
    if (typeof exportFunction === "function" && window.wrappedJSObject) {
      return exportFunction(fn, window.wrappedJSObject);
    }
    return fn;
  }

  function rememberDescriptor(target, property) {
    if (!Object.prototype.hasOwnProperty.call(originalOwnDescriptors, property)) {
      originalOwnDescriptors[property] = Object.getOwnPropertyDescriptor(target, property) || null;
    }
  }

  function defineGetter(target, property, getter) {
    try {
      rememberDescriptor(target, property);
      Object.defineProperty(target, property, {
        get: pageFunction(getter),
        configurable: true
      });
    } catch (error) {}
  }

  function restoreProperty(target, property) {
    if (!Object.prototype.hasOwnProperty.call(originalOwnDescriptors, property)) {
      return;
    }

    var descriptor = originalOwnDescriptors[property];
    try {
      if (descriptor) {
        Object.defineProperty(target, property, descriptor);
      } else {
        delete target[property];
      }
    } catch (error) {}
  }

  function stopVisibilityEvent(event) {
    if (active) {
      event.stopImmediatePropagation();
    }
  }

  function installListeners() {
    if (installed) {
      return;
    }
    installed = true;
    window.addEventListener("visibilitychange", stopVisibilityEvent, true);
    document.addEventListener("visibilitychange", stopVisibilityEvent, true);
  }

  function applyVisibilityState(nextActive) {
    var pageDocument = getPageDocument();

    if (nextActive) {
      defineGetter(pageDocument, "hidden", function () {
        return false;
      });
      defineGetter(pageDocument, "visibilityState", function () {
        return "visible";
      });
    } else {
      restoreProperty(pageDocument, "hidden");
      restoreProperty(pageDocument, "visibilityState");
    }
  }

  function shouldAutoRun() {
    return TabLoaderMatcher.matchesUrl(autoSites, location.href);
  }

  function computeActive() {
    return shouldAutoRun();
  }

  function setActive(nextActive) {
    if (active === nextActive) {
      return;
    }

    active = nextActive;
    installListeners();
    applyVisibilityState(active);
  }

  function updateState(nextAutoSites) {
    autoSites = TabLoaderMatcher.normalizeSites(nextAutoSites);
    setActive(computeActive());
  }

  function requestInitialState() {
    browser.runtime.sendMessage({
      type: "contentReady",
      topFrame: topFrame,
      url: location.href
    }).then(function (state) {
      updateState(state.autoSites);
    }).catch(function () {
      browser.storage.local.get({ autoSites: [] }).then(function (items) {
        updateState(items.autoSites);
      });
    });
  }

  browser.runtime.onMessage.addListener(function (message) {
    if (!message || message.type !== "setState") {
      return false;
    }

    updateState(message.autoSites);
    return Promise.resolve({
      active: active
    });
  });

  browser.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName === "local" && changes.autoSites) {
      autoSites = TabLoaderMatcher.normalizeSites(changes.autoSites.newValue);
      setActive(computeActive());
    }
  });

  requestInitialState();
})();
