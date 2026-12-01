// First run: a welcome page, a five-page tour, then choosing the home folder.
// Settings can open the tour again on its own (tourOnly).

import { useState } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Heading, Press, styles } from '../ui'
import { useTheme } from '../theme'
import { Wordmark } from '../icons'
import type { Data } from '../data'
import { FolderChoice } from './HomeFolder'
import { FilesArt, ReadArt, TagArt, WriteArt } from './welcome/TourArt'
import { GesturesArt } from './welcome/GesturesArt'

const TOUR: { title: string; line: string; Art: () => React.ReactElement }[] = [
  {
    title: 'Write it down',
    line: 'Tap + new and write. Every note is dated, so it needs no title and no place. Save keeps it and closes the note (it also saves as you type).',
    Art: WriteArt,
  },
  {
    title: 'Read it back',
    line: 'Read stitches your dated notes into one text, oldest first.',
    Art: ReadArt,
  },
  {
    title: 'Shape the read',
    line: 'Delete, move or take out fragments right in Read. Deleted notes wait in #deleted: search it to find them.',
    Art: GesturesArt,
  },
  {
    title: 'Tag to gather',
    line: 'Write #book in any note. Each tag becomes its own notebook with its own read.',
    Art: TagArt,
  },
  {
    title: 'Plain files, yours',
    line: 'Every note is a markdown file in a folder you choose. Next: which one.',
    Art: FilesArt,
  },
]

const WELCOME = -1
const FOLDER = TOUR.length
const LAST_PAGE = TOUR.length - 1

export function WelcomeScreen({
  data,
  tourOnly,
  onDone,
}: {
  data: Data
  tourOnly?: boolean
  onDone?: () => void
}) {
  // WELCOME, then tour pages 0..LAST_PAGE, then FOLDER.
  const [page, setPage] = useState(tourOnly ? 0 : WELCOME)
  const finishTour = () => (tourOnly ? onDone?.() : setPage(FOLDER))

  if (page === WELCOME) return <WelcomePage onTour={() => setPage(0)} onSkip={() => setPage(FOLDER)} />
  if (page === FOLDER) {
    return (
      <FolderChoice
        data={data}
        firstRun
        onDone={() => data.finishWelcome()}
        onBack={() => setPage(LAST_PAGE)}
      />
    )
  }
  return (
    <TourPage
      page={page}
      tourOnly={!!tourOnly}
      onBack={() => setPage(page - 1)}
      onNext={() => (page === LAST_PAGE ? finishTour() : setPage(page + 1))}
      onClose={finishTour}
    />
  )
}

function TourPage({
  page,
  tourOnly,
  onBack,
  onNext,
  onClose,
}: {
  page: number
  tourOnly: boolean
  onBack: () => void
  onNext: () => void
  onClose: () => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { title, line, Art } = TOUR[page]
  let nextLabel = 'next'
  if (page === LAST_PAGE) nextLabel = tourOnly ? 'done' : 'choose a folder'

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.ink,
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: 20,
      }}
    >
      <View style={[styles.row, { justifyContent: 'space-between', height: 44 }]}>
        <Wordmark size={28} color={colors.accentLight} />
        <Text style={[styles.small, { color: colors.paperDimmer }]}>
          [{page + 1}/{TOUR.length}]
        </Text>
        <Press onPress={onClose} hitSlop={10}>
          <Text style={[styles.text, { color: colors.paperDimmer }]}>{tourOnly ? '[close]' : '[skip]'}</Text>
        </Press>
      </View>
      <Animated.View
        key={page}
        entering={FadeInRight.duration(260)}
        style={{ flex: 1, justifyContent: 'center', gap: 20 }}
      >
        <Art />
        <View style={{ gap: 6 }}>
          <Heading>{title}</Heading>
          <Text style={[styles.text, { color: colors.paperDim }]}>{line}</Text>
        </View>
      </Animated.View>
      <View style={[styles.row, { gap: 10, marginTop: 20 }]}>
        {/* On the first page "back" returns to the welcome page, which the tourOnly mode doesn't have. */}
        {(page > 0 || !tourOnly) && (
          <View style={{ flex: 1 }}>
            <Button kind="quiet" title="back" onPress={onBack} />
          </View>
        )}
        <View style={{ flex: 2 }}>
          <Button title={nextLabel} onPress={onNext} />
        </View>
      </View>
    </View>
  )
}

const POINTS = ['one place for every idea', 'catch it the moment it arrives', 'read it back as one story']

/** The first screen on first run, like the website's header: what grail is, then the tour or straight to the folder choice. */
function WelcomePage({ onTour, onSkip }: { onTour: () => void; onSkip: () => void }) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.ink,
        paddingTop: insets.top + 24,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: 20,
      }}
    >
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.View entering={FadeIn.duration(500)}>
          <Wordmark size={64} color={colors.accentLight} />
        </Animated.View>
        <Animated.Text
          entering={FadeInDown.delay(250).duration(450)}
          style={[styles.text, { color: colors.paper, marginTop: 12 }]}
        >
          <Text style={{ color: colors.accent }}>$ </Text>grail --about
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(450).duration(450)}
          style={[styles.text, { color: colors.paper, marginTop: 4 }]}
        >
          a notebook for catching every idea, and reading them back until the good ones add up.
        </Animated.Text>
        <View style={{ marginTop: 20, gap: 4 }}>
          {POINTS.map((point, i) => (
            <Animated.Text
              key={point}
              entering={FadeInDown.delay(700 + i * 160).duration(400)}
              style={[styles.text, { color: colors.paper }]}
            >
              <Text style={{ color: colors.paperDimmer }}>- </Text>
              {point}
            </Animated.Text>
          ))}
        </View>
      </View>
      <Animated.View entering={FadeIn.delay(1100).duration(400)} style={{ gap: 10 }}>
        <Button title="show me around" onPress={onTour} />
        <Button kind="quiet" title="skip the tour" onPress={onSkip} />
        <Text style={[styles.small, { color: colors.paperDimmer, marginTop: 6 }]}>
          free and open source. no account, no ads, no tracking.
        </Text>
      </Animated.View>
    </View>
  )
}
