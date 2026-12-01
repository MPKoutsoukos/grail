// Choosing the home folder: grail's private folder in the app, or one the user picks (new, or one that
// already has notes). After a choice it confirms which folder is in use and what was found there.
// Used at the end of the first-run tour, from Settings → Home folder, and on start when the folder
// can't be opened any more.

import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Card, Divider, Header, Heading, Press, Row, styles } from '../ui'
import { fonts, useTheme } from '../theme'
import type { Data } from '../data'
import { countNotes, pickFolder } from '../store'
import { folderLabel, type HomeFolder } from '../homeFolder'

/** Settings → Home folder. Also shown on start when the folder can't be opened (then without a back button). */
export function HomeScreen({ data, onBack }: { data: Data; onBack?: () => void }) {
  return <FolderChoice data={data} onDone={() => onBack?.()} onBack={onBack} />
}

const sameFolder = (a: HomeFolder, b: HomeFolder) =>
  a.kind === b.kind && (a.kind === 'app' || (b.kind === 'folder' && a.uri === b.uri))

/** Resolves true to copy the notes, false to start fresh, null if the user cancelled. */
const askToCopyNotes = (count: number) =>
  new Promise<boolean | null>((resolve) =>
    Alert.alert(
      'Bring your notes along?',
      `Copy your ${count} notes into the new folder, or start there with what it already has? The old folder stays as it is either way.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Don’t copy', onPress: () => resolve(false) },
        { text: 'Copy them', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    ),
  )

export function FolderChoice({
  data,
  firstRun,
  onDone,
  onBack,
}: {
  data: Data
  firstRun?: boolean
  onDone: () => void
  onBack?: () => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const [chosen, setChosen] = useState(false)
  const [busy, setBusy] = useState(false)

  const use = async (folder: HomeFolder) => {
    if (sameFolder(folder, data.folder)) {
      setChosen(true)
      return
    }
    // Moving to another folder with notes already written: offer to copy them over.
    const copyNotes = !firstRun && data.notes.length > 0 ? await askToCopyNotes(data.notes.length) : false
    if (copyNotes === null) return
    setBusy(true)
    try {
      await data.setFolder(folder, copyNotes)
      setChosen(true)
    } catch (e) {
      Alert.alert('Couldn’t use that folder', e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  const pick = async () => {
    const folder = await pickFolder()
    if (folder) await use(folder)
  }

  if (chosen && !busy) {
    return <FolderChosen data={data} firstRun={firstRun} onDone={onDone} onAgain={() => setChosen(false)} />
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title={firstRun ? '' : 'home folder'} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 14 }}>
        <Animated.View entering={FadeIn.duration(240)} style={{ gap: 10, marginBottom: 8 }}>
          <Heading>Where should your notes live?</Heading>
          <Text style={[styles.text, { color: colors.paperDim }]}>
            {firstRun
              ? 'grail keeps every note as a file in one folder, its home. You can change it later in Settings.'
              : `Now: ${folderLabel(data.folder).title}. Notes, tags, Read’s order and settings belong to a folder, so another folder has its own.`}
          </Text>
          {data.folderError && !firstRun && (
            <Text style={[styles.text, { color: '#ff5f5f' }]}>
              grail can’t open that folder any more (it may have been moved or deleted). Choose it again, or
              another one.
            </Text>
          )}
        </Animated.View>
        <FolderOption
          title={firstRun ? 'Use grail’s folder (the default)' : 'grail’s own folder'}
          hint="Inside the app on this phone. Nothing to set up; but uninstalling grail deletes it, so keep snapshots somewhere safe."
          highlighted={firstRun}
          disabled={busy}
          onPress={() => void use({ kind: 'app' })}
        />
        <FolderOption
          title="Choose a folder"
          hint="A new folder, or one that already has your notes: markdown files from grail on a computer, or from another app. Android asks you to allow grail into that folder only."
          disabled={busy}
          onPress={() => void pick()}
        />
        {busy && <ActivityIndicator color={colors.accentLight} style={{ marginTop: 12 }} />}
      </ScrollView>
    </View>
  )
}

/** A choice in a 1px box; the suggested one has a green border. */
function FolderOption({
  title,
  hint,
  highlighted,
  disabled,
  onPress,
}: {
  title: string
  hint: string
  highlighted?: boolean
  disabled: boolean
  onPress: () => void
}) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      haptic
      style={{
        borderWidth: 1,
        borderColor: highlighted ? colors.accent : colors.inkSurface2,
        padding: 14,
        gap: 4,
      }}
    >
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.paper }]}>
        <Text style={{ color: colors.accent }}>&gt; </Text>
        {title}
      </Text>
      <Text style={[styles.small, { color: colors.paperDim }]}>{hint}</Text>
    </Press>
  )
}

/** Shown after a folder is chosen: which folder it is and how many notes are in it. */
function FolderChosen({
  data,
  firstRun,
  onDone,
  onAgain,
}: {
  data: Data
  firstRun?: boolean
  onDone: () => void
  onAgain: () => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const [count, setCount] = useState<{ notes: number; plain: number } | null>(null)
  useEffect(() => {
    if (data.loading || !data.home) return
    let cancelled = false
    countNotes(data.home.store)
      .then((result) => {
        if (!cancelled) setCount(result)
      })
      .catch(() => {
        if (!cancelled) setCount({ notes: data.notes.length, plain: 0 })
      })
    return () => {
      cancelled = true
    }
  }, [data.loading, data.home, data.notes.length])

  const label = folderLabel(data.folder)
  let found = 'Looking inside…'
  if (count) {
    found =
      count.notes === 0
        ? 'Empty so far: your new notes go here.'
        : `Found ${count.notes} ${count.notes === 1 ? 'note' : 'notes'}.`
  }
  // Markdown files that didn't come from grail have no date-and-time title, so Read leaves them out.
  const plainNote =
    count && count.plain > 0
      ? `${count.plain === 1 ? 'One of them is' : `${count.plain} of them are`} plain markdown from elsewhere, titled by file name. They show in Browse and under their #tags; Read gathers grail’s dated notes.`
      : undefined

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.ink,
        paddingTop: insets.top + 32,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: 20,
      }}
    >
      <Animated.View entering={FadeIn.duration(260)} style={{ flex: 1, gap: 14 }}>
        <Heading>Your notes are here</Heading>
        <Card>
          <Row title={label.title} hint={label.detail} />
          <Divider />
          {data.folderError ? (
            <Row title="grail can’t open this folder" hint={data.folderError} />
          ) : (
            <Row title={found} hint={plainNote} />
          )}
        </Card>
        <Text style={[styles.small, { color: colors.paperDimmer }]}>
          Settings → Home folder always shows where your notes are, and lets you change it.
        </Text>
      </Animated.View>
      <View style={{ gap: 10 }}>
        <Button
          title={firstRun ? 'start writing' : 'done'}
          onPress={onDone}
          disabled={!!data.folderError || data.loading}
        />
        <Button kind="quiet" title="choose another folder" onPress={onAgain} />
      </View>
    </View>
  )
}
