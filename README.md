# grail

[![Android](https://github.com/MPKoutsoukos/grail/actions/workflows/android.yml/badge.svg)](https://github.com/MPKoutsoukos/grail/actions/workflows/android.yml)

A local-first notebook for Android, Windows and Linux. Notes are plain Markdown files in a folder you choose.
There's no account, no ads and no tracking.

The idea is to write in short fragments and read them back as one continuous text. Read stitches the dated notes
together in order, and every `#tag` gets a read of its own.

<p>
  <img src="docs/store/screenshots/1-browse.png" width="200" alt="Browse">
  <img src="docs/store/screenshots/2-read.png" width="200" alt="Read">
  <img src="docs/store/screenshots/3-tags.png" width="200" alt="Tags">
  <img src="docs/store/screenshots/4-draw.png" width="200" alt="Drawing">
</p>

## Download

- **Android:** APK on the [Releases page](https://github.com/MPKoutsoukos/grail/releases/latest)
- **Windows and Linux:** [grail-desktop releases](https://github.com/MPKoutsoukos/grail-desktop/releases/latest)

Website: [grailnotebook.com](https://grailnotebook.com)

## Features

- **Browse** notes by date, with search.
- **Read** dated notes as one text, in four layouts. Export a read as Markdown or PDF.
- **Tags and queries:** `#a #b`, `#a OR #b`, `#a -#b`, saved as views.
- **Drawings, pictures and tables** inside notes.
- **Soft delete:** deleted notes get a `#deleted` tag and can be restored.
- **Link previews**, fetched only when you ask.

## Privacy

Notes stay on the device. The app goes online only to fetch a link preview you asked for. There are no
analytics, crash reports or Google services. Full policy: [grailnotebook.com/privacy](https://grailnotebook.com/privacy/).

## Build

Requires Node 22+, JDK 17 or 21, and the Android SDK.

```sh
npm ci && npm test                      # unit tests (core and app logic)
cd apps/mobile
npm ci
npx tsc --noEmit
npx expo prebuild --platform android --clean
cd android && ./gradlew assembleRelease
```

Without signing settings the APK comes out unsigned. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the
note format, branches, CI pipeline and signing.

## Repository layout

```
apps/mobile/      Android app (Expo / React Native)
packages/core/    note format, tags, themes and drawings; shared with grail-desktop
docs/             development and publishing notes, store listing
fastlane/         store texts and screenshots (fastlane layout)
```

## License

[GPL-3.0-only](LICENSE). The name and icon are covered separately in [TRADEMARKS.md](TRADEMARKS.md).
Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

Inspired by [a video by Perry Daniels](https://www.youtube.com/watch?v=_QVYfPnNOg4).
