// Which build this is: dev, qa, staging or prod (see app.config.js), and its build number.
// Anything but prod shows a small tag beside the wordmark, so test builds are never mistaken for the real app.

import Constants from 'expo-constants'
import { Text, View } from 'react-native'
import { Wordmark } from './icons'
import { fonts, useTheme } from './theme'

export type Env = 'dev' | 'qa' | 'staging' | 'prod'

export function buildInfo(): { env: Env; build: number | null } {
  const extra = (Constants.expoConfig?.extra ?? {}) as { env?: Env; build?: number }
  return { env: extra.env ?? 'prod', build: typeof extra.build === 'number' ? extra.build : null }
}

/** The gold wordmark, as on the website, with [dev] / [qa] / [staging] after it on test builds. */
export function EnvMark() {
  const { colors } = useTheme()
  const { env } = buildInfo()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
      <Wordmark size={30} color={colors.accentLight} />
      {env !== 'prod' && (
        <Text style={{ fontFamily: fonts.mono, fontSize: 12, color: colors.accent }}>[{env}]</Text>
      )}
    </View>
  )
}
