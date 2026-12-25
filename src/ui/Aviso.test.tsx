import { fireEvent, render, screen } from '@testing-library/react-native';

import { Aviso } from './Aviso';

describe('Aviso', () => {
  afterEach(() => jest.restoreAllMocks());

  it('says what was done and undoes it', async () => {
    const onDesfazer = jest.fn();
    await render(<Aviso texto="Japão entrou nos vistos" onDesfazer={onDesfazer} />);
    expect(screen.getByText('Japão entrou nos vistos')).toBeOnTheScreen();

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 600);
    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));

    expect(onDesfazer).toHaveBeenCalledTimes(1);
  });

  it('ignores a touch right after it comes up: the second one of a double tap', async () => {
    const onDesfazer = jest.fn();
    await render(<Aviso texto="Japão entrou nos vistos" onDesfazer={onDesfazer} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Desfazer' }));

    expect(onDesfazer).not.toHaveBeenCalled();
  });
});
