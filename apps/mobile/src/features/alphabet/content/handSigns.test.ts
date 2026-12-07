import { findHandSign } from './handSigns';

describe('handSigns', () => {
  it('shows 10 in two parts, ending in the 0 handshape', () => {
    const ten = findHandSign('number-10');
    const zero = findHandSign('number-0');

    expect(ten?.images).toHaveLength(2);
    expect(ten?.images[1]).toEqual({ ...zero?.images[0], alt: expect.any(String) });
    expect(ten?.images.map((image) => image.alt)).toEqual([
      'Configuração de mão do número 10, parte 1 de 2',
      'Configuração de mão do número 10, parte 2 de 2',
    ]);
  });

  it('keeps a single picture for a sign without parts', () => {
    expect(findHandSign('letter-A')?.images).toHaveLength(1);
  });
});
