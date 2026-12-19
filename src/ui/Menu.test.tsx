import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { mockAndroidBack } from '@/testing/androidBack';

import { Menu, type MenuOption } from './Menu';

type Cor = 'azul' | 'verde';

const OPTIONS: readonly MenuOption<Cor>[] = [
  { id: 'azul', label: 'Azul', icon: (color) => <View testID={`icone-azul-${color}`} /> },
  { id: 'verde', label: 'Verde', icon: (color) => <View testID={`icone-verde-${color}`} /> },
];

const menu = (onChoose = jest.fn(), onClose = jest.fn()) => (
  <Menu
    label="Cor"
    options={OPTIONS}
    chosen="verde"
    onChoose={onChoose}
    onClose={onClose}
    top={60}
    right={12}
    width={200}
    testID="menu-cor"
  />
);

describe('Menu', () => {
  afterEach(() => jest.restoreAllMocks());

  it('lists the options and checks the chosen one', async () => {
    await render(menu());

    expect(screen.getByText('Azul')).toBeOnTheScreen();
    expect(screen.getByTestId('menu-cor-azul')).not.toBeChecked();
    expect(screen.getByTestId('menu-cor-verde')).toBeChecked();
  });

  it('gives the chosen option another icon colour', async () => {
    await render(menu());

    const azul = screen.getByTestId(/^icone-azul-/).props.testID as string;
    const verde = screen.getByTestId(/^icone-verde-/).props.testID as string;
    expect(azul.replace('icone-azul-', '')).not.toBe(verde.replace('icone-verde-', ''));
  });

  it('tells which option was touched', async () => {
    const onChoose = jest.fn();
    const onClose = jest.fn();
    await render(menu(onChoose, onClose));

    await fireEvent.press(screen.getByTestId('menu-cor-azul'));

    expect(onChoose).toHaveBeenCalledWith('azul');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks to close when touched outside the box', async () => {
    const onChoose = jest.fn();
    const onClose = jest.fn();
    await render(menu(onChoose, onClose));

    await fireEvent.press(screen.getByTestId('menu-fundo'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onChoose).not.toHaveBeenCalled();
  });

  it("asks to close on Android's back, and takes the press", async () => {
    const back = mockAndroidBack();
    const onClose = jest.fn();
    await render(menu(jest.fn(), onClose));

    expect(back()).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stops listening to Android's back once it is gone", async () => {
    const back = mockAndroidBack();
    const onClose = jest.fn();
    const view = await render(menu(jest.fn(), onClose));

    await view.unmount();

    expect(back()).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });
});
