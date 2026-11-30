// Shared UI components. Press animations run on the UI thread via Reanimated.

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
import Animated, { useAnimatedStyle, useSharedValue, FadeIn, FadeOut } from 'react-native-reanimated'
import { pressDown, pressUp, sheetIn } from './motion'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { alpha, fonts, useTheme } from './theme'
import { Icon } from './icons'

const APressable = Animated.createAnimatedComponent(Pressable)

/** A Pressable that dips slightly when touched. */
export function Press({
  style,
  children,
  haptic,
  scale = 0.985,
  ...rest
}: PressableProps & {
  style?: StyleProp<ViewStyle>
  children?: ReactNode
  haptic?: boolean
  scale?: number
}) {
  const pressScale = useSharedValue(1)
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.value }] }))
  return (
    <APressable
      {...rest}
      onPressIn={(e) => {
        pressScale.value = pressDown(scale)
        rest.onPressIn?.(e)
      }}
      onPressOut={(e) => {
        pressScale.value = pressUp()
        rest.onPressOut?.(e)
      }}
      onPress={(e) => {
        if (haptic) void Haptics.selectionAsync()
        rest.onPress?.(e)
      }}
      style={[style, pressStyle]}
    >
      {children}
    </APressable>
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
      scale={0.9}
      style={[styles.iconBtn, tint ? { backgroundColor: tint } : null]}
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
  big,
}: {
  title?: ReactNode
  sub?: string
  onBack?: () => void
  right?: ReactNode
  big?: boolean
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.header, { paddingTop: insets.top + 6, backgroundColor: colors.ink }]}>
      {onBack && (
        <IconButton onPress={onBack} label="Back">
          <Icon.back color={colors.paperDim} />
        </IconButton>
      )}
      <View style={{ flex: 1, paddingLeft: onBack ? 2 : 8 }}>
        {typeof title === 'string' ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.serif, fontSize: big ? 28 : 22, color: colors.paper }}
          >
            {title}
          </Text>
        ) : (
          title
        )}
        {sub ? (
          <Text
            numberOfLines={1}
            style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.paperDimmer, marginTop: 1 }}
          >
            {sub}
          </Text>
        ) : null}
      </View>
      <View style={styles.row}>{right}</View>
    </View>
  )
}

export function Eyebrow({
  children,
  color,
  style,
}: {
  children: ReactNode
  color?: string
  style?: StyleProp<ViewStyle>
}) {
  const { colors } = useTheme()
  return (
    <View style={style}>
      <Text
        style={{
          fontFamily: fonts.mono,
          fontSize: 11,
          letterSpacing: 1.6,
          textTransform: 'uppercase',
          color: color ?? colors.paperDimmer,
        }}
      >
        {children}
      </Text>
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme()
  return (
    <View style={[{ backgroundColor: colors.inkSurface, borderRadius: 20, overflow: 'hidden' }, style]}>
      {children}
    </View>
  )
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
        <Text style={{ fontFamily: fonts.sans, fontSize: 15.5, color: colors.paper }}>{title}</Text>
        {hint ? (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 12.5,
              color: colors.paperDimmer,
              marginTop: 2,
              lineHeight: 17,
            }}
          >
            {hint}
          </Text>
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

export function Divider() {
  const { colors } = useTheme()
  return (
    <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.inkSurface2, marginLeft: 16 }} />
  )
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search notes',
  mono,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  mono?: boolean
}) {
  const { colors } = useTheme()
  return (
    <View style={[styles.search, { backgroundColor: colors.inkSurface }]}>
      <Icon.search color={colors.paperDimmer} size={18} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.paperDimmer}
        selectionColor={alpha(colors.accentLight, 0.5)}
        autoCorrect={false}
        returnKeyType="search"
        style={{
          flex: 1,
          color: colors.paper,
          fontFamily: mono ? fonts.mono : fonts.sans,
          fontSize: mono ? 14 : 15.5,
          paddingVertical: 12,
        }}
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
  const bg = kind === 'primary' ? colors.accent : colors.inkSurface
  const fg = kind === 'primary' ? colors.onAccent : kind === 'danger' ? '#f87171' : colors.paper
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      haptic
      style={[styles.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }]}
    >
      {icon}
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 15, color: fg }}>{title}</Text>
    </Press>
  )
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  const { colors } = useTheme()
  return (
    <Animated.View
      entering={FadeIn.duration(260)}
      style={{ alignItems: 'center', paddingVertical: 72, paddingHorizontal: 28 }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 18,
          backgroundColor: colors.inkSurface,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        {icon}
      </View>
      <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.paper, textAlign: 'center' }}>
        {title}
      </Text>
      {children ? (
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 14,
            lineHeight: 21,
            color: colors.paperDimmer,
            textAlign: 'center',
            marginTop: 8,
          }}
        >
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
            style={[styles.sheet, { backgroundColor: colors.inkSurface, paddingBottom: insets.bottom + 12 }]}
          >
            <View style={[styles.handle, { backgroundColor: colors.inkSurface2 }]} />
            {title ? <Eyebrow style={{ paddingHorizontal: 16, paddingBottom: 4 }}>{title}</Eyebrow> : null}
            {children}
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Modal>
  )
}

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    paddingLeft: 14,
    paddingRight: 4,
  },
  btn: {
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  page: { paddingHorizontal: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 8 },
})
