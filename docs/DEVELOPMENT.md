# Development

## Files on disk

Each note is a Markdown file with a small frontmatter header (`id`, `type`, `title`, `tags`, `created`,
`updated`, and `drawingPath` / `mediaPath` for pictures). Phone and desktop use the same layout:

```
1718267361000.md                 a note
1718267361000-<stamp>.png        a drawing's preview (renamed on every change)
1718267361000.scene.json         the drawing's editable vector scene
1718267361000-media.jpg          an image note's picture
grail-review.json                Read arrangements (global and per tag)
grail-views.json                 saved queries
grail-settings.json              theme and reading preferences
```

Read gathers notes whose title is a date and time (`2026-06-13 14:02`, the default for new notes). Markdown
files from other apps, without a header, show in Browse and under their tags, dated by modification time. Saving
one in grail adds the header. Subfolders are not read.

On Android the home folder is either grail's own app folder or one picked with the system folder picker, so no
storage permission is needed.

## Versions

`apps/mobile/app.json` holds `expo.version` (e.g. `1.1.1`). The CI build number is the pipeline run number.
Releases are tagged `v<version>-<build>`.

## Branches and CI

Each long-lived branch builds its own app, so all four can be installed side by side.

| Branch    | App ID                          | Output                         |
|-----------|---------------------------------|--------------------------------|
| `dev`     | `com.grailnotebook.app.dev`     | workflow artifact              |
| `qa`      | `com.grailnotebook.app.qa`      | workflow artifact              |
| `staging` | `com.grailnotebook.app.staging` | workflow artifact              |
| `main`    | `com.grailnotebook.app`         | GitHub Release + `.aab` artifact |

Changes move `dev` → `qa` → `staging` → `main`. Every push first runs the unit tests (core and app logic);
only if they pass does it type-check the app and build a signed APK. After each build the pipeline updates
[grail-desktop](https://github.com/MPKoutsoukos/grail-desktop)'s `grail` submodule and `mirror.json` on the same branch,
which triggers the matching Windows and Linux builds.

## Signing

CI reads these repository secrets:

| Secret                    | Purpose                                      |
|---------------------------|----------------------------------------------|
| `GRAIL_KEYSTORE_B64`      | release keystore, base64                     |
| `GRAIL_KEYSTORE_PASSWORD` | keystore and key password                    |
| `DESKTOP_DEPLOY_KEY`      | deploy key with write access to grail-desktop |

Workflows run on push and manual dispatch only, never on pull requests from forks.

Local release builds read `GRAIL_RELEASE_STORE_FILE`, `GRAIL_RELEASE_STORE_PASSWORD`, `GRAIL_RELEASE_KEY_ALIAS`
and `GRAIL_RELEASE_KEY_PASSWORD` from `~/.gradle/gradle.properties`. On Windows,
`apps/mobile/scripts/build-apk.ps1 [-Install] [-Bundle] [-Arch x86_64]` runs the whole build.

Publishing to Google Play is described in [PUBLISHING.md](PUBLISHING.md).
