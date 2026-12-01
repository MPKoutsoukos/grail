// Which folder the notes live in, and how to describe it to the user.

export type HomeFolder = { kind: 'app' } | { kind: 'folder'; uri: string }

/** Where the notes are, in words: "grail's own folder", or "Documents/grail (phone storage)". */
export function folderLabel(folder: HomeFolder): { title: string; detail: string } {
  if (folder.kind === 'app')
    return {
      title: 'grail’s own folder',
      detail: 'Inside the app on this phone. Uninstalling grail deletes it.',
    }
  try {
    const treeUri = folder.uri.replace(/\/$/, '')
    const tree = decodeURIComponent(treeUri.slice(treeUri.indexOf('/tree/') + 6).split('/')[0])
    const [vol, ...rest] = tree.split(':')
    const path = rest.join(':')
    if (treeUri.includes('com.android.externalstorage.documents')) {
      return {
        title: path || (vol === 'primary' ? 'Phone storage' : 'SD card'),
        detail: vol === 'primary' ? 'In this phone’s storage' : 'On the SD card',
      }
    }
    return { title: path || tree, detail: 'A folder you chose' }
  } catch {
    return { title: 'A folder you chose', detail: folder.uri }
  }
}
