import { fireEvent, screen } from '@testing-library/react-native';

import { paisPorId } from '@/data/paises';
import { renderWithProviders } from '@/testing/renderWithProviders';

import { ResultadoSheet } from './ResultadoSheet';

describe('ResultadoSheet', () => {
  it('shows the country drawn, with its continent and its facts', async () => {
    await renderWithProviders(
      <ResultadoSheet pais={paisPorId('JPN')!} onMarcar={jest.fn()} onSortearOutro={jest.fn()} />,
    );

    expect(screen.getByTestId('resultado-nome')).toHaveTextContent('JAPÃO');
    expect(screen.getByText('SEU PRÓXIMO PAÍS · ÁSIA')).toBeOnTheScreen();
    expect(screen.getByText('Tóquio')).toBeOnTheScreen();
    expect(screen.getByText(/milhões$/)).toBeOnTheScreen();
    expect(screen.getByText('IDIOMA')).toBeOnTheScreen();
    expect(screen.getByText('Japonês')).toBeOnTheScreen();
  });

  it('lists every language of a country with more than one', async () => {
    await renderWithProviders(
      <ResultadoSheet pais={paisPorId('ZAF')!} onMarcar={jest.fn()} onSortearOutro={jest.fn()} />,
    );

    expect(screen.getByText('IDIOMAS')).toBeOnTheScreen();
    expect(screen.getByText('Zulu, xhosa e africâner')).toBeOnTheScreen();
  });

  it('puts a dash where a fact is missing', async () => {
    const semDados = { ...paisPorId('JPN')!, capital: '', idiomas: [] };
    await renderWithProviders(
      <ResultadoSheet pais={semDados} onMarcar={jest.fn()} onSortearOutro={jest.fn()} />,
    );

    expect(screen.getAllByText('—')).toHaveLength(2);
  });

  it('marks the country or draws another from its two buttons', async () => {
    const onMarcar = jest.fn();
    const onSortearOutro = jest.fn();
    await renderWithProviders(
      <ResultadoSheet
        pais={paisPorId('JPN')!}
        onMarcar={onMarcar}
        onSortearOutro={onSortearOutro}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Marcar como visto' }));
    expect(onMarcar).toHaveBeenCalledTimes(1);
    expect(onSortearOutro).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Sortear outro' }));
    expect(onSortearOutro).toHaveBeenCalledTimes(1);
  });
});
