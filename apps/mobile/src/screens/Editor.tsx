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
import { editableSegments, joinSegments, tableMarkdown, emptyTable } from '../table'

type Draft = { title: string; body: string }
const same = (a: Draft, b: Draft) => a.title === b.title && a.body === b.body

const TOOLS = [
  { I: Icon.bold, t: 'Bold' },
  { I: Icon.italic, t: 'Italic' },
  { I: Icon.heading, t: 'Heading' },
  { I: Icon.list, t: 'List' },
  { I: Icon.quote, t: 'Quote' },
  { I: Icon.hash, t: 'Tag' },
  { I: Icon.table, t: 'Table' },
] as const

export function EditorScreen({
  note,
  onSave,
  onDelete,
  onClose,
  onAttach,
}: {
  note: Note
  onSave: (n: Note) => void
  onDelete: (id: string) => void
  onClose: () => void
  onAttach: (n: Note) => void
}) {
  const { colors, bodyFont } = useTheme()
  const insets = useSafeAreaInsets()
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  // A snapshot is a copy to read, so it opens as it reads; the pen still edits it.
  const [preview, setPreview] = useState(note.type === 'snapshot' && !!note.body)
  // The cursor is native; we only steer it right after a toolbar edit.
  // The body is split into text and table segments so tables edit as grids.
  const segs = editableSegments(body)
  const sel = useRef({ i: 0, start: 0, end: 0 })
  const [forced, setForced] = useState<{ i: number; start: number; end: number } | undefined>()
  const [persisted, setPersisted] = useState<Draft>({ title: note.title, body: note.body })

  // Autosave a moment after the last keystroke.
  const dirty = !same({ title, body }, persisted)
  useEffect(() => {
    if (!dirty) return
    const t = setTimeout(() => {
      onSave({ ...note, title, body })
      setPersisted({ title, body })
    }, 600)
    return () => clearTimeout(t)
  }, [title, body, dirty, note, onSave])

  // Leaving never drops the last keystrokes.
  const latest = useRef({ note, title, body, dirty, onSave })
  useEffect(() => {
    latest.current = { note, title, body, dirty, onSave }
  })
  useEffect(
    () => () => {
      const l = latest.current
      if (l.dirty) l.onSave({ ...l.note, title: l.title, body: l.body })
    },
    [],
  )

  // A new note opens ready to type. autoFocus alone loses to the screen's opening animation on
  // Android, so the first text field is focused once the screen has settled.
  const firstText = useRef<React.ComponentRef<typeof TextInput>>(null)
  const fresh = !note.body && (note.type === 'text' || note.type === 'snapshot')
  useEffect(() => {
    if (!fresh) return
    const t = setTimeout(() => firstText.current?.focus(), 350)
    return () => clearTimeout(t)
  }, [fresh])

  const saveAndClose = () => {
    if (dirty) {
      onSave({ ...note, title, body })
      setPersisted({ title, body })
    }
    onClose()
  }

  const setSeg = (i: number, val: string | string[][]) => {
    const next = segs.map((s, j) =>
      j === i
        ? typeof val === 'string'
          ? { kind: 'text' as const, text: val }
          : { kind: 'table' as const, rows: val }
        : s,
    )
    setBody(joinSegments(next))
  }
  const removeSeg = (i: number) => {
    const next = segs.filter((_, j) => j !== i)
    setBody(joinSegments(next.length ? next : [{ kind: 'text', text: '' }]))
  }

  const apply = (t: (typeof TOOLS)[number]['t']) => {
    const { i, start, end } = sel.current
    const seg = segs[i]
    if (t === 'Table') {
      if (!seg || seg.kind !== 'text') return
      const table = tableMarkdown(emptyTable())
      const before = seg.text.slice(0, start)
      const after = seg.text.slice(end)
      const nl1 = before && !before.endsWith('\n') ? '\n' : ''
      const nl2 = after && !after.startsWith('\n') ? '\n' : ''
      setSeg(i, before + nl1 + table + nl2 + after)
      setForced(undefined)
      return
    }
    if (!seg || seg.kind !== 'text') return
    const picked = seg.text.slice(start, end)
    const wrap = (a: string, b = a) => {
      setSeg(i, seg.text.slice(0, start) + a + picked + b + seg.text.slice(end))
      setForced({ i, start: start + a.length, end: end + a.length })
    }
    const prefix = (p: string) => {
      const ls = seg.text.lastIndexOf('\n', start - 1) + 1
      setSeg(i, seg.text.slice(0, ls) + p + seg.text.slice(ls))
      setForced({ i, start: start + p.length, end: end + p.length })
    }
    if (t === 'Bold') wrap('**')
    else if (t === 'Italic') wrap('*')
    else if (t === 'Heading') prefix('## ')
    else if (t === 'List') prefix('- ')
    else if (t === 'Quote') prefix('> ')
    else wrap('#', '')
  }

  const kind = noteKind({ ...note, title, body })
  const badge =
    kind === 'category'
      ? `Page for #${categoryName({ ...note, title, body })}`
      : kind === 'timeline'
        ? 'Gathered into Read'
        : 'Loose note · kept out of Read'
  const words = body.trim() ? body.trim().split(/\s+/).length : 0
  const status = dirty ? 'Saving…' : 'Saved'

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.ink }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header
        onBack={onClose}
        title={
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.paperDimmer }}>
            {status} · {words} {words === 1 ? 'word' : 'words'}
          </Text>
        }
        right={
          <>
            <IconButton onPress={() => setPreview((p) => !p)} label={preview ? 'Edit' : 'Preview'}>
              {preview ? <Icon.pen color={colors.accentLight} /> : <Icon.eye color={colors.paperDim} />}
            </IconButton>
            <IconButton onPress={() => onDelete(note.id)} label="Delete">
              <Icon.trash color={colors.paperDim} />
            </IconButton>
            <Press
              onPress={saveAndClose}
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
                  marginLeft: 4,
                  marginRight: 4,
                },
              ]}
            >
              <Icon.check color={colors.onAccent} size={18} strokeWidth={2.25} />
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 14.5, color: colors.onAccent }}>Save</Text>
            </Press>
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
          {kind === 'category' ? (
            <Icon.hash size={13} color={colors.accentLight} />
          ) : kind === 'timeline' ? (
            <Icon.read size={13} color={colors.accentLight} />
          ) : (
            <Icon.pen size={13} color={colors.accentLight} />
          )}
          <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer }}>{badge}</Text>
        </View>

        {note.type === 'snapshot' && note.mediaPath?.endsWith('.pdf') && (
          <Press
            onPress={async () => {
              if (!(await openInViewer(note.mediaPath!, 'application/pdf')))
                Alert.alert(
                  'No PDF viewer',
                  'Install a PDF viewer to open snapshots, or open it on your desktop.',
                )
            }}
            scale={0.98}
            style={[
              styles.row,
              {
                gap: 14,
                backgroundColor: colors.inkSurface,
                borderRadius: 18,
                padding: 16,
                marginBottom: 18,
              },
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
        )}
        {note.type === 'media' && (
          <Press onPress={() => onAttach({ ...note, title, body })} scale={0.98} style={{ marginBottom: 18 }}>
            {note.mediaPath ? (
              <Image
                source={{ uri: fileUri(note.mediaPath) }}
                style={{
                  width: '100%',
                  aspectRatio: 4 / 3,
                  borderRadius: 18,
                  backgroundColor: colors.inkSurface,
                }}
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
          segs.map((seg, i) =>
            seg.kind === 'table' ? (
              <TableEditor
                key={`t${i}`}
                rows={seg.rows}
                onChange={(rows) => setSeg(i, rows)}
                onRemove={() => removeSeg(i)}
              />
            ) : seg.kind === 'image' ? (
              // A picture line shows the picture while editing too; the × takes it out of this note (the file stays).
              <View key={`i${i}`}>
                {/^https?:/.test(seg.src) ? (
                  <Image
                    source={{ uri: seg.src }}
                    style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 18, marginVertical: 8 }}
                    resizeMode="contain"
                  />
                ) : (
                  <RevealImage name={seg.src} visible />
                )}
                <View style={{ position: 'absolute', top: 16, right: 8 }}>
                  <IconButton
                    onPress={() => removeSeg(i)}
                    label="Remove picture"
                    tint={alpha(colors.ink, 0.7)}
                  >
                    <Icon.close color={colors.paper} size={18} />
                  </IconButton>
                </View>
              </View>
            ) : (
              <TextInput
                key={`x${i}`}
                ref={i === 0 ? firstText : undefined}
                value={seg.text}
                onChangeText={(v) => setSeg(i, v)}
                multiline
                scrollEnabled={false}
                selection={forced && forced.i === i ? { start: forced.start, end: forced.end } : undefined}
                onSelectionChange={(e) => {
                  sel.current = { i, start: e.nativeEvent.selection.start, end: e.nativeEvent.selection.end }
                  if (forced) setForced(undefined)
                }}
                placeholder={i === 0 ? 'Begin anywhere…' : ''}
                placeholderTextColor={colors.paperDimmer}
                selectionColor={alpha(colors.accentLight, 0.5)}
                textAlignVertical="top"
                style={{
                  fontFamily: bodyFont,
                  fontSize: 19,
                  lineHeight: 31,
                  color: colors.paper,
                  minHeight: segs.length === 1 ? 320 : 48,
                }}
              />
            ),
          )
        )}
        {/* The space under the text: a tap there puts the cursor at the end, ready to type. */}
        {!preview && (
          <Pressable
            onPress={() => firstText.current?.focus()}
            style={{ minHeight: 160 }}
            accessibilityLabel="Write"
          />
        )}
      </ScrollView>
      {!preview && (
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
          {TOOLS.map(({ I, t }) => (
            <IconButton key={t} label={t} onPress={() => apply(t)}>
              <I color={colors.paperDim} size={20} />
            </IconButton>
          ))}
        </View>
      )}
    </KeyboardAvoidingView>
  )
}
