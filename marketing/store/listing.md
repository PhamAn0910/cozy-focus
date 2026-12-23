# Chrome Web Store listing for 1.1.0

Paste each part into the matching field of the Developer Dashboard.

## Title and summary

Both come from `manifest.json`. No change needed.

## Description

There is a better view than your feed.

Window Seat blocks the websites that pull you away, for as long as you choose, and gives you a quiet window to work beside.

HOW A SESSION GOES
1. Choose a length, from 5 minutes to 3 hours.
2. Tick the sites you want out of reach. Facebook, Reddit and YouTube are already listed. Add any others.
3. Press Lock In. Tabs that already show those sites are blocked too.
4. Stay until the end, and a postcard arrives. It carries the sky you worked under, the time you finished and how long you stayed. Save it, copy it or send it to someone.

THE WINDOW
The sky outside follows your own clock: dawn, day, dusk and night. Click the window if you would like a different view.

IF YOU DRIFT OFF
Open a blocked site and you will see the window instead, with the time left until the site opens again.

IF YOU NEED TO LEAVE
You can always stop early. You just have to type: "I am choosing distraction over my goals". Pasting does not work.

ALSO INCLUDED
- Minutes left, shown on the toolbar icon
- A low cabin hum that pulses 40 times a second, if you like sound while you work
- The option to open Window Seat in every new tab

PRIVATE BY DESIGN
Everything stays on your computer. There is no account, no analytics and no tracking. Postcards are drawn on your device.

GOOD TO KNOW
- Chrome keeps extensions out of incognito windows unless you allow them. To block sites there too, open the extension's details in Chrome and turn on "Allow in Incognito".
- The sound stops if you close the Window Seat tab.

Window Seat is free, and its source code is public:
https://github.com/PhamAn0910/cozy-focus

## Pictures, in this order

1. `screenshot-1.png`: the headline
2. `screenshot-2.png`: a session in progress
3. `screenshot-3.png`: a blocked site
4. `screenshot-4.png`: the four skies
5. `screenshot-5.png`: the postcard

Small promo tile: `promo-small-440x280.png`. Marquee: `promo-marquee-1400x560.png`.
Promo video: upload `../video/window-seat-16x9.mp4` to YouTube and paste its link.

## Website

https://phaman0910.github.io/cozy-focus/ (once it is live)

## Single purpose

Help people focus by blocking websites they choose during a timed session.

## Why each permission is needed

- `storage`: saves the blocklist, session, preferences and last postcard on the device.
- `declarativeNetRequestWithHostAccess`: redirects blocked websites to the extension's own page during a session.
- `alarms`: ends the session on time and updates the minutes on the toolbar icon.
- `tabs`: finds open tabs that show a blocked website when a session starts, and opens the dashboard in new tabs if the user turns that on.
- Host access to all websites: the user can add any website to the blocklist, so the extension cannot know the addresses in advance.
