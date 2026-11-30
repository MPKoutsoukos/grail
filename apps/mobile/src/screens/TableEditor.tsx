// A table inside a note, edited as a grid of cells and saved as an ordinary markdown table.
// Rows and columns fade in and out over 180 ms when added or removed.

import { useState, type ReactNode } from 'react'
import { Alert, ScrollView, Text, TextInput, View } from 'react-native'
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'
import { Press, styles } from '../ui'
import { alpha, fonts, useTheme } from '../theme'
import { Icon } from '../icons'
import { EASE_IN, EASE_OUT } from '../motion'

const DURATION = 180
const enter = FadeIn.duration(DURATION).easing(EASE_OUT)
const exit = FadeOut.duration(DURATION).easing(EASE_IN)
const layout = LinearTransition.duration(DURATION).easing(EASE_OUT)

// React keys for rows and columns. They stay with a row or column when another one is removed,
// so the right one animates out.
let lastKey = 0
const newKey = () => `k${++lastKey}`

export function TableEditor({
  rows,
  onChange,
  onRemove,
  autoFocus,
}: {
  rows: string[][]
  onChange: (rows: string[][]) => void
  onRemove: () => void
  autoFocus?: boolean
}) {
  const { colors, bodyFont } = useTheme()
  const columnCount = rows[0]?.length ?? 0
  const [rowKeys, setRowKeys] = useState(() => rows.map(newKey))
  const [columnKeys, setColumnKeys] = useState(() => (rows[0] ?? []).map(newKey))
  // If `rows` changes size from outside, grow or shrink the key lists to match.
  if (rowKeys.length !== rows.length) setRowKeys(rows.map((_, i) => rowKeys[i] ?? newKey()))
  if (columnKeys.length !== columnCount) {
    setColumnKeys(Array.from({ length: columnCount }, (_, i) => columnKeys[i] ?? newKey()))
  }
  const [focused, setFocused] = useState<{ row: number; column: number } | null>(null)

  const setCell = (rowIndex: number, columnIndex: number, value: string) =>
    onChange(
      rows.map((row, r) => (r === rowIndex ? row.map((cell, c) => (c === columnIndex ? value : cell)) : row)),
    )
  const addRow = () => {
    setRowKeys([...rowKeys, newKey()])
    onChange([...rows, Array(columnCount).fill('')])
  }
  const addColumn = () => {
    setColumnKeys([...columnKeys, newKey()])
    onChange(rows.map((row) => [...row, '']))
  }
  // A table keeps at least a header row, one body row and one column.
  const removeRow = (rowIndex: number) => {
    if (rows.length <= 2) return
    setRowKeys(rowKeys.filter((_, i) => i !== rowIndex))
    setFocused(null)
    onChange(rows.filter((_, i) => i !== rowIndex))
  }
  const removeColumn = (columnIndex: number) => {
    if (columnCount <= 1) return
    setColumnKeys(columnKeys.filter((_, i) => i !== columnIndex))
    setFocused(null)
    onChange(rows.map((row) => row.filter((_, i) => i !== columnIndex)))
  }
  const removeTable = () => {
    const empty = rows.every((row) => row.every((cell) => !cell.trim()))
    if (empty) {
      onRemove()
      return
    }
    Alert.alert('Remove this table?', 'Its cells go too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onRemove },
    ])
  }

  return (
    <Animated.View layout={layout} style={{ marginVertical: 10 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Animated.View
          layout={layout}
          style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.inkSurface2, overflow: 'hidden' }}
        >
          {rows.map((row, rowIndex) => (
            <Animated.View
              key={rowKeys[rowIndex] ?? rowIndex}
              entering={enter}
              exiting={exit}
              layout={layout}
              style={{
                flexDirection: 'row',
                backgroundColor: rowIndex === 0 ? colors.inkSurface : 'transparent',
                borderTopWidth: rowIndex ? 1 : 0,
                borderTopColor: colors.inkSurface2,
              }}
            >
              {row.map((cell, columnIndex) => {
                const isFocused = focused?.row === rowIndex && focused?.column === columnIndex
                const isHeader = rowIndex === 0
                return (
                  <Animated.View
                    key={columnKeys[columnIndex] ?? columnIndex}
                    entering={enter}
                    exiting={exit}
                    layout={layout}
                    style={{
                      width: 132,
                      borderLeftWidth: columnIndex ? 1 : 0,
                      borderLeftColor: colors.inkSurface2,
                      backgroundColor: isFocused ? alpha(colors.accent, 0.1) : 'transparent',
                    }}
                  >
                    <TextInput
                      value={cell}
                      onChangeText={(value) => setCell(rowIndex, columnIndex, value)}
                      onFocus={() => setFocused({ row: rowIndex, column: columnIndex })}
                      autoFocus={autoFocus && rowIndex === 0 && columnIndex === 0}
                      placeholder={isHeader ? `Heading ${columnIndex + 1}` : ''}
                      placeholderTextColor={alpha(colors.paperDimmer, 0.7)}
                      selectionColor={alpha(colors.accentLight, 0.5)}
                      multiline
                      style={{
                        fontFamily: isHeader ? fonts.serifMedium : bodyFont,
                        fontSize: 16,
                        lineHeight: 22,
                        color: colors.paper,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        minHeight: 40,
                      }}
                    />
                  </Animated.View>
                )
              })}
            </Animated.View>
          ))}
        </Animated.View>
      </ScrollView>
      <Animated.View layout={layout} style={[styles.row, { gap: 6, marginTop: 8, flexWrap: 'wrap' }]}>
        <TableButton label="row" icon={<Icon.plus size={14} color={colors.accentLight} />} onPress={addRow} />
        <TableButton
          label="column"
          icon={<Icon.plus size={14} color={colors.accentLight} />}
          onPress={addColumn}
        />
        {focused && focused.row > 0 && (
          <TableButton
            label="row"
            icon={<Icon.minus size={14} color={colors.paperDim} />}
            onPress={() => removeRow(focused.row)}
            disabled={rows.length <= 2}
          />
        )}
        {focused && (
          <TableButton
            label="column"
            icon={<Icon.minus size={14} color={colors.paperDim} />}
            onPress={() => removeColumn(focused.column)}
            disabled={columnCount <= 1}
          />
        )}
        <View style={{ flex: 1 }} />
        <TableButton
          label="remove"
          icon={<Icon.trash size={14} color={colors.paperDim} />}
          onPress={removeTable}
        />
      </Animated.View>
    </Animated.View>
  )
}

function TableButton({
  label,
  icon,
  onPress,
  disabled,
}: {
  label: string
  icon: ReactNode
  onPress: () => void
  disabled?: boolean
}) {
  const { colors } = useTheme()
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      scale={0.96}
      style={[
        styles.row,
        {
          gap: 4,
          paddingHorizontal: 10,
          height: 32,
          borderRadius: 10,
          backgroundColor: colors.inkSurface,
          opacity: disabled ? 0.35 : 1,
        },
      ]}
    >
      {icon}
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: colors.paperDim }}>{label}</Text>
    </Press>
  )
}
