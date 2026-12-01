// The tab bar, styled like a tmux status line (as on grailnotebook.com):
//   [grail] 1:browse* 2:read 3:tags                    + new

import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { alpha, fonts, useTheme } from './theme'

export type Tab = 'browse' | 'read' | 'tags'

const TABS: Tab[] = ['browse', 'read', 'tags']

export function TabBar({
  tab,
  haptics,
  onChange,
  onNew,
}: {
  tab: Tab
  haptics: boolean
  onChange: (tab: Tab) => void
  onNew: () => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const text = { color: colors.onAccent }
  return (
    <View style={{ backgroundColor: colors.accent, paddingBottom: insets.bottom }}>
      <View style={styles.bar}>
        <View style={[styles.segment, { backgroundColor: alpha(colors.ink, 0.25) }]}>
          <Text style={[styles.label, text, { fontFamily: fonts.monoBold }]}>[grail]</Text>
        </View>
        {TABS.map((key, i) => {
          const active = tab === key
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (haptics && !active) void Haptics.selectionAsync()
                onChange(key)
              }}
              style={[styles.segment, active && { backgroundColor: colors.ink }]}
            >
              <Text style={[styles.label, active ? { color: colors.accent } : text]}>
                {i + 1}:{key}
                {active ? '*' : ' '}
              </Text>
            </Pressable>
          )
        })}
        <Pressable
          onPress={onNew}
          accessibilityLabel="New note"
          style={({ pressed }) => [styles.segment, styles.right, pressed && { opacity: 0.6 }]}
        >
          <Text style={[styles.label, text, { fontFamily: fonts.monoBold }]}>+ new</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'stretch', height: 44 },
  segment: { justifyContent: 'center', paddingHorizontal: 10 },
  right: { marginLeft: 'auto', paddingHorizontal: 14 },
  label: { fontFamily: fonts.mono, fontSize: 14 },
})
