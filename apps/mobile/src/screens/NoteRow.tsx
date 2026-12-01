import { memo } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { excerpt, noteKind, type Note } from '@grail/core'
import { Press } from '../ui'
import { fonts, useTheme } from '../theme'
import { fileUri } from '../store'
import { ago } from '../dates'

/** One note in a list: its first line, then when and its tags, dimmed. */
export const NoteRow = memo(function NoteRow({
  note,
  onOpen,
  outOfRead,
}: {
  note: Note
  onOpen: (note: Note) => void
  outOfRead?: boolean
}) {
  const { colors } = useTheme()
  const kind = noteKind(note)
  const heading = kind === 'dated' ? excerpt(note.body, 80) || note.title : note.title || 'Untitled'
  // Only pictures get a thumbnail (a PDF snapshot's mediaPath is not an image).
  const thumbnail =
    note.drawingPath ?? (note.mediaPath && !note.mediaPath.endsWith('.pdf') ? note.mediaPath : undefined)
  const details = [
    ago(note.updated),
    kind === 'tagPage' ? 'tag page' : kind === 'loose' ? 'loose' : null,
    note.type === 'drawing' ? 'drawing' : note.type === 'snapshot' ? 'snapshot' : null,
    outOfRead ? 'out of Read' : null,
  ].filter(Boolean)

  return (
    <Press onPress={() => onOpen(note)} style={[styles.row, { borderColor: colors.inkSurface2 }]}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[styles.heading, { color: colors.paper }]}>
          {heading}
        </Text>
        <Text numberOfLines={1} style={[styles.details, { color: colors.paperDimmer }]}>
          {details.join(' · ')}
          {note.tags.length > 0 && (
            <Text style={{ color: colors.accentLight }}>
              {'  '}
              {note.tags
                .slice(0, 4)
                .map((tag) => `#${tag}`)
                .join(' ')}
            </Text>
          )}
        </Text>
      </View>
      {thumbnail ? (
        <Image
          source={{ uri: fileUri(thumbnail) }}
          style={[styles.thumbnail, { borderColor: colors.inkSurface2 }]}
        />
      ) : null}
    </Press>
  )
})

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
  heading: { fontFamily: fonts.mono, fontSize: 15, lineHeight: 22 },
  details: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 17, marginTop: 2 },
  thumbnail: { width: 44, height: 44, borderWidth: 1 },
})
