import { useMemo, useState } from 'react'
import { ScrollView, Text, TextInput, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { IconButton, Press, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon } from '../icons'

/** The #tag field above the Read screen. Picking a tag reads that tag's notebook; clearing it goes back to the main one. */
export function NotebookSearch({
  notebook,
  tags,
  onChange,
}: {
  notebook: string | null
  tags: { name: string; count: number }[]
  onChange: (tag: string | null) => void
}) {
  const { colors } = useTheme()
  const [query, setQuery] = useState(notebook ? `#${notebook}` : '')
  const [focused, setFocused] = useState(false)

  // Keep the field in sync when the notebook is changed from outside.
  const [shownNotebook, setShownNotebook] = useState(notebook)
  if (shownNotebook !== notebook) {
    setShownNotebook(notebook)
    setQuery(notebook ? `#${notebook}` : '')
  }

  const term = query.replace(/^#/, '').trim().toLowerCase()
  const suggestions = useMemo(
    () => tags.filter((tag) => !term || tag.name.includes(term)).slice(0, 12),
    [tags, term],
  )
  const choose = (tag: string | null) => {
    onChange(tag)
    setQuery(tag ? `#${tag}` : '')
    setFocused(false)
  }

  return (
    <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
      <View
        style={[
          styles.row,
          { borderWidth: 1, borderColor: colors.inkSurface2, paddingLeft: 12, paddingRight: 2, gap: 8 },
        ]}
      >
        <Text style={{ fontFamily: fonts.monoBold, fontSize: 14, color: colors.accent }}>#</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => choose(tags.find((tag) => tag.name === term)?.name ?? null)}
          placeholder="notebook: type a tag, or leave empty"
          placeholderTextColor={colors.paperDimmer}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor={alpha(colors.accent, 0.5)}
          style={{ flex: 1, fontFamily: fonts.mono, fontSize: 14, color: colors.paper, paddingVertical: 10 }}
        />
        {query || notebook ? (
          <IconButton onPress={() => choose(null)} label="Back to your main notebook">
            <Icon.close color={colors.paperDimmer} size={16} />
          </IconButton>
        ) : null}
      </View>

      {focused && suggestions.length > 0 && (
        <Animated.View entering={FadeIn.duration(150)}>
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="always"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, paddingTop: 8 }}
          >
            {suggestions.map((tag) => {
              const selected = notebook === tag.name
              return (
                <Press
                  key={tag.name}
                  onPress={() => choose(tag.name)}
                  style={{
                    borderWidth: 1,
                    borderColor: selected ? colors.accentLight : colors.inkSurface2,
                    backgroundColor: selected ? colors.accentLight : 'transparent',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: 12.5,
                      color: selected ? colors.ink : colors.paperDim,
                    }}
                  >
                    #{tag.name} <Text style={{ opacity: 0.6 }}>{tag.count}</Text>
                  </Text>
                </Press>
              )
            })}
          </ScrollView>
        </Animated.View>
      )}
    </View>
  )
}
