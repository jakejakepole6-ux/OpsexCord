# OpsexCord 2.0.0

A Discord desktop client with privacy features, built on Electron. Author: @geofeed on discord

## Download

Get the installer from the [latest release](https://github.com/jakejakepole6-ux/OpsexCord/releases/latest) and run `OpsexCord-Setup-2.0.0.exe`.

Windows may show "Windows protected your PC" because the installer is not code-signed. Click **More info**, then **Run anyway**.

The full source code is in this repository, so you can read exactly what the app does before installing it.

## What's new in 2.0.0

### New plugins
- **AI Assistant**: press Ctrl+Space anywhere to ask Gemini or Groq a question. Free API key, fast answers, picks the best available model.
- **Leak Guard**: warns you before you send personal info like phone numbers, addresses, emails or passwords.
- **Secure Chat**: end-to-end encrypted DMs between OpsexCord users.
- **Self Destruct**: auto-delete your messages per chat or per server, with a countdown on the flame button.
- **Send Later** and **Silent Send**: schedule messages, or send without notifying anyone.
- **Seen Status**: a tick that shows when someone has likely seen your latest message, and who saw it first.
- **Voice Messages**: record and send real Discord voice messages from desktop.
- **Volume Booster**: turn people up past Discord's 200% cap.
- **Game Status**: show any game as your activity, with your own text and picture.
- **Motion**: smooth animations across the app. Themes can override them.
- **Writing Assistant**: offline spell check, grammar suggestions and text shortcuts.
- Also: Who Reacted, Platform Indicators, Friends Since, Call Timer, Read All, Reverse Image Search, Relationship Notifier, Message Click Actions, No Reply Mention, Keyword Alerts and Translator.

### Improvements
- **Keybinds page**: every shortcut in one list in NitroShield settings. Click one and press new keys to change it. It warns you if two shortcuts clash.
- **Video compression**: big videos are shrunk to fit Discord's upload limit at better quality. Long videos are split into parts.
- **Ambience**: 50+ effects and 50+ cursor trails.
- **Badges**: all of Discord's badges can now be shown on your own profile (only you see them).
- **Memory**: a full memory breakdown and a "Free memory now" button. Memory is also freed automatically when OpsexCord is minimized.
- **"Can't reach Discord" screen**: retries automatically instead of showing a blank window. OpsexCord also reloads itself if the page crashes or freezes.

### Faster and lighter
- Fixed a big memory leak: the grammar checker now only runs while you type, and OpsexCord's own background process dropped from about 600 MB to about 80 MB.
- Much less lag when chat is busy or you're spamming messages.
- Lighter text shadows over backgrounds. Ambience slows down while you type or scroll.
- Plugins load after Discord has drawn your chats, so it opens faster.

### Fixes
- Nitro emoji and stickers no longer show up twice.
- Removed stray dark boxes: buttons above the message box hide behind Settings and popups, faint dark blocks in chat are gone, and so is the gray box behind the GIF picker.
- Many smaller fixes from a full test pass of every plugin.

### For new users
Settings that change things on their own now start **off** on new installs: auto-blur while screen sharing, the panic hotkey, hiding that you're typing, random file names, uploading big files to a file host, splitting long messages, the message logger, Ctrl+click delete, replies not pinging, and text shortcuts. Turn on what you want in settings. Existing users keep their settings.

## Hotkeys

| Keys | Action |
|------|--------|
| Ctrl+Alt+K | Open the Control Center |
| Ctrl+Alt+B | Toggle blur mode |
| Ctrl+Alt+P | Panic: hide, mute and blur (off by default on new installs) |
| Ctrl+Alt+L | PIN lock manager |
| Ctrl+Alt+C | Check the link on your clipboard |
| Ctrl+Alt+M | Music player |
| Ctrl+Alt+R | Recorder (open / stop recording) |
| Ctrl+Alt+E | Ambience effects on / off |
| Ctrl+Alt+T | Ambience Tetris |
| Ctrl+Alt+S | Ambience settings |
| Ctrl+Alt+Y | Translator: auto-translate this channel |
| Ctrl+Alt+O | Translator: translate what I send |
| Ctrl+Alt+Enter | Writing Assistant: fix all suggestions |
| Ctrl+Space | AI Assistant |
| Ctrl+Shift+Enter | Send Later |
| Ctrl+Shift+S | Silent Send on / off |

You can change every hotkey on the Keybinds page in NitroShield's settings.

## Build from source

You need Node.js and Git installed.

```
git clone https://github.com/jakejakepole6-ux/OpsexCord.git
cd OpsexCord
npm install
npm start
```

To build the installer:

```
npm run dist
```

The installer is created in the `dist` folder.

## Folders

| Folder | Contents |
|--------|----------|
| `OriginalNitroFiles` | The app itself (main process, preload, AI, video compression, spell check, themes, music, recorder, translator) |
| `plugins` | Plugins that load automatically (NitroShield, Ambience, AI Assistant, Secure Chat, Writing Assistant and more) |
| `public` | The theme and the scripts injected into Discord |

# ⚠️ OUTDATED VIDEO: MOST NEW FEATURES WON'T SHOW HERE ⚠️
https://github.com/user-attachments/assets/2bba2a8c-ffe3-42ea-a20a-cf56a5011b5f

