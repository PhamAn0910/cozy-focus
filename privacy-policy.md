# Window Seat Privacy Policy

**Last Updated:** December 2026

## Overview

Window Seat is a Chrome extension designed to help users stay focused by blocking distracting websites, providing a cozy study dashboard, and offering 40Hz focus audio.

## Data Collection

**Window Seat stores all data locally on your device. No browsing history, personal information, or usage data is sent to external servers.**

### What We Store Locally

- Your list of blocked websites
- Focus session state (active/inactive, start time, duration)
- Your total focus time, and the end time and length of your last completed session (used to draw your postcard)
- User preferences (audio volume, new tab replacement preference)

All of this data is stored using Chrome's local storage API (`chrome.storage.local`) and never leaves your device.

When a website is blocked, its address is passed to the blocked page inside your browser, so that you can continue to it when your session ends. Like any page you visit, it appears in your browser history. Window Seat does not store it anywhere else.

Postcards are drawn on your device. They are only saved or copied when you choose to.

## Permissions Explained

### `storage`
Used to save your blocked website list, focus session state, and user preferences locally on your device.

### `declarativeNetRequestWithHostAccess`
Used to block access to websites on your blocklist. This is done entirely locally and no browsing data is transmitted anywhere.

### `alarms`
Used to end focus sessions on time and to update the minutes shown on the toolbar icon. No data is sent externally.

### `tabs`
Used during a focus session to check whether an open tab shows a website on your blocklist, and to optionally open the dashboard in new tabs. The second use only activates when you enable the "Open in every new tab" setting.

### `<all_urls>` (Host Permission)
Required to intercept and redirect requests to blocked websites. This permission enables the core blocking functionality but is only used for sites you explicitly add to your blocklist.

## Third-Party Services

Window Seat does not use any third-party analytics, tracking, or data collection services. Fonts, images and video are included in the extension, so opening it makes no web requests.

## Changes to This Policy

We may update this privacy policy from time to time. Any changes will be reflected in the "Last Updated" date above.

## Contact

If you have any questions about this privacy policy, please open an issue on our GitHub repository.
