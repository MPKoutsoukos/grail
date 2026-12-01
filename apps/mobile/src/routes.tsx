// Screens that open on top of the tabs (the editor, settings, a tag's page, ...).

import type { ReactNode } from 'react'
import { isDeleted, taggedNotes, type Note } from '@grail/core'
import type { Data } from './data'
import type { SnapshotKind } from './snapshot'
import { attachImage, confirmDelete, saveDrawing } from './noteActions'
import { ReadScreen } from './screens/Read'
import { TagScreen } from './screens/Tags'
import { EditorScreen } from './screens/Editor'
import { DrawScreen } from './screens/Draw'
import { SettingsScreen } from './screens/Settings'
import { AboutScreen, LicencesScreen } from './screens/About'
import { WelcomeScreen } from './screens/Welcome'
import { HomeScreen } from './screens/HomeFolder'

export type Route =
  | { name: 'editor'; id: string }
  | { name: 'settings' }
  | { name: 'home' }
  | { name: 'tour' }
  | { name: 'about' }
  | { name: 'licences' }
  | { name: 'tag'; tag: string }
  | { name: 'tagRead'; tag: string }

export interface Navigation {
  push: (route: Route) => void
  pop: () => void
}

interface RouteContext {
  data: Data
  navigation: Navigation
  tags: { name: string; count: number }[]
  exportRead: (notebook: string | null, notes: Note[]) => (kind: SnapshotKind) => Promise<void>
}

/** The screen for a route, or null if the route's note no longer exists. */
export function renderRoute(route: Route, { data, navigation, tags, exportRead }: RouteContext): ReactNode {
  const { push, pop } = navigation
  const openNote = (note: Note) => push({ name: 'editor', id: note.id })

  switch (route.name) {
    case 'editor': {
      const note = data.notes.find((n) => n.id === route.id)
      if (!note || !data.home) return null
      const home = data.home
      if (note.type === 'drawing') {
        return (
          <DrawScreen
            key={note.id}
            note={note}
            readScene={(id) => home.readScene(id)}
            readImage={(name) => home.store.read(name)}
            onPersist={(drawing, png, scene) => saveDrawing(data, home, drawing, png, scene)}
            onDelete={(id) => {
              // The drawing screen has already asked.
              pop()
              void (isDeleted(note) ? data.purgeNote(id) : data.deleteNote(id))
            }}
            onClose={pop}
          />
        )
      }
      return (
        <EditorScreen
          key={note.id}
          note={note}
          onSave={data.saveNote}
          onDelete={() => confirmDelete(data, note, pop)}
          onClose={pop}
          onAttach={(edited) => attachImage(data, edited)}
        />
      )
    }
    case 'settings':
      return (
        <SettingsScreen
          data={data}
          onBack={pop}
          onOpenAbout={() => push({ name: 'about' })}
          onOpenHome={() => push({ name: 'home' })}
          onOpenTour={() => push({ name: 'tour' })}
        />
      )
    case 'home':
      return <HomeScreen data={data} onBack={pop} />
    case 'tour':
      return <WelcomeScreen data={data} tourOnly onDone={pop} />
    case 'about':
      return <AboutScreen onBack={pop} onOpenLicences={() => push({ name: 'licences' })} />
    case 'licences':
      return <LicencesScreen onBack={pop} />
    case 'tag':
      return (
        <TagScreen
          tag={route.tag}
          notes={data.notes}
          onBack={pop}
          onOpen={openNote}
          onRead={() => push({ name: 'tagRead', tag: route.tag })}
        />
      )
    case 'tagRead': {
      const read = data.readView(route.tag, taggedNotes(data.notes, route.tag))
      return (
        <ReadScreen
          notebook={route.tag}
          tags={tags}
          notes={read.notes}
          template={data.settings.reviewTemplate}
          onBack={pop}
          onEdit={(id) => push({ name: 'editor', id })}
          onMove={read.move}
          onRemove={read.remove}
          onDelete={(id) => void data.deleteNote(id)}
          onPlace={read.place}
          onExport={exportRead(route.tag, read.notes)}
        />
      )
    }
  }
}
