import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { PedidosProvider, usePedidos, type Pedido } from './PedidosProvider';

const wrapper = ({ children }: { children: ReactNode }) => (
  <PedidosProvider>{children}</PedidosProvider>
);

describe('PedidosProvider', () => {
  it('hands a request to whoever is listening', async () => {
    const { result } = await renderHook(() => usePedidos(), { wrapper });
    const ouvinte = jest.fn();
    await act(async () => {
      result.current.assinar(ouvinte);
    });

    const pedido: Pedido = { tipo: 'pais', id: 'JPN' };
    await act(async () => result.current.pedir(pedido));

    expect(ouvinte).toHaveBeenCalledWith(pedido);
  });

  it('keeps a request made before anybody listens, and hands it over once', async () => {
    const { result } = await renderHook(() => usePedidos(), { wrapper });
    const pedido: Pedido = { tipo: 'sorteio', filtro: 'europa' };
    await act(async () => result.current.pedir(pedido));

    const primeiro = jest.fn();
    const segundo = jest.fn();
    await act(async () => {
      result.current.assinar(primeiro);
      result.current.assinar(segundo);
    });

    expect(primeiro).toHaveBeenCalledWith(pedido);
    expect(primeiro).toHaveBeenCalledTimes(1);
    expect(segundo).not.toHaveBeenCalled();
  });

  it('keeps only the latest of the requests nobody heard', async () => {
    const { result } = await renderHook(() => usePedidos(), { wrapper });
    await act(async () => {
      result.current.pedir({ tipo: 'pais', id: 'JPN' });
      result.current.pedir({ tipo: 'pais', id: 'BRA' });
    });

    const ouvinte = jest.fn();
    await act(async () => {
      result.current.assinar(ouvinte);
    });

    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(ouvinte).toHaveBeenCalledWith({ tipo: 'pais', id: 'BRA' });
  });

  it('stops handing requests to a listener that left', async () => {
    const { result } = await renderHook(() => usePedidos(), { wrapper });
    const ouvinte = jest.fn();
    let sair = () => {};
    await act(async () => {
      sair = result.current.assinar(ouvinte);
    });

    await act(async () => {
      sair();
      result.current.pedir({ tipo: 'pais', id: 'JPN' });
    });

    expect(ouvinte).not.toHaveBeenCalled();
  });

  it('does not let a listener that left remove the one that came after it', async () => {
    const { result } = await renderHook(() => usePedidos(), { wrapper });
    const antigo = jest.fn();
    const novo = jest.fn();
    await act(async () => {
      const sairAntigo = result.current.assinar(antigo);
      result.current.assinar(novo);
      sairAntigo();
      result.current.pedir({ tipo: 'pais', id: 'JPN' });
    });

    expect(novo).toHaveBeenCalledTimes(1);
    expect(antigo).not.toHaveBeenCalled();
  });

  it('refuses to work outside its provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => usePedidos())).rejects.toThrow(
      'usePedidos must be used inside a PedidosProvider',
    );
  });
});
