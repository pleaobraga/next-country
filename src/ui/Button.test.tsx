import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Button } from './Button';
import { IconButton } from './IconButton';
import { MenuButton } from './MenuButton';

describe('Button', () => {
  it('calls back when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Sortear" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does nothing while disabled, and says so', async () => {
    const onPress = jest.fn();
    await render(<Button label="Sortear" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sortear' })).toBeDisabled();
  });

  it("draws its icon in the label's colour, which changes with the variant", async () => {
    const icon = jest.fn(() => <View />);
    const view = await render(<Button label="Sortear" onPress={jest.fn()} icon={icon} />);
    expect(icon).toHaveBeenLastCalledWith(colors.onAccent);

    await view.rerender(
      <Button label="Sortear" onPress={jest.fn()} icon={icon} variant="outline" />,
    );
    expect(icon).toHaveBeenLastCalledWith(colors.text);
  });
});

describe('IconButton', () => {
  it('is found by its label, since it has no text', async () => {
    const onPress = jest.fn();
    await render(
      <IconButton label="Abrir a lista" onPress={onPress}>
        <View />
      </IconButton>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir a lista' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Abrir a lista' })).not.toBeSelected();
  });

  it('tells a screen reader when a choice is on and when its menu is open', async () => {
    const button = (state: 'idle' | 'active' | 'open') => (
      <IconButton label="Continente" onPress={jest.fn()} filled state={state}>
        <View />
      </IconButton>
    );
    const view = await render(button('idle'));
    expect(screen.getByRole('button')).not.toBeSelected();
    expect(screen.getByRole('button')).not.toBeExpanded();

    await view.rerender(button('active'));
    expect(screen.getByRole('button')).toBeSelected();

    await view.rerender(button('open'));
    expect(screen.getByRole('button')).toBeExpanded();
    expect(screen.getByRole('button')).not.toBeSelected();
  });
});

describe('MenuButton', () => {
  it('colours its icon by its state and says when its menu is open', async () => {
    const icon = jest.fn(() => <View />);
    const button = (state: 'idle' | 'active' | 'open') => (
      <MenuButton label="Continente" state={state} onPress={jest.fn()}>
        {icon}
      </MenuButton>
    );
    const view = await render(button('idle'));
    expect(icon).toHaveBeenLastCalledWith(colors.text);
    expect(screen.getByRole('button')).not.toBeExpanded();

    await view.rerender(button('active'));
    expect(icon).toHaveBeenLastCalledWith(colors.accent);

    await view.rerender(button('open'));
    expect(icon).toHaveBeenLastCalledWith(colors.picked);
    expect(screen.getByRole('button')).toBeExpanded();
  });

  it('calls back when pressed', async () => {
    const onPress = jest.fn();
    await render(
      <MenuButton label="Continente" state="idle" onPress={onPress}>
        {() => <View />}
      </MenuButton>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Continente' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
