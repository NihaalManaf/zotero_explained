#!/bin/bash
# dev-launch.sh
# Copies changed files into a dev build of Zotero and launches it.
# Safe -- does NOT modify your real /Applications/Zotero.app.

set -e

REPO="$(cd "$(dirname "$0")" && pwd)"
DEV_APP="$HOME/Desktop/ZoteroDev.app"
TMP=/tmp/zotero-app-patch

# ---- 1. Make a dev copy of the installed Zotero (only if it doesn't exist yet) ----
if [ ! -d "$DEV_APP" ]; then
	echo "Creating dev copy at ~/Desktop/ZoteroDev.app ..."
	cp -a /Applications/Zotero.app "$DEV_APP"
	codesign --remove-signature "$DEV_APP" 2>/dev/null || true
fi

# ---- 2. Extract omni.ja (Zotero's bundled chrome content) ----
echo "Unpacking omni.ja ..."
rm -rf "$TMP" && mkdir "$TMP"
cd "$TMP"
# Zotero's own chrome content lives in app/omni.ja (not the root omni.ja)
unzip -q "$DEV_APP/Contents/Resources/app/omni.ja"

# ---- 3. Inject our changed/new files ----
echo "Injecting files ..."
cp "$REPO/chrome/content/zotero/screenshotExplainer.js"                 chrome/content/zotero/
cp "$REPO/chrome/content/zotero/screenshotExplainer.css"                chrome/content/zotero/
cp -r "$REPO/chrome/content/zotero/katex"                               chrome/content/zotero/
cp "$REPO/chrome/content/zotero/zoteroPane.xhtml"                       chrome/content/zotero/
cp "$REPO/chrome/content/zotero/xpcom/preferencePanes.js"               chrome/content/zotero/xpcom/
cp "$REPO/chrome/content/zotero/preferences/preferences_apikeys.xhtml"  chrome/content/zotero/preferences/
cp "$REPO/chrome/content/zotero/preferences/preferences_apikeys.js"     chrome/content/zotero/preferences/
cp "$REPO/chrome/locale/en-US/zotero/preferences.dtd"                   chrome/locale/en-US/zotero/
cp "$REPO/chrome/locale/en-US/zotero/preferences.ftl"                   chrome/locale/en-US/zotero/

# ---- 4. Repack omni.ja (must be uncompressed / store-only) ----
echo "Repacking omni.ja ..."
zip -qr0DX "$DEV_APP/Contents/Resources/app/omni.ja" .

# ---- 5. Allow macOS to launch the modified app ----
# macOS xattr has no -r; clear recursively so codesign doesn't see "detritus".
find "$DEV_APP" -print0 | xargs -0 xattr -c 2>/dev/null || true
# Remove resource-forks/._* files so codesign accepts the bundle.
dot_clean -m "$DEV_APP" 2>/dev/null || true
# Ad-hoc sign so launchd can start the app (avoids error 153).
codesign --force --deep --sign - "$DEV_APP" 2>/dev/null || true

# ---- 6. Launch ----
echo "Launching ZoteroDev ..."
open "$DEV_APP" --args -purgecaches
