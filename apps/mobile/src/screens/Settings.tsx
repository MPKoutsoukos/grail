import type { ReactNode } from 'react'
import { ScrollView, Switch, Text, View } from 'react-native'
import { PRESETS, type Theme } from '@grail/core'
import { Card, Divider, Eyebrow, Header, Press, Row, styles } from '../ui'
import { fonts, useTheme, type ReadingFont } from '../theme'
import { Icon } from '../icons'
import type { Data, ReviewTemplate } from '../data'
import { folderLabel } from '../store'

const READING_FONTS: { id: ReadingFont; family: string }[] = [
  { id: 'serif', family: fonts.serif },
  { id: 'sans', family: fonts.sans },
  { id: 'mono', family: fonts.mono },
]

const TEMPLATES: { id: ReviewTemplate; name: string; hint: string }[] = [
  { id: 'manuscript', name: 'Manuscript', hint: 'continuous prose' },
  { id: 'timeline', name: 'Timeline', hint: 'date markers' },
  { id: 'codex', name: 'Codex', hint: 'by tag' },
  { id: 'cards', name: 'Cards', hint: 'boxed' },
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
  // A theme from an older version that is no longer a preset still shows, so it stays selectable.
  const themes = PRESETS.some((preset) => preset.id === settings.theme.id)
    ? PRESETS
    : [...PRESETS, settings.theme]
  const folder = folderLabel(data.folder)
  const chevron = <Icon.chevronRight color={colors.paperDimmer} size={18} />
  const optionStyle = (selected: boolean) => ({
    borderRadius: 14,
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: selected ? colors.accentLight : 'transparent',
  })

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <Header title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60, gap: 8 }}>
        <Eyebrow style={{ marginLeft: 4 }}>Your notes</Eyebrow>
        <Card style={{ marginBottom: 18 }}>
          <Row
            icon={<Icon.library color={colors.paperDim} />}
            title="Home folder"
            hint={`${folder.title}\n${folder.detail}`}
            right={chevron}
            onPress={onOpenHome}
          />
          <Divider />
          <Row
            icon={<Icon.sparkle color={colors.paperDim} />}
            title="Show the tour"
            hint="The illustrated introduction from the first start"
            right={chevron}
            onPress={onOpenTour}
          />
        </Card>

        <Eyebrow style={{ marginLeft: 4 }}>Theme</Eyebrow>
        <Card style={{ padding: 12, marginBottom: 18 }}>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}
          >
            {themes.map((theme) => (
              <ThemeSwatch
                key={theme.id}
                theme={theme}
                selected={settings.theme.id === theme.id}
                onPress={() => updateSetting('theme', theme)}
              />
            ))}
          </View>
        </Card>

        <Eyebrow style={{ marginLeft: 4 }}>Reading</Eyebrow>
        <Card style={{ padding: 12, marginBottom: 18, gap: 12 }}>
          <View style={[styles.row, { gap: 8 }]}>
            {READING_FONTS.map(({ id, family }) => (
              <Press
                key={id}
                onPress={() => updateSetting('readingFont', id)}
                haptic
                style={[
                  { flex: 1, alignItems: 'center', paddingVertical: 12 },
                  optionStyle(settings.readingFont === id),
                ]}
              >
                <Text style={{ fontFamily: family, fontSize: 24, color: colors.paper }}>Aa</Text>
                <Text
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 11.5,
                    color: colors.paperDimmer,
                    textTransform: 'capitalize',
                  }}
                >
                  {id}
                </Text>
              </Press>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TEMPLATES.map((template) => (
              <Press
                key={template.id}
                onPress={() => updateSetting('reviewTemplate', template.id)}
                haptic
                style={[{ width: '48%', padding: 12 }, optionStyle(settings.reviewTemplate === template.id)]}
              >
                <Text style={{ fontFamily: fonts.sansMedium, color: colors.paper }}>{template.name}</Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer }}>
                  {template.hint}
                </Text>
              </Press>
            ))}
          </View>
        </Card>

        <Card style={{ marginBottom: 18 }}>
          <ToggleRow
            icon={<Icon.sparkle color={colors.paperDim} />}
            title="Echoes"
            hint="Resurface an older fragment on Browse"
            value={settings.echoes}
            onChange={(on) => updateSetting('echoes', on)}
          />
          <Divider />
          <ToggleRow
            icon={<Icon.pen color={colors.paperDim} />}
            title="Haptics"
            hint="A light tap on create and long-press"
            value={settings.haptics}
            onChange={(on) => updateSetting('haptics', on)}
          />
          <Divider />
          <ToggleRow
            icon={<Icon.eye color={colors.paperDim} />}
            title="Link previews"
            hint={
              settings.linkPreviews
                ? 'Shown for every link: grail fetches the page by itself'
                : 'Off: tap Preview under a link, and grail asks first'
            }
            value={settings.linkPreviews === true}
            onChange={(on) => updateSetting('linkPreviews', on)}
          />
        </Card>

        <Card>
          <Row
            icon={<Icon.read color={colors.paperDim} />}
            title="About grail"
            hint="Your notes elsewhere, privacy, contact and licences"
            right={chevron}
            onPress={onOpenAbout}
          />
        </Card>

        <View style={[styles.row, { justifyContent: 'center', marginTop: 24 }]}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer }}>
            Plain markdown, on your phone.
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

function ToggleRow({
  icon,
  title,
  hint,
  value,
  onChange,
}: {
  icon: ReactNode
  title: string
  hint: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  const { colors } = useTheme()
  return (
    <Row
      icon={icon}
      title={title}
      hint={hint}
      right={
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ true: colors.accent, false: colors.inkSurface2 }}
          thumbColor={colors.paper}
        />
      }
    />
  )
}

/** A small preview of a theme: two text lines and its accent colours, with the name underneath. */
function ThemeSwatch({ theme, selected, onPress }: { theme: Theme; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  const preview = theme.colors
  return (
    <Press
      onPress={onPress}
      haptic
      style={{
        width: '48%',
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: selected ? colors.accentLight : 'transparent',
      }}
    >
      <View style={{ backgroundColor: preview.ink, padding: 12 }}>
        <View
          style={{ height: 7, width: 40, borderRadius: 4, backgroundColor: preview.paper, marginBottom: 6 }}
        />
        <View
          style={{
            height: 7,
            width: 64,
            borderRadius: 4,
            backgroundColor: preview.paperDimmer,
            marginBottom: 10,
          }}
        />
        <View style={[styles.row, { gap: 6 }]}>
          {[preview.accent, preview.accentLight, preview.inkSurface2].map((color) => (
            <View key={color} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: color }} />
          ))}
        </View>
      </View>
      <Text
        style={{
          backgroundColor: colors.inkSurface,
          color: colors.paper,
          fontFamily: fonts.sans,
          fontSize: 12.5,
          paddingHorizontal: 12,
          paddingVertical: 6,
        }}
      >
        {theme.name}
      </Text>
    </Press>
  )
}
