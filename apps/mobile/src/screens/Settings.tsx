import { ScrollView, Text, View } from 'react-native'
import { PRESETS } from '@grail/core'
import { Divider, Header, Heading, Press, Row, styles } from '../ui'
import { fonts, useTheme, type ReadingFont } from '../theme'
import type { Data, ReadLayout } from '../data'
import { folderLabel } from '../homeFolder'

const READING_FONTS: { id: ReadingFont; name: string; family: string }[] = [
  { id: 'mono', name: 'mono', family: fonts.mono },
  { id: 'serif', name: 'serif', family: fonts.serif },
  { id: 'sans', name: 'sans', family: 'sans-serif' },
]

const LAYOUTS: { id: ReadLayout; name: string; hint: string }[] = [
  { id: 'manuscript', name: 'manuscript', hint: 'one continuous text' },
  { id: 'timeline', name: 'timeline', hint: 'a date over each day' },
  { id: 'codex', name: 'codex', hint: 'grouped by tag' },
  { id: 'cards', name: 'cards', hint: 'a box around each note' },
]

export function SettingsScreen({
  data,
  onBack,
  onOpenAbout,
  onOpenHome,
  onOpenTour,
}: {
  data: Data
  onBack: () => void
  onOpenAbout: () => void
  onOpenHome: () => void
  onOpenTour: () => void
}) {
  const { colors } = useTheme()
  const { settings, updateSetting } = data
  // An imported theme isn't a preset, but it should still show as the selected one.
  const themes = PRESETS.some((preset) => preset.id === settings.theme.id)
    ? PRESETS
    : [...PRESETS, settings.theme]
  const folder = folderLabel(data.folder)
  const more = <Text style={[styles.text, { color: colors.paperDimmer }]}>&gt;</Text>

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title="settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}>
        <Section title="Your notes">
          <Row
            title="home folder"
            hint={`${folder.title} · ${folder.detail}`}
            right={more}
            onPress={onOpenHome}
          />
          <Divider />
          <Row
            title="show the tour"
            hint="the introduction from the first start"
            right={more}
            onPress={onOpenTour}
          />
        </Section>

        <Section title="Theme">
          {themes.map((theme) => (
            <Choice
              key={theme.id}
              label={theme.name.toLowerCase()}
              selected={settings.theme.id === theme.id}
              onPress={() => updateSetting('theme', theme)}
            />
          ))}
        </Section>

        <Section title="Reading font">
          {READING_FONTS.map(({ id, name, family }) => (
            <Choice
              key={id}
              label={name}
              hint={<Text style={{ fontFamily: family }}>The bus idea: a map of every stop.</Text>}
              selected={settings.readingFont === id}
              onPress={() => updateSetting('readingFont', id)}
            />
          ))}
        </Section>

        <Section title="Read layout">
          {LAYOUTS.map((layout) => (
            <Choice
              key={layout.id}
              label={layout.name}
              hint={layout.hint}
              selected={settings.reviewTemplate === layout.id}
              onPress={() => updateSetting('reviewTemplate', layout.id)}
            />
          ))}
        </Section>

        <Section title="Options">
          <Toggle
            label="echoes"
            hint="bring back an older fragment at the top of Browse"
            value={settings.echoes}
            onChange={(on) => updateSetting('echoes', on)}
          />
          <Toggle
            label="haptics"
            hint="a light tap on create and long-press"
            value={settings.haptics}
            onChange={(on) => updateSetting('haptics', on)}
          />
          <Toggle
            label="link previews"
            hint={
              settings.linkPreviews
                ? 'shown for every link: grail fetches the page by itself'
                : 'off: tap Preview under a link, and grail asks first'
            }
            value={settings.linkPreviews === true}
            onChange={(on) => updateSetting('linkPreviews', on)}
          />
        </Section>

        <Section title="About">
          <Row
            title="about grail"
            hint="your notes elsewhere, privacy, contact, licences"
            right={more}
            onPress={onOpenAbout}
          />
        </Section>
      </ScrollView>
    </View>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 20 }}>
      <Heading style={{ marginBottom: 4 }}>{title}</Heading>
      {children}
    </View>
  )
}

/** One of several options: `(*) terminal` */
function Choice({
  label,
  hint,
  selected,
  onPress,
}: {
  label: string
  hint?: React.ReactNode
  selected: boolean
  onPress: () => void
}) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      haptic
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{ paddingVertical: 8 }}
    >
      <Text style={[styles.text, { color: selected ? colors.paper : colors.paperDim }]}>
        <Text style={{ color: selected ? colors.accent : colors.paperDimmer }}>
          {selected ? '(*) ' : '( ) '}
        </Text>
        {label}
      </Text>
      {hint ? (
        <Text style={[styles.small, { color: colors.paperDimmer, marginLeft: 32 }]}>{hint}</Text>
      ) : null}
    </Press>
  )
}

/** An on/off option: `[x] echoes` */
function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={() => onChange(!value)}
      haptic
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      style={{ paddingVertical: 8 }}
    >
      <Text style={[styles.text, { color: colors.paper }]}>
        <Text style={{ color: value ? colors.accent : colors.paperDimmer }}>{value ? '[x] ' : '[ ] '}</Text>
        {label}
      </Text>
      <Text style={[styles.small, { color: colors.paperDimmer, marginLeft: 32 }]}>{hint}</Text>
    </Press>
  )
}
