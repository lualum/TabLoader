# Tab Loader

A small Firefox extension that keeps selected sites reporting `document.hidden === false` and `document.visibilityState === "visible"`.

## Install for testing

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click `Load Temporary Add-on...`.
3. Choose `manifest.json` from this folder.

Use the small URL-bar icon to toggle the current domain. When it is on, any tab opened on the same domain automatically stays loaded. Shift-click the URL-bar icon to keep only the current page.

Active tabs show the green URL-bar icon.
