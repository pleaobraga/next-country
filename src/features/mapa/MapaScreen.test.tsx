import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MapaScreen } from './MapaScreen';

const renderScreen = () =>
  render(
    <GestureHandlerRootView>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 360, height: 699 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <MapaScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>,
  );

describe('MapaScreen', () => {
  it('shows the app name and the buttons that spin the globe and zoom it', async () => {
    await renderScreen();

    expect(screen.getByText('NEXT COUNTRY')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Girar' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Aproximar' })).toBeOnTheScreen();
  });

  it('draws the globe once it knows how much room it has', async () => {
    await renderScreen();
    expect(screen.queryByTestId('globe')).toBeNull();

    await fireEvent(screen.getByTestId('globe-box'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 300 } },
    });

    expect(screen.getByTestId('globe')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('spin-button'));
    await fireEvent.press(screen.getByTestId('zoom-button'));
  });
});
