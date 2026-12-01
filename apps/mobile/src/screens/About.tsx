import { useState } from 'react'
import { Linking, ScrollView, Text, View } from 'react-native'
import Constants from 'expo-constants'
import { Divider, Header, Heading, Press, Row, styles } from '../ui'
import { fonts, useTheme } from '../theme'
import { Wordmark } from '../icons'
import { LICENCE_TEXTS, NOTICES } from '../licences'
import { buildInfo } from '../env'

// The privacy page lives in the grail-site repo (GitHub Pages).
const PRIVACY_URL = 'https://grailnotebook.com/privacy/'
const CONTACT = 'hello@grailnotebook.com'
const SOURCE_URL = 'https://github.com/MPKoutsoukos/grail'
const GPL_URL = 'https://www.gnu.org/licenses/gpl-3.0.html'

const STORY = [
  'Ideas rarely arrive when there is time for them. They turn up on a bus, half asleep, in the middle of something else, and land wherever is nearest: a line in some app, the back of a receipt, a voice memo nobody plays back. There was never a shortage of sparks. What was missing was a place for them to land, and to add up.',
  'Creativity isn’t a gift, it’s a system. You don’t wait for the one big idea; you build a place where small ones are kept, found again and set next to each other, until they turn into something.',
  'grail is that place. Every thought is a fragment, dated and left as it is. Tags gather the ones that belong together, and Read stitches them into one continuous text, so a month of scraps reads like a draft. Echoes bring an old one back just when you’d forgotten it. Nothing asks you to be brilliant on the spot; only to keep showing up and writing it down.',
  'The name is a small joke about the old idea of inspiration as a holy grail, searched for and never found. Here it’s a cup you fill, a little at a time.',
]
const STORY_SOURCE = {
  title: '“Creativity isn’t a gift, it’s a system” by Perry Daniels',
  url: 'https://www.youtube.com/watch?v=_QVYfPnNOg4',
}

const DRIVE_STEPS = [
  'Open Read (or a tag’s read) and tap the download button, Save a snapshot.',
  'Choose Save as PDF. grail keeps the PDF in your notes; tap Open.',
  'Tap the PDF snapshot card: it opens in your PDF viewer.',
  'In the viewer, tap Share (or Send a copy) and choose Drive, then Save. Pick a folder, for example one called grail.',
  'On your computer, open drive.google.com, or the Google Drive folder if Google Drive for desktop is installed: the PDF is there.',
]

export function AboutScreen({ onBack, onOpenLicences }: { onBack: () => void; onOpenLicences: () => void }) {
  const { colors } = useTheme()
  const version = Constants.expoConfig?.version ?? ''
  const { env, build } = buildInfo()
  const more = <Text style={[styles.text, { color: colors.paperDimmer }]}>&gt;</Text>
  const paragraph = [styles.text, { color: colors.paper, marginBottom: 10 }]

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title="about" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <Wordmark size={46} color={colors.accentLight} />
        <Text style={[styles.text, { color: colors.paper, marginTop: 8 }]}>
          <Text style={{ color: colors.accent }}>$ </Text>grail --version
        </Text>
        <Text style={[styles.text, { color: colors.paperDim }]}>
          {version}
          {build ? ` (build ${build})` : ''}
          {env !== 'prod' ? ` [${env}]` : ''}
        </Text>

        <Heading style={{ marginTop: 24, marginBottom: 8 }}>Why grail</Heading>
        {STORY.map((text) => (
          <Text key={text} style={paragraph}>
            {text}
          </Text>
        ))}
        <Press onPress={() => void Linking.openURL(STORY_SOURCE.url)}>
          <Text style={[styles.small, { color: colors.link, textDecorationLine: 'underline' }]}>
            Inspired by {STORY_SOURCE.title}
          </Text>
        </Press>

        <Heading style={{ marginTop: 24, marginBottom: 8 }}>Your notes on Google Drive or a computer</Heading>
        <Text style={paragraph}>
          grail keeps your notes on this phone. To have a copy in Google Drive, and so on your computer:
        </Text>
        {DRIVE_STEPS.map((text, i) => (
          <NumberedStep key={text} number={i + 1} text={text} />
        ))}
        <Text style={[styles.small, { color: colors.paperDimmer, marginTop: 8 }]}>
          A snapshot is a copy of that moment, not a live sync: notes you write afterwards stay on the phone
          until you save a new snapshot. If your home is grail’s own folder, uninstalling grail deletes the
          notes on this phone, so keep a recent snapshot somewhere safe; a folder you picked (Settings → Home
          folder) stays after uninstalling, and a sync app can keep it in step with a computer.
        </Text>

        <Heading style={{ marginTop: 24, marginBottom: 4 }}>Your privacy</Heading>
        <Row
          title="only on this phone"
          hint="Your notes, pictures and drawings are plain files in your home folder on this phone: grail's own, or the one you chose (Settings → Home folder). grail has no account, no server, no ads and no analytics."
        />
        <Divider />
        <Row
          title="online only for link previews"
          hint="The only time grail uses the internet is to show a link preview: when you ask, or for every link if you turn previews on in Settings. It then fetches that page (for YouTube, YouTube's description of the video) and keeps the preview on this phone. The website sees that request, as with any visit. Nothing about your notes is sent."
        />
        <Divider />
        <Row
          title="privacy policy"
          hint={PRIVACY_URL}
          right={more}
          onPress={() => void Linking.openURL(PRIVACY_URL)}
        />
        <Divider />
        <Row
          title="contact"
          hint={CONTACT}
          right={more}
          onPress={() => void Linking.openURL(`mailto:${CONTACT}?subject=grail`)}
        />
        <Divider />
        <Row
          title="licences"
          hint="the fonts, icons and libraries grail is built with"
          right={more}
          onPress={onOpenLicences}
        />

        {/* GPLv3 section 5(d): an interactive UI shows the "Appropriate Legal Notices" (copyright, licence,
            no warranty, where the source is). */}
        <Text style={[styles.small, { color: colors.paperDimmer, marginTop: 28 }]}>
          --{'\n'}© 2026 MPKoutsoukos. grail is free software: you can share and change it under the GNU
          General Public License, version 3. It comes with no warranty. The grail name and look are
          trademarks.{'\n'}
          <Text style={{ color: colors.link }} onPress={() => void Linking.openURL(SOURCE_URL)}>
            source
          </Text>
          {' · '}
          <Text style={{ color: colors.link }} onPress={() => void Linking.openURL(GPL_URL)}>
            GPL v3
          </Text>
        </Text>
      </ScrollView>
    </View>
  )
}

function NumberedStep({ number, text }: { number: number; text: string }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.row, { alignItems: 'flex-start', gap: 10 }]}>
      <Text
        style={{ fontFamily: fonts.mono, fontSize: 14, lineHeight: 21, color: colors.paperDimmer, width: 24 }}
      >
        {number}.
      </Text>
      <Text style={{ flex: 1, fontFamily: fonts.mono, fontSize: 14, lineHeight: 21, color: colors.paperDim }}>
        {text}
      </Text>
    </View>
  )
}

const LICENCE_NAMES: Record<string, string> = {
  MIT: 'MIT License',
  ISC: 'ISC License',
  'OFL-1.1': 'SIL Open Font License 1.1',
}

export function LicencesScreen({ onBack }: { onBack: () => void }) {
  const { colors } = useTheme()
  const [expanded, setExpanded] = useState<string | null>(null)
  const groups = Object.keys(LICENCE_NAMES)
    .map((licence) => ({ licence, notices: NOTICES.filter((notice) => notice.licence === licence) }))
    .filter((group) => group.notices.length)

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title="licences" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <Text
          style={{
            fontFamily: fonts.mono,
            fontSize: 13,
            lineHeight: 19,
            color: colors.paperDim,
            marginBottom: 16,
            marginLeft: 4,
          }}
        >
          grail is built with these open-source fonts, icons and libraries. Their copyright notices and
          licences follow, as their authors require. Thank you to everyone who made them.
        </Text>
        {groups.map(({ licence, notices }) => {
          const open = expanded === licence
          return (
            <View key={licence} style={{ marginBottom: 18 }}>
              <Heading style={{ marginBottom: 4 }}>{LICENCE_NAMES[licence]}</Heading>
              <View>
                {notices.map((notice, i) => (
                  <View key={notice.name}>
                    {i > 0 && <Divider />}
                    <Row title={notice.name} hint={notice.copyright || LICENCE_NAMES[licence]} />
                  </View>
                ))}
                <Divider />
                <Row
                  title={open ? 'hide the licence text' : 'read the licence text'}
                  right={<Text style={[styles.text, { color: colors.paperDimmer }]}>{open ? '-' : '+'}</Text>}
                  onPress={() => setExpanded(open ? null : licence)}
                />
                {open && (
                  <Text
                    selectable
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 11.5,
                      lineHeight: 17,
                      color: colors.paperDim,
                      padding: 16,
                      paddingTop: 4,
                    }}
                  >
                    {LICENCE_TEXTS[licence]}
                  </Text>
                )}
              </View>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}
