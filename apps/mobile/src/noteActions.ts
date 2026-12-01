// Note actions that need more than one step (files, pickers, confirmations), used by the screens.

import { Alert } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { File } from 'expo-file-system'
import { extForMime, isDeleted, type Home, type Note } from '@grail/core'
import type { Data } from './data'

/** Saves a drawing's vector scene and, if there is one, a new PNG preview. */
export async function saveDrawing(data: Data, home: Home, note: Note, png: string | null, scene: string) {
  await home.writeScene(note.id, scene)
  const oldPreview = note.drawingPath
  let drawingPath = oldPreview
  // Each version gets a new file name. Android caches images by file name, so reusing the
  // name would keep showing the old drawing until the app restarts.
  if (png) {
    try {
      drawingPath = await home.saveImage(`${note.id}-${Date.now().toString(36)}.png`, png)
    } catch {
      // Keep the old preview.
    }
  }
  await data.saveNote({ ...note, ...(drawingPath ? { drawingPath } : {}) })
  // Remove the old preview only after the note points at the new one.
  if (oldPreview && oldPreview !== drawingPath && !oldPreview.startsWith('data:')) {
    await home.store.remove(oldPreview).catch(() => {})
  }
}

/** Lets the user pick a picture for an image note and copies it into the home folder. */
export async function attachImage(data: Data, note: Note) {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 })
  const asset = result.canceled ? undefined : result.assets[0]
  if (!asset || !data.home) return
  const name = `${note.id}-media.${extForMime(asset.mimeType ?? 'image/jpeg')}`
  await data.home.store.write(name, await new File(asset.uri).bytes())
  await data.saveNote({ ...note, mediaPath: name })
}

/** The first delete moves a note to #deleted; deleting it from there removes the file. */
export function confirmDelete(data: Data, note: Note, onDeleted: () => void) {
  const forGood = isDeleted(note)
  Alert.alert(
    forGood ? 'Delete this note for good?' : 'Delete this note?',
    forGood
      ? 'It’s already in #deleted. Its file and pictures go, and it can’t be brought back.'
      : 'It moves to #deleted: hidden everywhere, but search #deleted to find it again.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: forGood ? 'Delete for good' : 'Delete',
        style: 'destructive',
        onPress: () => {
          onDeleted()
          void (forGood ? data.purgeNote(note.id) : data.deleteNote(note.id))
        },
      },
    ],
  )
}
