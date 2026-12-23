# Window Seat - Website Blocker & Focus Dashboard Chrome Extension

Your digital window seat for deep work. A cozy Chrome Extension that helps you stay focused by blocking distracting websites and offering 40Hz gamma focus audio.

![Window Seat dashboard during a session](marketing/store/screenshot-2.png)

## Features

- 🪟 **Cozy Study Dashboard** - An airplane window whose sky follows your clock: dawn, day, dusk and night (click the window to change the view)
- ⏱️ **Focus Timer** - Tracks your focus session in real-time with countdown
- 🚫 **Website Blocker** - Block distracting sites and their subdomains during focus sessions, including tabs that are already open
- 🔐 **Shame Phrase Unlock** - Type a phrase to quit early (prevents impulsive exits)
- 🎵 **40Hz Focus Audio** - A low tone and soft cabin hum, pulsing 40 times a second
- 💌 **Postcards** - Finish a session and get a postcard from your seat to save or copy
- 🔄 **Optional New Tab Replacement** - Replace your new tab with the dashboard

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Chrome Extension Manifest V3

## Installation (Development)

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Load the extension in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

## Project Structure

```
├── public/
│   ├── manifest.json      # Chrome extension manifest
│   ├── background.js      # Service worker: sessions, blocking, toolbar badge
│   └── icons/             # Extension icons (16, 48 and 128 px)
├── index.html             # Dashboard
├── blocked.html           # Page shown when accessing blocked sites
├── src/
│   ├── blocked.tsx        # Blocked page
│   ├── components/        # React components
│   ├── hooks/             # Custom hooks
│   ├── lib/               # Session state, sky, postcard and audio
│   ├── pages/             # Page components
│   └── assets/            # Images and static files
├── privacy-policy.md      # Required for Chrome Web Store
└── README.md
```

## Building for Chrome Web Store

1. Build the production version:
   ```bash
   npm run build
   ```

2. Create a ZIP file of the `dist` folder:
   ```bash
   cd dist && zip -r ../window-seat-1.1.0.zip . -x '.DS_Store'
   ```

3. Upload `window-seat-1.1.0.zip` to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)

## Permissions Explained

- `storage` - Save blocklist, session state, and preferences locally
- `declarativeNetRequestWithHostAccess` - Block websites using Chrome's efficient blocking API
- `alarms` - End sessions on time and update the minutes on the toolbar icon
- `tabs` - Block tabs that are already open, and the optional new tab replacement
- `<all_urls>` - Required to intercept and redirect blocked sites

## Privacy

Window Seat stores all data locally on your device. No browsing history or personal information is sent to external servers. See [privacy-policy.md](./privacy-policy.md) for details.

## License

MIT
