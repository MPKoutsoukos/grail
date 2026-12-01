// Shared UI components, in the style of grailnotebook.com: monospace, square corners, 1px lines,
// gold `## headings`.

import type { ReactNode } from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { sheetIn } from './motion'
import { alpha, fonts, useTheme } from './theme'
import { Icon } from './icons'

/** A Pressable that dims while it's held down. */
export function Press({
  style,
  children,
  haptic,
  ...rest
}: PressableProps & {
  style?: StyleProp<ViewStyle>
  children?: ReactNode
  haptic?: boolean
}) {
  return (
    <Pressable
      {...rest}
      onPress={(e) => {
        if (haptic) void Haptics.selectionAsync()
        rest.onPress?.(e)
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  )
}

export function IconButton({
  onPress,
  label,
  children,
  tint,
}: {
  onPress: () => void
  label: string
  children: ReactNode
  tint?: string
}) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={[styles.iconButton, tint ? { backgroundColor: tint } : null]}
      android_ripple={{ color: alpha(colors.paper, 0.08), borderless: true }}
    >
      {children}
    </Press>
  )
}

export function Header({
  title,
  sub,
  onBack,
  right,
}: {
  title?: ReactNode
  sub?: string
  onBack?: () => void
  right?: ReactNode
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 4, backgroundColor: colors.ink, borderBottomColor: colors.inkSurface2 },
      ]}
    >
      {onBack && (
        <IconButton onPress={onBack} label="Back">
          <Icon.back color={colors.paperDim} size={20} />
        </IconButton>
      )}
      <View style={{ flex: 1, paddingLeft: onBack ? 0 : 8 }}>
        {typeof title === 'string' ? (
          <Text numberOfLines={1} style={[styles.text, { fontFamily: fonts.monoBold, color: colors.paper }]}>
            {title}
          </Text>
        ) : (
          title
        )}
        {sub ? (
          <Text numberOfLines={1} style={[styles.small, { color: colors.paperDimmer }]}>
            {sub}
          </Text>
        ) : null}
      </View>
      <View style={styles.row}>{right}</View>
    </View>
  )
}

/** A section heading, like the website's: `## your notes`, in gold. */
export function Heading({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme()
  return (
    <View style={style}>
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.accentLight }]}>
        ## {children.toLowerCase()}
      </Text>
    </View>
  )
}

/** A small dimmed label. */
export function Label({ children, color }: { children: ReactNode; color?: string }) {
  const { colors } = useTheme()
  return <Text style={[styles.small, { color: color ?? colors.paperDimmer }]}>{children}</Text>
}

/** A box with a 1px border. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme()
  return <View style={[styles.card, { borderColor: colors.inkSurface2 }, style]}>{children}</View>
}

export function Row({
  icon,
  title,
  hint,
  right,
  onPress,
}: {
  icon?: ReactNode
  title: string
  hint?: string
  right?: ReactNode
  onPress?: () => void
}) {
  const { colors } = useTheme()
  const body = (
    <View style={styles.rowItem}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={[styles.text, { color: colors.paper }]}>{title}</Text>
        {hint ? (
          <Text style={[styles.small, { color: colors.paperDimmer, marginTop: 2 }]}>{hint}</Text>
        ) : null}
      </View>
      {right}
    </View>
  )
  return onPress ? (
    <Pressable onPress={onPress} android_ripple={{ color: alpha(colors.paper, 0.06) }}>
      {body}
    </Pressable>
  ) : (
    body
  )
}

/** A dashed line between rows, like the website's tables. */
export function Divider() {
  const { colors } = useTheme()
  return <View style={[styles.divider, { borderColor: colors.inkSurface2 }]} />
}

export function SearchField({
  value,
  onChange,
  placeholder = 'search notes',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const { colors } = useTheme()
  return (
    <View style={[styles.search, { borderColor: colors.inkSurface2 }]}>
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: colors.accent }]}>/</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.paperDimmer}
        selectionColor={alpha(colors.accent, 0.5)}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[styles.text, { flex: 1, color: colors.paper, paddingVertical: 10 }]}
      />
      {value ? (
        <IconButton onPress={() => onChange('')} label="Clear">
          <Icon.close color={colors.paperDimmer} size={16} />
        </IconButton>
      ) : null}
    </View>
  )
}

export function Button({
  title,
  onPress,
  icon,
  kind = 'primary',
  disabled,
}: {
  title: string
  onPress: () => void
  icon?: ReactNode
  kind?: 'primary' | 'quiet' | 'danger'
  disabled?: boolean
}) {
  const { colors } = useTheme()
  const primary = kind === 'primary'
  const textColor = primary ? colors.onAccent : kind === 'danger' ? '#ff5f5f' : colors.paper
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      haptic
      style={[
        styles.button,
        primary
          ? { backgroundColor: colors.accent, borderColor: colors.accent }
          : { borderColor: colors.inkSurface2 },
        disabled && { opacity: 0.5 },
      ]}
    >
      {icon}
      <Text style={[styles.text, { fontFamily: fonts.monoBold, color: textColor }]}>{title}</Text>
    </Press>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  const { colors } = useTheme()
  return (
    <Animated.View entering={FadeIn.duration(200)} style={{ paddingVertical: 48, paddingHorizontal: 8 }}>
      <Text style={[styles.text, { color: colors.paperDim }]}>
        <Text style={{ color: colors.paperDimmer }}># </Text>
        {title}
      </Text>
      {children ? (
        <Text style={[styles.small, { color: colors.paperDimmer, marginTop: 6, lineHeight: 19 }]}>
          {children}
        </Text>
      ) : null}
    </Animated.View>
  )
}

/** Bottom sheet over a dimmed backdrop; tapping the backdrop closes it. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={{ flex: 1 }}>
        <Pressable onPress={onClose} style={styles.backdrop}>
          <Animated.View
            entering={sheetIn}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.inkSurface,
                borderTopColor: colors.inkSurface2,
                paddingBottom: insets.bottom + 8,
              },
            ]}
          >
            {title ? <Heading style={{ paddingHorizontal: 16, paddingBottom: 4 }}>{title}</Heading> : null}
            {children}
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  )
}

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 21 },
  small: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 17 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1 },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  divider: { borderTopWidth: 1, borderStyle: 'dashed' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 2,
  },
  button: {
    height: 44,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  page: { paddingHorizontal: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopWidth: 1, paddingTop: 12 },
})
