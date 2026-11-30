// First run: a welcome page, a five-page tour, then choosing the home folder.
// Settings can open the tour again on its own (tourOnly).

import { useState } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Press, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Wordmark } from '../icons'
import type { Data } from '../data'
import { FolderChoice } from './HomeFolder'
import { FilesArt, ReadArt, TagArt, WriteArt } from './welcome/TourArt'
import { GesturesArt } from './welcome/GesturesArt'

const TOUR: { title: string; line: string; Art: () => React.ReactElement }[] = [
  {
    title: 'Write it down',
    line: 'Tap + and write. Every note is dated, so it needs no title and no place. Save keeps it and closes the note (it also saves as you type).',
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
  let nextLabel = 'Next'
  if (page === LAST_PAGE) nextLabel = tourOnly ? 'Done' : 'Choose a folder'

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.ink,
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: 24,
      }}
    >
      <View style={[styles.row, { justifyContent: 'space-between', height: 44 }]}>
        <Wordmark size={26} color={colors.accentLight} />
        <Press onPress={onClose} style={{ padding: 10 }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.paperDimmer }}>
            {tourOnly ? 'Close' : 'Skip'}
          </Text>
        </Press>
      </View>
      <Animated.View
        key={page}
        entering={FadeInRight.duration(260)}
        style={{ flex: 1, justifyContent: 'center', gap: 28 }}
      >
        <Art />
        <View>
          <Text
            style={{
              fontFamily: fonts.serif,
              fontSize: 32,
              lineHeight: 38,
              color: colors.paper,
              marginBottom: 8,
            }}
          >
            {title}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 16.5, lineHeight: 25, color: colors.paperDim }}>
            {line}
          </Text>
        </View>
      </Animated.View>
      <PageDots count={TOUR.length} current={page} />
      <View style={[styles.row, { gap: 10, marginTop: 20 }]}>
        {/* On the first page "Back" returns to the welcome page, which the tourOnly mode doesn't have. */}
        {(page > 0 || !tourOnly) && (
          <View style={{ flex: 1 }}>
            <Button kind="quiet" title="Back" onPress={onBack} />
          </View>
        )}
        <View style={{ flex: 2 }}>
          <Button title={nextLabel} onPress={onNext} />
        </View>
      </View>
    </View>
  )
}

function PageDots({ count, current }: { count: number; current: number }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.row, { gap: 6, justifyContent: 'center' }]}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === current ? 18 : 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: i === current ? colors.accentLight : colors.inkSurface2,
          }}
        />
      ))}
    </View>
  )
}

const POINTS = ['One place for every idea', 'Catch it the moment it arrives', 'Read it back as one story']

/** The first screen on first run: what grail is, then the tour or straight to the folder choice. */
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
        paddingHorizontal: 28,
      }}
    >
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.View entering={FadeIn.duration(500)}>
          <Wordmark size={64} color={colors.accentLight} />
        </Animated.View>
        <Animated.Text
          entering={FadeInDown.delay(250).duration(450)}
          style={{
            fontFamily: fonts.serif,
            fontSize: 38,
            lineHeight: 44,
            color: colors.paper,
            marginTop: 18,
          }}
        >
          Welcome to your grail diary.
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(450).duration(450)}
          style={{
            fontFamily: fonts.sans,
            fontSize: 16.5,
            lineHeight: 25,
            color: colors.paperDim,
            marginTop: 12,
          }}
        >
          A notebook for catching every idea, and reading them back until the good ones add up.
        </Animated.Text>
        <View style={{ marginTop: 28, gap: 12 }}>
          {POINTS.map((point, i) => (
            <Animated.View
              key={point}
              entering={FadeInDown.delay(700 + i * 160).duration(400)}
              style={[styles.row, { gap: 12 }]}
            >
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 9,
                  backgroundColor: alpha(colors.accent, 0.18),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: colors.accentLight }}>
                  {i + 1}
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15.5, color: colors.paper }}>
                {point}
              </Text>
            </Animated.View>
          ))}
        </View>
      </View>
      <Animated.View entering={FadeIn.delay(1100).duration(400)} style={{ gap: 10 }}>
        <Button title="Show me around" onPress={onTour} />
        <Button kind="quiet" title="Skip the tour" onPress={onSkip} />
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12,
            color: colors.paperDimmer,
            textAlign: 'center',
            marginTop: 6,
          }}
        >
          Free and open source. No account, no ads, no tracking.
        </Text>
      </Animated.View>
    </View>
  )
}
