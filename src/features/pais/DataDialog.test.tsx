import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { mockAndroidBack } from '@/testing/androidBack';

import { DataDialog } from './DataDialog';

const HOJE = new Date(2026, 11, 25, 9, 30).getTime();
const VISTO = new Date(2026, 10, 3, 21).getTime();

const abrir = async (quando = VISTO) => {
  const onSalvar = jest.fn();
  const onFechar = jest.fn();
  await render(<DataDialog quando={quando} onSalvar={onSalvar} onFechar={onFechar} />);
  return { onSalvar, onFechar };
};
const salvar = () => fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

describe('DataDialog', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(HOJE);
  });
  afterEach(() => jest.restoreAllMocks());

  it('opens on the month and the day the country was seen', async () => {
    await abrir();

    expect(screen.getByTestId('data-dia')).toHaveTextContent('3 de novembro');
    expect(screen.getByTestId('data-mes')).toHaveTextContent('novembro de 2026');
    expect(screen.getByRole('radio', { name: '3 de novembro de 2026' })).toBeChecked();
    expect(screen.getByTestId('dia-4')).not.toBeChecked();
  });

  it('saves the day picked', async () => {
    const { onSalvar } = await abrir();

    await fireEvent.press(screen.getByTestId('dia-7'));
    expect(screen.getAllByTestId('dia-escolhido')).toHaveLength(1);
    expect(screen.getByTestId('data-dia')).toHaveTextContent('7 de novembro');
    expect(onSalvar).not.toHaveBeenCalled();
    await salvar();

    expect(onSalvar).toHaveBeenCalledWith(new Date(2026, 10, 7, 12).getTime());
  });

  it('goes to other months, never past today', async () => {
    const { onSalvar } = await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByTestId('data-mes')).toHaveTextContent('dezembro de 2026');
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
    expect(screen.getByTestId('dia-25')).toBeEnabled();
    expect(screen.getByTestId('dia-26')).toBeDisabled();
    // The day picked is still the one of November.
    expect(screen.getByTestId('dia-3')).not.toBeChecked();
    expect(screen.queryByTestId('dia-escolhido')).toBeNull();

    for (let passo = 0; passo < 12; passo++) {
      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    }
    expect(screen.getByTestId('data-mes')).toHaveTextContent('dezembro de 2025');
    await fireEvent.press(screen.getByTestId('dia-31'));
    await salvar();
    expect(onSalvar).toHaveBeenCalledWith(new Date(2025, 11, 31, 12).getTime());
  });

  it('closes without saving: from the button, from outside and from Android', async () => {
    const back = mockAndroidBack();
    const { onSalvar, onFechar } = await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByTestId('data-fundo'));
    await act(async () => {
      expect(back()).toBe(true);
    });

    expect(onFechar).toHaveBeenCalledTimes(3);
    expect(onSalvar).not.toHaveBeenCalled();
  });
});
