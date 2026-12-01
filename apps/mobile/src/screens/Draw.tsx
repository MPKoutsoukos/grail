// Drawing screen. The scene format is shared with the desktop app (@grail/core scene.ts): a scene
// has its own size and is scaled to fit the screen, so a drawing looks the same on every device.
// The canvas is react-native-svg; see drawing/ for the pieces.

import { useEffect, useRef, useState } from 'react'
import { Alert, Text, TextInput, View } from 'react-native'
import Svg, { Image as SvgImage, Path, Rect } from 'react-native-svg'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  DRAWING_COLORS,
  DRAWING_PAPER,
  DRAWING_SIZES,
  fitScene,
  isDeleted,
  newElementId,
  normalizeElement,
  parseScene,
  sceneSize,
  toBase64,
  type Note,
  type Scene,
  type SceneElement,
  type Tool,
} from '@grail/core'
import { IconButton, Press, styles } from '../ui'
import { fonts, useTheme } from '../theme'
import { Icon } from '../icons'
import { pngSize, svgToPng, type Size } from '../drawing/png'
import { SceneLayers } from '../drawing/SceneLayers'
import { DrawToolbar } from '../drawing/DrawToolbar'
import { useDrawGesture } from '../drawing/useDrawGesture'
import { useDrawingHistory } from '../drawing/useDrawingHistory'

const AnimatedPath = Animated.createAnimatedComponent(Path)

interface LoadedDrawing {
  elements: SceneElement[]
  background?: string
  size: Size
}

/** Opens a note's scene. Older drawings have only a PNG, which becomes the background to draw over. */
async function loadDrawing(
  noteId: string,
  drawingPath: string | undefined,
  viewport: Size,
  readScene: (id: string) => Promise<string | null>,
  readImage: (name: string) => Promise<Uint8Array>,
): Promise<LoadedDrawing> {
  const scene = parseScene(await readScene(noteId))
  if (scene)
    return { elements: scene.elements, background: scene.background, size: sceneSize(scene, viewport) }
  if (drawingPath) {
    try {
      const bytes = await readImage(drawingPath)
      const size = pngSize(bytes)
      if (size) return { elements: [], background: `data:image/png;base64,${toBase64(bytes)}`, size }
    } catch {
      // Unreadable picture: start with an empty canvas.
    }
  }
  // A new drawing takes the size of this screen.
  return { elements: [], size: viewport }
}

export function DrawScreen({
  note,
  readScene,
  readImage,
  onPersist,
  onDelete,
  onClose,
}: {
  note: Note
  readScene: (id: string) => Promise<string | null>
  readImage: (name: string) => Promise<Uint8Array>
  onPersist: (note: Note, pngDataUrl: string | null, sceneJson: string) => Promise<void>
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const svgRef = useRef<Svg>(null)
  const [title, setTitle] = useState(note.title)
  const [viewport, setViewport] = useState<Size | null>(null)
  const [canvas, setCanvas] = useState<Size | null>(null)
  const [background, setBackground] = useState<string | undefined>()
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(DRAWING_COLORS[0])
  const [strokeWidth, setStrokeWidth] = useState(DRAWING_SIZES[1])
  const [saving, setSaving] = useState(false)
  const history = useDrawingHistory()
  const dirty = useRef(false)

  // Load once the canvas area has been measured: a new drawing needs its size.
  const { reset } = history
  useEffect(() => {
    if (!viewport || canvas) return
    let cancelled = false
    void loadDrawing(note.id, note.drawingPath, viewport, readScene, readImage).then((drawing) => {
      if (cancelled) return
      reset(drawing.elements)
      setBackground(drawing.background)
      setCanvas(drawing.size)
    })
    return () => {
      cancelled = true
    }
  }, [viewport, canvas, note.id, note.drawingPath, readScene, readImage, reset])

  const fit = canvas && viewport ? fitScene(canvas, viewport) : null

  const edit = (change: () => void) => {
    change()
    dirty.current = true
  }
  const { pan, draftProps } = useDrawGesture({
    fit,
    tool,
    color,
    strokeWidth,
    onFinish: (element) => edit(() => history.add(normalizeElement({ ...element, id: newElementId() }))),
  })

  const persist = async (withPreview: boolean) => {
    if (!canvas || !fit) return
    setSaving(true)
    const png = withPreview ? await svgToPng(svgRef, canvas) : null
    const scene: Scene = { width: canvas.w, height: canvas.h, background, elements: history.elements }
    await onPersist({ ...note, title }, png, JSON.stringify(scene))
    dirty.current = false
    setSaving(false)
  }

  // Autosave 800 ms after the last change, and once more on unmount if anything is unsaved.
  // The timers call the latest persist through a ref.
  const persistRef = useRef(persist)
  useEffect(() => {
    persistRef.current = persist
  })
  useEffect(() => {
    if (!dirty.current && title === note.title) return
    const timer = setTimeout(() => void persistRef.current(true), 800)
    return () => clearTimeout(timer)
  }, [history.elements, title, note.title])
  useEffect(
    () => () => {
      if (dirty.current) void persistRef.current(false)
    },
    [],
  )

  const close = async () => {
    if (dirty.current || title !== note.title) await persist(true)
    onClose()
  }

  const confirmDelete = () => {
    const alreadyDeleted = isDeleted(note)
    Alert.alert(
      alreadyDeleted ? 'Delete this drawing for good?' : 'Delete this drawing?',
      alreadyDeleted
        ? 'It’s already in #deleted. Its file and pictures go, and it can’t be brought back.'
        : 'It moves to #deleted: hidden everywhere, but search #deleted to find it again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: alreadyDeleted ? 'Delete for good' : 'Delete',
          style: 'destructive',
          onPress: () => onDelete(note.id),
        },
      ],
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, paddingBottom: insets.bottom }}>
      <View style={[styles.row, { paddingTop: insets.top + 6, paddingHorizontal: 8, paddingBottom: 6 }]}>
        <IconButton onPress={() => void close()} label="Back">
          <Icon.back color={colors.paperDim} size={20} />
        </IconButton>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Untitled"
          placeholderTextColor={colors.paperDimmer}
          style={{
            flex: 1,
            fontFamily: fonts.monoBold,
            fontSize: 16,
            color: colors.accentLight,
            paddingVertical: 4,
          }}
        />
        <Text style={[styles.small, { color: colors.paperDimmer, marginHorizontal: 6 }]}>
          {saving ? 'saving…' : 'saved'}
        </Text>
        <Press
          onPress={confirmDelete}
          accessibilityLabel="Delete"
          hitSlop={6}
          style={{ paddingHorizontal: 6 }}
        >
          <Text style={[styles.text, { color: colors.paperDim }]}>[del]</Text>
        </Press>
      </View>

      <View
        style={{
          flex: 1,
          marginHorizontal: 12,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.inkSurface2,
        }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout
          if (!viewport) setViewport({ w: width, h: height })
        }}
      >
        {fit && canvas && (
          <GestureDetector gesture={pan}>
            <View style={{ flex: 1 }} collapsable={false}>
              <Svg
                ref={svgRef}
                pointerEvents="none"
                viewBox={`0 0 ${canvas.w} ${canvas.h}`}
                width={canvas.w * fit.scale}
                height={canvas.h * fit.scale}
                style={{ position: 'absolute', left: fit.x, top: fit.y }}
              >
                <Rect x={0} y={0} width={canvas.w} height={canvas.h} fill={DRAWING_PAPER} />
                {background && (
                  <SvgImage
                    href={{ uri: background }}
                    x={0}
                    y={0}
                    width={canvas.w}
                    height={canvas.h}
                    preserveAspectRatio="none"
                  />
                )}
                <SceneLayers elements={history.elements} width={canvas.w} height={canvas.h} />
                {/* The stroke being drawn. An eraser stroke is painted in the paper colour until it's
                    finished; then it becomes a mask and cuts through. */}
                <AnimatedPath
                  animatedProps={draftProps}
                  fill="none"
                  stroke={tool === 'eraser' ? DRAWING_PAPER : color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </GestureDetector>
        )}
      </View>

      <DrawToolbar
        tool={tool}
        color={color}
        strokeWidth={strokeWidth}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onTool={setTool}
        onColor={(swatch) => {
          setColor(swatch)
          if (tool === 'eraser') setTool('pen')
        }}
        onStrokeWidth={setStrokeWidth}
        onUndo={() => history.canUndo && edit(history.undo)}
        onRedo={() => history.canRedo && edit(history.redo)}
        onClear={() => edit(history.clear)}
      />
    </View>
  )
}
