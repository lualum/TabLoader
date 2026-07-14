# Tab Loader

Tab Loader is a lightweight Firefox extension that helps selected websites remain active in the background. It's especially useful for idle games, dashboards, and other web apps that depend on the Page Visibility API.

## Install

Get it from Firefox Add-ons:

https://addons.mozilla.org/en-US/firefox/addon/tab-loader/

## Features

- Keep an entire website active while it's in the background.
- Optionally keep only a single page active (Shift-click the toolbar button).
- Remembers your selections, so future visits are handled automatically.
- highlighted toolbar icon indicates the current tab is protected.

## Usage

Click the toolbar button to toggle protection for the current website. Any tabs opened on the same domain will automatically receive the same behavior.

Hold **Shift** while clicking the toolbar button to apply the setting only to the current page instead of the entire domain.

## How it works

Tab Loader injects a lightweight content script into configured pages that overrides the Page Visibility API, causing the page to observe:

- `document.hidden === false`
- `document.visibilityState === "visible"`

It also intercepts related visibility events so pages continue to behave as though they are in the foreground.

The extension remembers protected domains (or individual pages) and automatically reapplies the behavior whenever you revisit them.

**Note:** Tab Loader does **not** simulate user input, bypass timers, or modify game logic. It only changes the visibility state exposed to the page, making it useful for applications that pause or throttle themselves when they detect they are running in a background tab.

## Installing for Development

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**
3. Select `manifest.json` from this repository.
