// Note editor. The body is split into text, table and picture segments (table.ts): text edits in
// plain text fields, tables in a grid, and pictures show as pictures. Saves 600 ms after the last change.

import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { categoryName, noteKind, type Note } from '@grail/core'
import { Header, IconButton, Press, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon } from '../icons'
import { Markdown } from '../markdown'
import { fileUri, openInViewer } from '../store'
import { TableEditor } from './TableEditor'
import { RevealImage } from '../images'
import { editableSegments, joinSegments, type Segment } from '../table'
import { applyFormat, type Format } from '../format'

type Draft = { title: string; body: string }
type Selection = { segment: number; start: number; end: number }

const FORMATS: { Icon: (typeof Icon)[keyof typeof Icon]; format: Format }[] = [
  { Icon: Icon.bold, format: 'Bold' },
  { Icon: Icon.italic, format: 'Italic' },
  { Icon: Icon.heading, format: 'Heading' },
  { Icon: Icon.list, format: 'List' },
  { Icon: Icon.quote, format: 'Quote' },
  { Icon: Icon.hash, format: 'Tag' },
  { Icon: Icon.table, format: 'Table' },
]

export function EditorScreen({
  note,
  onSave,
  onDelete,
  onClose,
  onAttach,
}: {
  note: Note
  onSave: (note: Note) => void
  onDelete: (id: string) => void
  onClose: () => void
  onAttach: (note: Note) => void
}) {
  const { colors } = useTheme()
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  // Snapshots are mostly for reading, so they open in preview.
  const [preview, setPreview] = useState(note.type === 'snapshot' && !!note.body)
  const [saved, setSaved] = useState<Draft>({ title: note.title, body: note.body })

  const segments = editableSegments(body)
  // The text fields manage their own cursor. We track it, and only set it after a toolbar edit.
  const selection = useRef<Selection>({ segment: 0, start: 0, end: 0 })
  const [forcedSelection, setForcedSelection] = useState<Selection | undefined>()

  const dirty = title !== saved.title || body !== saved.body
  useEffect(() => {
    if (!dirty) return
    const timer = setTimeout(() => {
      onSave({ ...note, title, body })
      setSaved({ title, body })
    }, 600)
    return () => clearTimeout(timer)
  }, [title, body, dirty, note, onSave])

  // Save anything still pending when the screen closes.
  const latest = useRef({ note, title, body, dirty, onSave })
  useEffect(() => {
    latest.current = { note, title, body, dirty, onSave }
  })
  useEffect(
    () => () => {
      const last = latest.current
      if (last.dirty) last.onSave({ ...last.note, title: last.title, body: last.body })
    },
    [],
  )

  // Focus a new note's text field. autoFocus alone doesn't work on Android while the screen
  // is still animating in, so wait until it has finished.
  const firstTextField = useRef<React.ComponentRef<typeof TextInput>>(null)
  const isNew = !note.body && (note.type === 'text' || note.type === 'snapshot')
  useEffect(() => {
    if (!isNew) return
    const timer = setTimeout(() => firstTextField.current?.focus(), 350)
    return () => clearTimeout(timer)
  }, [isNew])

  const saveAndClose = () => {
    if (dirty) {
      onSave({ ...note, title, body })
      setSaved({ title, body })
    }
    onClose()
  }

  const replaceSegment = (index: number, segment: Segment) =>
    setBody(joinSegments(segments.map((current, i) => (i === index ? segment : current))))
  const removeSegment = (index: number) => {
    const rest = segments.filter((_, i) => i !== index)
    setBody(joinSegments(rest.length ? rest : [{ kind: 'text', text: '' }]))
  }

  const format = (kind: Format) => {
    const { segment: index, start, end } = selection.current
    const segment = segments[index]
    if (segment?.kind !== 'text') return
    const result = applyFormat(segment.text, start, end, kind)
    replaceSegment(index, { kind: 'text', text: result.text })
    setForcedSelection(result.selection && { segment: index, ...result.selection })
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.ink }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header
        onBack={onClose}
        title={
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.paperDimmer }}>
            {dirty ? 'Saving…' : 'Saved'} · {words} {words === 1 ? 'word' : 'words'}
          </Text>
        }
        right={
          <>
            <IconButton onPress={() => setPreview((on) => !on)} label={preview ? 'Edit' : 'Preview'}>
              {preview ? <Icon.pen color={colors.accentLight} /> : <Icon.eye color={colors.paperDim} />}
            </IconButton>
            <IconButton onPress={() => onDelete(note.id)} label="Delete">
              <Icon.trash color={colors.paperDim} />
            </IconButton>
            <SaveButton onPress={saveAndClose} />
          </>
        }
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
      >
        {/(^|\s)#deleted\b/i.test(body) && (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 13,
              lineHeight: 19,
              color: colors.paperDimmer,
              marginTop: 8,
            }}
          >
            In #deleted, hidden everywhere. Take #deleted out of the text to bring it back; the bin icon
            deletes it for good.
          </Text>
        )}

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Untitled"
          placeholderTextColor={colors.paperDimmer}
          selectionColor={alpha(colors.accentLight, 0.5)}
          style={{ fontFamily: fonts.serif, fontSize: 28, color: colors.paper, paddingVertical: 4 }}
        />
        <KindBadge note={{ ...note, title, body }} />

        {note.type === 'snapshot' && note.mediaPath?.endsWith('.pdf') && <PdfCard path={note.mediaPath} />}
        {note.type === 'media' && (
          <AttachedImage path={note.mediaPath} onPress={() => onAttach({ ...note, title, body })} />
        )}

        {preview ? (
          body ? (
            <Markdown text={body} size={19} />
          ) : (
            <Text style={{ fontFamily: fonts.serifItalic, color: colors.paperDimmer, fontSize: 18 }}>
              Nothing written yet.
            </Text>
          )
        ) : (
          segments.map((segment, i) => {
            if (segment.kind === 'table') {
              return (
                <TableEditor
                  key={`table-${i}`}
                  rows={segment.rows}
                  onChange={(rows) => replaceSegment(i, { kind: 'table', rows })}
                  onRemove={() => removeSegment(i)}
                />
              )
            }
            if (segment.kind === 'image') {
              return <ImageSegment key={`image-${i}`} src={segment.src} onRemove={() => removeSegment(i)} />
            }
            const forced = forcedSelection?.segment === i ? forcedSelection : undefined
            return (
              <SegmentText
                key={`text-${i}`}
                ref={i === 0 ? firstTextField : undefined}
                value={segment.text}
                first={i === 0}
                only={segments.length === 1}
                selection={forced && { start: forced.start, end: forced.end }}
                onChangeText={(text) => replaceSegment(i, { kind: 'text', text })}
                onSelectionChange={(start, end) => {
                  selection.current = { segment: i, start, end }
                  if (forcedSelection) setForcedSelection(undefined)
                }}
              />
            )
          })
        )}
        {/* Tapping the empty space below the text focuses the first text field. */}
        {!preview && (
          <Pressable
            onPress={() => firstTextField.current?.focus()}
            style={{ minHeight: 160 }}
            accessibilityLabel="Write"
          />
        )}
      </ScrollView>
      {!preview && <FormatBar onFormat={format} />}
    </KeyboardAvoidingView>
  )
}

function SegmentText({
  ref,
  value,
  first,
  only,
  selection,
  onChangeText,
  onSelectionChange,
}: {
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>
  value: string
  first: boolean
  only: boolean
  selection?: { start: number; end: number }
  onChangeText: (text: string) => void
  onSelectionChange: (start: number, end: number) => void
}) {
  const { colors, bodyFont } = useTheme()
  return (
    <TextInput
      ref={ref}
      value={value}
      onChangeText={onChangeText}
      multiline
      scrollEnabled={false}
      selection={selection}
      onSelectionChange={(e) => onSelectionChange(e.nativeEvent.selection.start, e.nativeEvent.selection.end)}
      placeholder={first ? 'Begin anywhere…' : ''}
      placeholderTextColor={colors.paperDimmer}
      selectionColor={alpha(colors.accentLight, 0.5)}
      textAlignVertical="top"
      style={{
        fontFamily: bodyFont,
        fontSize: 19,
        lineHeight: 31,
        color: colors.paper,
        minHeight: only ? 320 : 48,
      }}
    />
  )
}

/** A picture line in the body. The × takes it out of the note; the image file stays. */
function ImageSegment({ src, onRemove }: { src: string; onRemove: () => void }) {
  const { colors } = useTheme()
  return (
    <View>
      {/^https?:/.test(src) ? (
        <Image
          source={{ uri: src }}
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 18, marginVertical: 8 }}
          resizeMode="contain"
        />
      ) : (
        <RevealImage name={src} visible />
      )}
      <View style={{ position: 'absolute', top: 16, right: 8 }}>
        <IconButton onPress={onRemove} label="Remove picture" tint={alpha(colors.ink, 0.7)}>
          <Icon.close color={colors.paper} size={18} />
        </IconButton>
      </View>
    </View>
  )
}

function SaveButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      haptic
      accessibilityLabel="Save and close"
      style={[
        styles.row,
        {
          gap: 6,
          backgroundColor: colors.accent,
          borderRadius: 14,
          height: 38,
          paddingHorizontal: 14,
          marginHorizontal: 4,
        },
      ]}
    >
      <Icon.check color={colors.onAccent} size={18} strokeWidth={2.25} />
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 14.5, color: colors.onAccent }}>Save</Text>
    </Press>
  )
}

/** Says where the note shows up: as a tag's page, in Read, or only in Browse. */
function KindBadge({ note }: { note: Note }) {
  const { colors } = useTheme()
  const kind = noteKind(note)
  const iconProps = { size: 13, color: colors.accentLight }
  let icon = <Icon.pen {...iconProps} />
  let label = 'Loose note · kept out of Read'
  if (kind === 'category') {
    icon = <Icon.hash {...iconProps} />
    label = `Page for #${categoryName(note)}`
  } else if (kind === 'timeline') {
    icon = <Icon.read {...iconProps} />
    label = 'Gathered into Read'
  }
  return (
    <View
      style={[
        styles.row,
        {
          alignSelf: 'flex-start',
          gap: 6,
          backgroundColor: colors.inkSurface,
          borderRadius: 999,
          paddingHorizontal: 10,
          paddingVertical: 5,
          marginTop: 6,
          marginBottom: 18,
        },
      ]}
    >
      {icon}
      <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer }}>{label}</Text>
    </View>
  )
}

function PdfCard({ path }: { path: string }) {
  const { colors } = useTheme()
  const open = async () => {
    if (!(await openInViewer(path, 'application/pdf'))) {
      Alert.alert('No PDF viewer', 'Install a PDF viewer to open snapshots, or open it on your desktop.')
    }
  }
  return (
    <Press
      onPress={open}
      scale={0.98}
      style={[
        styles.row,
        { gap: 14, backgroundColor: colors.inkSurface, borderRadius: 18, padding: 16, marginBottom: 18 },
      ]}
    >
      <Icon.doc color={colors.accentLight} size={28} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15.5, color: colors.paper }}>
          PDF snapshot
        </Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.paperDimmer }}>
          Tap to open in your PDF viewer
        </Text>
      </View>
      <Icon.chevronRight color={colors.paperDimmer} size={18} />
    </Press>
  )
}

/** The picture of an image note, or a placeholder to choose one. */
function AttachedImage({ path, onPress }: { path?: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press onPress={onPress} scale={0.98} style={{ marginBottom: 18 }}>
      {path ? (
        <Image
          source={{ uri: fileUri(path) }}
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 18, backgroundColor: colors.inkSurface }}
          resizeMode="contain"
        />
      ) : (
        <View
          style={{
            height: 170,
            borderRadius: 18,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.inkSurface2,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <Icon.imagePlus color={colors.paperDimmer} size={28} />
          <Text style={{ fontFamily: fonts.sans, color: colors.paperDimmer }}>Choose an image</Text>
        </View>
      )}
    </Press>
  )
}

function FormatBar({ onFormat }: { onFormat: (format: Format) => void }) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.row,
        {
          borderTopWidth: 1,
          borderTopColor: colors.inkSurface2,
          backgroundColor: colors.ink,
          paddingHorizontal: 8,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 4),
        },
      ]}
    >
      {FORMATS.map(({ Icon: FormatIcon, format }) => (
        <IconButton key={format} label={format} onPress={() => onFormat(format)}>
          <FormatIcon color={colors.paperDim} size={20} />
        </IconButton>
      ))}
    </View>
  )
}
