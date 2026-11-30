import { memo } from 'react'
import { Image, Text, View } from 'react-native'
import { categoryName, excerpt, noteKind, type Note } from '@grail/core'
import { Press } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon, NoteTypeIcon } from '../icons'
import { fileUri } from '../store'

export function ago(time: number, now = Date.now()): string {
  const minutes = Math.round((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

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
  const heading = kind === 'timeline' ? excerpt(note.body, 80) || note.title : note.title || 'Untitled'
  const sub = kind === 'timeline' ? note.title : excerpt(note.body)
  // Only pictures get a thumbnail (a PDF snapshot's mediaPath is not an image).
  const thumbnail =
    note.drawingPath ?? (note.mediaPath && !note.mediaPath.endsWith('.pdf') ? note.mediaPath : undefined)
  return (
    <Press
      onPress={() => onOpen(note)}
      scale={0.985}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: colors.inkSurface,
        borderRadius: 20,
        padding: 12,
        marginBottom: 8,
      }}
    >
      {thumbnail ? (
        <Image
          source={{ uri: fileUri(thumbnail) }}
          style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.ink }}
        />
      ) : (
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            backgroundColor: colors.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {categoryName(note) ? (
            <Icon.hash color={colors.accentLight} size={20} />
          ) : (
            <NoteTypeIcon type={note.type} color={colors.accentLight} />
          )}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.serif, fontSize: 17.5, color: colors.paper }}>
          {heading}
        </Text>
        <Text
          numberOfLines={1}
          style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.paperDimmer, marginTop: 2 }}
        >
          {ago(note.updated)}
          {kind === 'category' ? ' · tag page' : kind === 'loose' ? ' · loose' : ''}
          {sub && sub !== heading ? ` · ${sub}` : ''}
        </Text>
        {(note.tags.length > 0 || outOfRead) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
            {note.tags.slice(0, 4).map((tag) => (
              <Text
                key={tag}
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 11,
                  color: alpha(colors.accentLight, 0.9),
                  backgroundColor: colors.ink,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  overflow: 'hidden',
                }}
              >
                #{tag}
              </Text>
            ))}
            {outOfRead && (
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 11,
                  color: colors.paperDimmer,
                  backgroundColor: colors.ink,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  overflow: 'hidden',
                }}
              >
                out of Read
              </Text>
            )}
          </View>
        )}
      </View>
    </Press>
  )
})
