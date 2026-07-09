(function (global) {
  "use strict";

  function normalizeSites(value) {
    var lines = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
    return lines
      .map(function (line) {
        return String(line).trim();
      })
      .filter(function (line, index, all) {
        return line && line.charAt(0) !== "#" && all.indexOf(line) === index;
      });
  }

  function wildcardRegex(pattern) {
    var escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp("^" + escaped + "$", "i");
  }

  function getUrl(url) {
    try {
      return new URL(url);
    } catch (error) {
      return null;
    }
  }

  function cleanHostPattern(pattern) {
    return pattern
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
      .replace(/\/.*$/, "")
      .trim()
      .toLowerCase();
  }

  function hostMatches(pattern, host) {
    var cleaned = cleanHostPattern(pattern);
    if (!cleaned) {
      return false;
    }
    if (cleaned.indexOf("*") !== -1) {
      return wildcardRegex(cleaned).test(host);
    }
    return host === cleaned || host.endsWith("." + cleaned);
  }

  function entryMatchesUrl(entry, url) {
    var parsed = getUrl(url);
    if (!parsed) {
      return false;
    }

    var raw = String(entry || "").trim();
    if (!raw || raw.charAt(0) === "#") {
      return false;
    }

    var lowerUrl = parsed.href.toLowerCase();
    var lowerEntry = raw.toLowerCase();
    var host = parsed.hostname.toLowerCase();

    if (lowerEntry.indexOf("://") !== -1) {
      if (lowerEntry.indexOf("*") !== -1) {
        return wildcardRegex(lowerEntry).test(lowerUrl);
      }
      return lowerUrl === lowerEntry || lowerUrl.indexOf(lowerEntry.replace(/\/?$/, "/")) === 0;
    }

    if (lowerEntry.indexOf("/") !== -1) {
      var slashIndex = lowerEntry.indexOf("/");
      var hostPart = lowerEntry.slice(0, slashIndex);
      var pathPart = lowerEntry.slice(slashIndex);
      var pathAndSearch = parsed.pathname + parsed.search;
      return hostMatches(hostPart, host) && (
        pathPart.indexOf("*") !== -1
          ? wildcardRegex(pathPart).test(pathAndSearch)
          : pathAndSearch.indexOf(pathPart) === 0
      );
    }

    return hostMatches(lowerEntry, host);
  }

  function matchesUrl(sites, url) {
    return normalizeSites(sites).some(function (site) {
      return entryMatchesUrl(site, url);
    });
  }

  global.TabLoaderMatcher = {
    normalizeSites: normalizeSites,
    matchesUrl: matchesUrl,
    entryMatchesUrl: entryMatchesUrl
  };
})(this);
