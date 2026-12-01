// Renders a note's markdown with plain <Text> and <View>, which keeps long lists scrolling smoothly.
// Block parsing is in markdownBlocks.ts. Inline: **bold**, *italic*, `code`, [links](…), bare URLs
// (with a link preview card under the block, see linkpreview.tsx) and #tags.

import { memo, type ReactNode } from 'react'
import { Image, Linking, ScrollView, Text, View, type TextStyle } from 'react-native'
import { RevealImage } from './images'
import { alpha, fonts, useTheme } from './theme'
import { LinkCards } from './linkpreview'
import { urlsIn } from '@grail/core'
import { parseBlocks, type Block } from './markdownBlocks'

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>()[\]"'`]+[^\s<>()[\]"'`.,;:!?]|#[\wͰ-Ͽἀ-῿]+)/g

function Inline({ text }: { text: string }) {
  const { colors } = useTheme()
  const parts: ReactNode[] = []
  const link = { color: colors.accentLight, textDecorationLine: 'underline' } as const
  let last = 0
  for (const match of text.matchAll(INLINE)) {
    const token = match[0]
    const start = match.index
    // A #tag only counts at the start or after whitespace. Checked here rather than with a
    // lookbehind in INLINE, which Hermes doesn't support.
    if (token.startsWith('#') && start > 0 && !/\s/.test(text[start - 1])) continue
    if (start > last) parts.push(text.slice(last, start))
    const key = parts.length

    if (token.startsWith('**') || token.startsWith('__')) {
      parts.push(
        <Text key={key} style={{ fontFamily: fonts.serifMedium }}>
          {token.slice(2, -2)}
        </Text>,
      )
    } else if (token.startsWith('`')) {
      parts.push(
        <Text
          key={key}
          style={{
            fontFamily: fonts.mono,
            fontSize: 14,
            color: colors.paperDim,
            backgroundColor: colors.inkSurface,
          }}
        >
          {' '}
          {token.slice(1, -1)}{' '}
        </Text>,
      )
    } else if (token.startsWith('[')) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token) ?? []
      parts.push(
        <Text key={key} style={link} onPress={() => Linking.openURL(href)}>
          {label}
        </Text>,
      )
    } else if (/^https?:/.test(token)) {
      parts.push(
        <Text key={key} style={link} onPress={() => Linking.openURL(token)}>
          {token}
        </Text>,
      )
    } else if (token.startsWith('#')) {
      parts.push(
        <Text
          key={key}
          style={{ fontFamily: fonts.mono, fontSize: 13, color: alpha(colors.accentLight, 0.8) }}
        >
          {token}
        </Text>,
      )
    } else {
      parts.push(
        <Text key={key} style={{ fontFamily: fonts.serifItalic }}>
          {token.slice(1, -1)}
        </Text>,
      )
    }
    last = start + token.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

export const Markdown = memo(function Markdown({ text, size = 18 }: { text: string; size?: number }) {
  const { colors, bodyFont } = useTheme()
  const base: TextStyle = {
    fontFamily: bodyFont,
    fontSize: size,
    lineHeight: size * 1.65,
    color: colors.paper,
  }
  return (
    <View>
      {parseBlocks(text).map((block, i) => {
        const hasText = block.type === 'paragraph' || block.type === 'listItem' || block.type === 'quote'
        const links = hasText ? urlsIn(block.text) : []
        const rendered = <MarkdownBlock block={block} first={i === 0} size={size} base={base} />
        return (
          <View key={i}>
            {rendered}
            {links.length > 0 && <LinkCards urls={links} />}
          </View>
        )
      })}
    </View>
  )
})

function MarkdownBlock({
  block,
  first,
  size,
  base,
}: {
  block: Block
  first: boolean
  size: number
  base: TextStyle
}) {
  const { colors } = useTheme()
  switch (block.type) {
    case 'heading':
      return (
        <Text
          style={{
            ...base,
            fontFamily: fonts.serifMedium,
            fontSize: size * (block.level === 1 ? 1.5 : block.level === 2 ? 1.28 : 1.1),
            lineHeight: size * 1.9,
            marginTop: first ? 0 : 14,
            marginBottom: 4,
          }}
        >
          <Inline text={block.text} />
        </Text>
      )
    case 'quote':
      return (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: alpha(colors.accentLight, 0.6),
            paddingLeft: 14,
            marginVertical: 8,
          }}
        >
          <Text style={{ ...base, fontFamily: fonts.serifItalic, color: colors.paperDim }}>
            <Inline text={block.text} />
          </Text>
        </View>
      )
    case 'listItem': {
      const numbered = block.number !== null
      return (
        <View style={{ flexDirection: 'row', marginVertical: 2, paddingLeft: 4 }}>
          <Text style={{ ...base, width: 22, color: numbered ? colors.paperDimmer : colors.accentLight }}>
            {numbered ? `${block.number}.` : '•'}
          </Text>
          <Text style={{ ...base, flex: 1 }}>
            <Inline text={block.text} />
          </Text>
        </View>
      )
    }
    case 'code':
      return (
        <View
          style={{ backgroundColor: colors.inkSurface, borderRadius: 12, padding: 14, marginVertical: 8 }}
        >
          <Text style={{ fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.paperDim }}>
            {block.text}
          </Text>
        </View>
      )
    case 'image':
      return /^https?:/.test(block.src) ? (
        <Image
          source={{ uri: block.src }}
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 18, marginVertical: 8 }}
          resizeMode="contain"
        />
      ) : (
        <RevealImage name={block.src} visible />
      )
    case 'table':
      return <MarkdownTable rows={block.rows} size={size} base={base} />
    case 'rule':
      return (
        <View
          style={{
            alignSelf: 'center',
            width: 56,
            height: 1,
            backgroundColor: colors.inkSurface2,
            marginVertical: 18,
          }}
        />
      )
    case 'paragraph':
      return (
        <Text style={{ ...base, marginVertical: 6 }}>
          <Inline text={block.text} />
        </Text>
      )
  }
}

function MarkdownTable({ rows, size, base }: { rows: string[][]; size: number; base: TextStyle }) {
  const { colors, bodyFont } = useTheme()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.inkSurface2, overflow: 'hidden' }}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              flexDirection: 'row',
              backgroundColor: rowIndex === 0 ? colors.inkSurface : 'transparent',
              borderTopWidth: rowIndex ? 1 : 0,
              borderTopColor: colors.inkSurface2,
            }}
          >
            {row.map((cell, columnIndex) => (
              <View
                key={columnIndex}
                style={{
                  minWidth: 96,
                  maxWidth: 220,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderLeftWidth: columnIndex ? 1 : 0,
                  borderLeftColor: colors.inkSurface2,
                }}
              >
                <Text
                  style={{
                    ...base,
                    fontSize: size * 0.85,
                    lineHeight: size * 1.3,
                    fontFamily: rowIndex === 0 ? fonts.serifMedium : bodyFont,
                  }}
                >
                  <Inline text={cell} />
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
