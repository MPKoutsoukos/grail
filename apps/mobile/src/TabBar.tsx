import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { alpha, fonts, useTheme } from './theme'
import { Icon } from './icons'
import { styles } from './ui'

export type Tab = 'browse' | 'read' | 'tags'

const TABS = [
  { key: 'browse', label: 'Browse', Icon: Icon.library },
  { key: 'read', label: 'Read', Icon: Icon.read },
  { key: 'tags', label: 'Tags', Icon: Icon.hash },
] as const

export function TabBar({
  tab,
  haptics,
  onChange,
}: {
  tab: Tab
  haptics: boolean
  onChange: (tab: Tab) => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.row,
        {
          borderTopWidth: 1,
          borderTopColor: alpha(colors.inkSurface2, 0.7),
          backgroundColor: colors.ink,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
      ]}
    >
      {TABS.map(({ key, label, Icon: TabIcon }) => {
        const active = tab === key
        const color = active ? colors.accentLight : colors.paperDimmer
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (haptics && !active) void Haptics.selectionAsync()
              onChange(key)
            }}
            style={{ flex: 1, alignItems: 'center', paddingBottom: 6 }}
          >
            <View
              style={{
                width: 60,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? alpha(colors.accent, 0.16) : 'transparent',
              }}
            >
              <TabIcon color={color} size={22} />
            </View>
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, marginTop: 3, color }}>{label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
