import { Image, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
// Import single weights: the package roots would bundle every weight.
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular'
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic'
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import { DataProvider, type Data } from './data'
import { PreviewsProvider } from './linkpreview'
import { ThemeProvider, palette } from './theme'
import { WelcomeScreen } from './screens/Welcome'
import { HomeScreen } from './screens/HomeFolder'
import { Shell } from './Shell'

export default function App() {
  const [fontsLoaded] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
  })

  const screen = (data: Data) => {
    if (!fontsLoaded) return <Splash />
    if (data.firstRun) return <WelcomeScreen data={data} />
    if (data.folderError) return <HomeScreen data={data} />
    if (data.loading) return <Splash />
    return <Shell data={data} />
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DataProvider>
          {(data) => (
            <ThemeProvider theme={data.settings.theme} reading={data.settings.readingFont}>
              <PreviewsProvider
                always={data.settings.linkPreviews === true}
                setAlways={(always) => data.updateSetting('linkPreviews', always)}
              >
                {screen(data)}
              </PreviewsProvider>
            </ThemeProvider>
          )}
        </DataProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

// Same image and size as the native splash screen (app.json), so the switch between them isn't visible.
// It's an image rather than text because the fonts are still loading at this point.
const SPLASH = require('../assets/splash.png')

function Splash() {
  const colors = palette()
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={SPLASH} style={{ width: 200, height: 200 }} />
    </View>
  )
}
