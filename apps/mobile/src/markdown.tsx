// Renders a note's markdown with plain <Text> and <View>, which keeps long lists scrolling smoothly.
// Block parsing is in markdownBlocks.ts. Inline: **bold**, *italic*, `code`, [links](…), bare URLs
// (with a link preview card under the block, see linkpreview.tsx) and #tags. Styled like
// grailnotebook.com: gold `## headings`, `- ` bullets, gold code, blue links, dashed table rows.

import { memo, type ReactNode } from 'react'
import { Image, Linking, ScrollView, Text, View, type TextStyle } from 'react-native'
import { urlsIn } from '@grail/core'
import { RevealImage } from './images'
import { fonts, useTheme, type BodyFonts, type Palette } from './theme'
import { LinkCards } from './linkpreview'
import { parseBlocks, type Block } from './markdownBlocks'

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>()[\]"'`]+[^\s<>()[\]"'`.,;:!?]|#[\wͰ-Ͽἀ-῿]+)/g

function Inline({ text }: { text: string }) {
  const { colors, body } = useTheme()
  const parts: ReactNode[] = []
  const link = { color: colors.link, textDecorationLine: 'underline' } as const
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
        <Text key={key} style={{ fontFamily: body.bold }}>
          {token.slice(2, -2)}
        </Text>,
      )
    } else if (token.startsWith('`')) {
      parts.push(
        <Text key={key} style={{ fontFamily: fonts.mono, color: colors.accentLight }}>
          {token.slice(1, -1)}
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
        <Text key={key} style={{ fontFamily: fonts.mono, color: colors.accentLight }}>
          {token}
        </Text>,
      )
    } else {
      parts.push(
        <Text key={key} style={{ fontFamily: body.italic, fontStyle: 'italic' }}>
          {token.slice(1, -1)}
        </Text>,
      )
    }
    last = start + token.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

export const Markdown = memo(function Markdown({ text, size = 15 }: { text: string; size?: number }) {
  const { colors, body } = useTheme()
  const base: TextStyle = {
    fontFamily: body.regular,
    fontSize: size,
    lineHeight: size * 1.6,
    color: colors.paper,
  }
  return (
    <View>
      {parseBlocks(text).map((block, i) => {
        const hasText = block.type === 'paragraph' || block.type === 'listItem' || block.type === 'quote'
        const links = hasText ? urlsIn(block.text) : []
        return (
          <View key={i}>
            <MarkdownBlock block={block} first={i === 0} base={base} colors={colors} body={body} />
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
  base,
  colors,
  body,
}: {
  block: Block
  first: boolean
  base: TextStyle
  colors: Palette
  body: BodyFonts
}) {
  switch (block.type) {
    case 'heading':
      return (
        <Text
          style={{
            ...base,
            fontFamily: body.bold,
            color: colors.accentLight,
            marginTop: first ? 0 : 14,
            marginBottom: 4,
          }}
        >
          {'#'.repeat(block.level)} <Inline text={block.text} />
        </Text>
      )
    case 'quote':
      return (
        <View
          style={{ borderLeftWidth: 2, borderLeftColor: colors.accent, paddingLeft: 12, marginVertical: 6 }}
        >
          <Text style={{ ...base, color: colors.paperDim }}>
            <Inline text={block.text} />
          </Text>
        </View>
      )
    case 'listItem':
      return (
        <View style={{ flexDirection: 'row', marginVertical: 1 }}>
          <Text style={{ ...base, color: colors.paperDimmer }}>
            {block.number !== null ? `${block.number}. ` : '- '}
          </Text>
          <Text style={{ ...base, flex: 1 }}>
            <Inline text={block.text} />
          </Text>
        </View>
      )
    case 'code':
      return (
        <View
          style={{
            backgroundColor: colors.inkSurface,
            borderWidth: 1,
            borderColor: colors.inkSurface2,
            padding: 12,
            marginVertical: 8,
          }}
        >
          <Text style={{ fontFamily: fonts.mono, fontSize: 13, lineHeight: 20, color: colors.paper }}>
            {block.text}
          </Text>
        </View>
      )
    case 'image':
      return /^https?:/.test(block.src) ? (
        <Image
          source={{ uri: block.src }}
          style={{ width: '100%', aspectRatio: 4 / 3, marginVertical: 8 }}
          resizeMode="contain"
        />
      ) : (
        <RevealImage name={block.src} visible />
      )
    case 'table':
      return <MarkdownTable rows={block.rows} base={base} colors={colors} />
    case 'rule':
      return (
        <View
          style={{
            borderTopWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.inkSurface2,
            marginVertical: 16,
          }}
        />
      )
    case 'paragraph':
      return (
        <Text style={{ ...base, marginVertical: 5 }}>
          <Inline text={block.text} />
        </Text>
      )
  }
}

/** Like the website's tables: dim header, dashed lines between rows. */
function MarkdownTable({ rows, base, colors }: { rows: string[][]; base: TextStyle; colors: Palette }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
      <View>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={{
              flexDirection: 'row',
              borderBottomWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.inkSurface2,
            }}
          >
            {row.map((cell, columnIndex) => (
              <View
                key={columnIndex}
                style={{ minWidth: 80, maxWidth: 220, paddingRight: 16, paddingVertical: 5 }}
              >
                <Text
                  style={{ ...base, fontSize: 14, color: rowIndex === 0 ? colors.paperDimmer : colors.paper }}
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
