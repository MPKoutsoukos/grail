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
import { tagPageName, noteKind, type Note } from '@grail/core'
import { Header, Press, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Markdown } from '../markdown'
import { fileUri, openInViewer } from '../store'
import { TableEditor } from './TableEditor'
import { RevealImage } from '../images'
import { editableSegments, joinSegments, type Segment } from '../table'
import { applyFormat, type Format } from '../format'

type Draft = { title: string; body: string }
type Selection = { segment: number; start: number; end: number }

// Each toolbar button shows the markdown it types.
const FORMATS: { label: string; format: Format }[] = [
  { label: '**', format: 'Bold' },
  { label: '*', format: 'Italic' },
  { label: '##', format: 'Heading' },
  { label: '-', format: 'List' },
  { label: '>', format: 'Quote' },
  { label: '#', format: 'Tag' },
  { label: '|t|', format: 'Table' },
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
          <Text style={[styles.small, { color: colors.paperDimmer }]}>
            {dirty ? 'saving…' : 'saved'} · {words} {words === 1 ? 'word' : 'words'}
          </Text>
        }
        right={
          <>
            <TextButton label={preview ? 'edit' : 'view'} onPress={() => setPreview((on) => !on)} />
            <TextButton label="del" onPress={() => onDelete(note.id)} />
            <SaveButton onPress={saveAndClose} />
          </>
        }
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 }}
      >
        {/(^|\s)#deleted\b/i.test(body) && (
          <Text style={[styles.small, { color: colors.paperDimmer, marginBottom: 8 }]}>
            # in #deleted, hidden everywhere. Take #deleted out of the text to bring it back; [del] deletes it
            for good.
          </Text>
        )}

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Untitled"
          placeholderTextColor={colors.paperDimmer}
          selectionColor={alpha(colors.accent, 0.5)}
          style={{ fontFamily: fonts.monoBold, fontSize: 17, color: colors.accentLight, paddingVertical: 4 }}
        />
        <KindBadge note={{ ...note, title, body }} />

        {note.type === 'snapshot' && note.mediaPath?.endsWith('.pdf') && <PdfCard path={note.mediaPath} />}
        {note.type === 'media' && (
          <AttachedImage path={note.mediaPath} onPress={() => onAttach({ ...note, title, body })} />
        )}

        {preview ? (
          body ? (
            <Markdown text={body} />
          ) : (
            <Text style={[styles.text, { color: colors.paperDimmer }]}># nothing written yet</Text>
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
  const { colors, body } = useTheme()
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
      selectionColor={alpha(colors.accent, 0.5)}
      textAlignVertical="top"
      style={{
        fontFamily: body.regular,
        fontSize: 15,
        lineHeight: 24,
        color: colors.paper,
        minHeight: only ? 320 : 48,
      }}
    />
  )
}

/** A picture line in the body. [remove] takes it out of the note; the image file stays. */
function ImageSegment({ src, onRemove }: { src: string; onRemove: () => void }) {
  const { colors } = useTheme()
  return (
    <View>
      {/^https?:/.test(src) ? (
        <Image
          source={{ uri: src }}
          style={{ width: '100%', aspectRatio: 4 / 3, marginVertical: 8 }}
          resizeMode="contain"
        />
      ) : (
        <RevealImage name={src} visible />
      )}
      <Press
        onPress={onRemove}
        accessibilityLabel="Remove picture"
        style={{
          position: 'absolute',
          top: 16,
          right: 8,
          backgroundColor: alpha(colors.ink, 0.8),
          padding: 6,
        }}
      >
        <Text style={[styles.small, { color: colors.paper }]}>[remove]</Text>
      </Press>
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
      style={{
        backgroundColor: colors.accent,
        height: 34,
        justifyContent: 'center',
        paddingHorizontal: 12,
        marginHorizontal: 8,
      }}
    >
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.onAccent }]}>save</Text>
    </Press>
  )
}

/** A header action as bracketed text: [view] [del] */
function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={{ paddingHorizontal: 6, paddingVertical: 8 }}
    >
      <Text style={[styles.text, { color: colors.paperDim }]}>[{label}]</Text>
    </Press>
  )
}

/** Says where the note shows up: as a tag's page, in Read, or only in Browse. */
function KindBadge({ note }: { note: Note }) {
  const { colors } = useTheme()
  const kind = noteKind(note)
  let label = 'loose note, kept out of Read'
  if (kind === 'tagPage') label = `the page for #${tagPageName(note)}`
  else if (kind === 'dated') label = 'gathered into Read'
  return <Text style={[styles.small, { color: colors.paperDimmer, marginBottom: 14 }]}># {label}</Text>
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
      style={{ borderWidth: 1, borderColor: colors.inkSurface2, padding: 12, marginBottom: 14 }}
    >
      <Text style={[styles.text, { color: colors.paper }]}>
        <Text style={{ color: colors.accent }}>&gt; </Text>PDF snapshot
      </Text>
      <Text style={[styles.small, { color: colors.paperDimmer }]}>tap to open it in your PDF viewer</Text>
    </Press>
  )
}

/** The picture of an image note, or a placeholder to choose one. */
function AttachedImage({ path, onPress }: { path?: string; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <Press onPress={onPress} style={{ marginBottom: 14 }}>
      {path ? (
        <Image
          source={{ uri: fileUri(path) }}
          style={{ width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.inkSurface }}
          resizeMode="contain"
        />
      ) : (
        <View
          style={{
            height: 170,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.inkSurface2,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <Text style={[styles.text, { color: colors.paperDimmer }]}>[choose an image]</Text>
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
      {FORMATS.map(({ label, format }) => (
        <Press
          key={format}
          accessibilityLabel={format}
          onPress={() => onFormat(format)}
          style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.paperDim }]}>{label}</Text>
        </Press>
      ))}
    </View>
  )
}
