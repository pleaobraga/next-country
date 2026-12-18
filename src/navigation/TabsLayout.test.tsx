import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import TabsLayout from './TabsLayout';

function page(name: string) {
  function Page() {
    return <Text>{`conteúdo ${name}`}</Text>;
  }
  return Page;
}

const renderTabs = () =>
  renderRouter({
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': page('mapa'),
    '(tabs)/paises': page('paises'),
    '(tabs)/vistos': page('vistos'),
  });

// Jest runs as iOS, where the navigator gives the tabs the "button" role (Android: "tab").
const getTabs = () => screen.getAllByRole('button');

describe('TabsLayout', () => {
  it('shows the three tabs in order and opens on the map', async () => {
    await renderTabs();
    await waitFor(() => expect(screen.getByText('conteúdo mapa')).toBeOnTheScreen());

    expect(getTabs().map((tab) => within(tab).getByText(/.+/).props.children)).toEqual([
      'Mapa',
      'Países',
      'Vistos',
    ]);
  });

  it('opens the list of seen countries from its tab', async () => {
    await renderTabs();
    await waitFor(() => expect(screen.getByText('conteúdo mapa')).toBeOnTheScreen());

    fireEvent.press(getTabs()[2]!);

    await waitFor(() => expect(screen.getByText('conteúdo vistos')).toBeOnTheScreen());
  });
});
