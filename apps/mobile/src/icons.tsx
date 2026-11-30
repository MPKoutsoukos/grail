// The same icon set as the desktop (Lucide, one stroke weight) plus grail's wordmark.

import Svg, { Path } from 'react-native-svg'
import { Text } from 'react-native'
import { fonts } from './theme'
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudAlert,
  CloudOff,
  Eye,
  Hash,
  ImagePlus,
  KeyRound,
  Library,
  ListOrdered,
  LoaderCircle,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Shuffle,
  Sparkles,
  Trash2,
  X,
  Bold,
  Italic,
  Heading,
  List,
  Quote,
  CircleAlert,
  Image as ImageIcon,
  Server,
  Download,
  FileText,
  Table2,
  Minus,
  type LucideProps,
} from 'lucide-react-native'
import type { NoteType } from '@grail/core'

export const STROKE = 1.75
type IconProps = LucideProps
const withDefaults = (LucideIcon: React.ComponentType<IconProps>) => (props: IconProps) => (
  <LucideIcon strokeWidth={STROKE} size={22} {...props} />
)

export const Icon = {
  back: withDefaults(ArrowLeft),
  close: withDefaults(X),
  plus: withDefaults(Plus),
  search: withDefaults(Search),
  settings: withDefaults(Settings2),
  check: withDefaults(Check),
  trash: withDefaults(Trash2),
  chevronDown: withDefaults(ChevronDown),
  chevronUp: withDefaults(ChevronUp),
  chevronRight: withDefaults(ChevronRight),
  eye: withDefaults(Eye),
  pen: withDefaults(PenLine),
  image: withDefaults(ImageIcon),
  imagePlus: withDefaults(ImagePlus),
  hash: withDefaults(Hash),
  library: withDefaults(Library),
  read: withDefaults(BookOpen),
  chapters: withDefaults(ListOrdered),
  sparkle: withDefaults(Sparkles),
  shuffle: withDefaults(Shuffle),
  alert: withDefaults(CircleAlert),
  cloud: withDefaults(Cloud),
  cloudOff: withDefaults(CloudOff),
  cloudAlert: withDefaults(CloudAlert),
  sync: withDefaults(RefreshCw),
  spinner: withDefaults(LoaderCircle),
  key: withDefaults(KeyRound),
  server: withDefaults(Server),
  bold: withDefaults(Bold),
  italic: withDefaults(Italic),
  heading: withDefaults(Heading),
  list: withDefaults(List),
  quote: withDefaults(Quote),
  download: withDefaults(Download),
  doc: withDefaults(FileText),
  table: withDefaults(Table2),
  minus: withDefaults(Minus),
}

/** grail's wordmark: the word in Newsreader, as on the app icon. */
export function Wordmark({ size = 28, color }: { size?: number; color: string }) {
  return (
    <Text
      style={{
        fontFamily: fonts.serif,
        fontSize: size,
        lineHeight: size * 1.15,
        letterSpacing: -0.01 * size,
        color,
      }}
      accessibilityRole="header"
    >
      grail
    </Text>
  )
}

function Quill({ size = 22, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M20 3C12 4 7 9 5.5 17.5L5 21" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
      <Path
        d="M20 3c.5 6-3.5 11-10.5 12.2"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M9 11.5 13.5 9" stroke={color} strokeWidth={STROKE} strokeLinecap="round" opacity={0.55} />
    </Svg>
  )
}

export function NoteTypeIcon({ type, color, size = 20 }: { type: NoteType; color: string; size?: number }) {
  if (type === 'drawing') return <Quill color={color} size={size} />
  if (type === 'media') return <Icon.image color={color} size={size} />
  if (type === 'snapshot') return <Icon.doc color={color} size={size} />
  return <Icon.pen color={color} size={size} />
}
