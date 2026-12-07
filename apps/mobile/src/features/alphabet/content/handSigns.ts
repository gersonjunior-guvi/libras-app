import type { SignImage } from '@libras/contracts';

import type { BundledSignImage } from '@/shared/ui';

import letterA from '../../../../assets/images/hand-signs/letter-a.webp';
import letterB from '../../../../assets/images/hand-signs/letter-b.webp';
import letterC from '../../../../assets/images/hand-signs/letter-c.webp';
import letterD from '../../../../assets/images/hand-signs/letter-d.webp';
import letterE from '../../../../assets/images/hand-signs/letter-e.webp';
import letterF from '../../../../assets/images/hand-signs/letter-f.webp';
import letterG from '../../../../assets/images/hand-signs/letter-g.webp';
import letterH from '../../../../assets/images/hand-signs/letter-h.webp';
import letterI from '../../../../assets/images/hand-signs/letter-i.webp';
import letterJ from '../../../../assets/images/hand-signs/letter-j.webp';
import letterK from '../../../../assets/images/hand-signs/letter-k.webp';
import letterL from '../../../../assets/images/hand-signs/letter-l.webp';
import letterM from '../../../../assets/images/hand-signs/letter-m.webp';
import letterN from '../../../../assets/images/hand-signs/letter-n.webp';
import letterO from '../../../../assets/images/hand-signs/letter-o.webp';
import letterP from '../../../../assets/images/hand-signs/letter-p.webp';
import letterQ from '../../../../assets/images/hand-signs/letter-q.webp';
import letterR from '../../../../assets/images/hand-signs/letter-r.webp';
import letterS from '../../../../assets/images/hand-signs/letter-s.webp';
import letterT from '../../../../assets/images/hand-signs/letter-t.webp';
import letterU from '../../../../assets/images/hand-signs/letter-u.webp';
import letterV from '../../../../assets/images/hand-signs/letter-v.webp';
import letterW from '../../../../assets/images/hand-signs/letter-w.webp';
import letterX from '../../../../assets/images/hand-signs/letter-x.webp';
import letterY from '../../../../assets/images/hand-signs/letter-y.webp';
import letterZ from '../../../../assets/images/hand-signs/letter-z.webp';
import number0 from '../../../../assets/images/hand-signs/number-0.webp';
import number1 from '../../../../assets/images/hand-signs/number-1.webp';
import number10 from '../../../../assets/images/hand-signs/number-10.webp';
import number2 from '../../../../assets/images/hand-signs/number-2.webp';
import number3 from '../../../../assets/images/hand-signs/number-3.webp';
import number4 from '../../../../assets/images/hand-signs/number-4.webp';
import number5 from '../../../../assets/images/hand-signs/number-5.webp';
import number6 from '../../../../assets/images/hand-signs/number-6.webp';
import number7 from '../../../../assets/images/hand-signs/number-7.webp';
import number8 from '../../../../assets/images/hand-signs/number-8.webp';
import number9 from '../../../../assets/images/hand-signs/number-9.webp';

export type HandSignKind = 'letter' | 'number';

export type HandSign = {
  id: string;
  kind: HandSignKind;
  /** What the tile shows: "A", "7", "10". */
  label: string;
  /** In order: a sign that changes handshape has one picture per part. The tile shows the first. */
  images: readonly [HandSignImage, ...HandSignImage[]];
  /** How to perform the sign, shown below the pictures. */
  description: string;
};

type HandSignImage = SignImage | BundledSignImage;

// The pictures drawn so far, bundled with the app and keyed by sign id. Metro only bundles
// files imported by a literal path, so each one has its own import. A sign in parts lists
// one picture per part, in order.
const bundledPictures: Readonly<Record<string, number | [number, number]>> = {
  'letter-A': letterA,
  'letter-B': letterB,
  'letter-C': letterC,
  'letter-D': letterD,
  'letter-E': letterE,
  'letter-F': letterF,
  'letter-G': letterG,
  'letter-H': letterH,
  'letter-I': letterI,
  'letter-J': letterJ,
  'letter-K': letterK,
  'letter-L': letterL,
  'letter-M': letterM,
  'letter-N': letterN,
  'letter-O': letterO,
  'letter-P': letterP,
  'letter-Q': letterQ,
  'letter-R': letterR,
  'letter-S': letterS,
  'letter-T': letterT,
  'letter-U': letterU,
  'letter-V': letterV,
  'letter-W': letterW,
  'letter-X': letterX,
  'letter-Y': letterY,
  'letter-Z': letterZ,
  'number-0': number0,
  'number-1': number1,
  'number-2': number2,
  'number-3': number3,
  'number-4': number4,
  'number-5': number5,
  'number-6': number6,
  'number-7': number7,
  'number-8': number8,
  'number-9': number9,
  // Thumb up, then the hand closes into the 0 handshape, so its second part is the 0 picture.
  'number-10': [number10, number0],
};

// A sign without a picture yet points at `.invalid`, which never resolves (RFC 2606), so the
// image fails on purpose and SignImage shows its placeholder.
function handSignImages(id: string, alt: string): HandSign['images'] {
  const source = bundledPictures[id];
  if (source === undefined) {
    return [{ url: `https://placeholder.invalid/hand-signs/${id.toLowerCase()}.png`, alt }];
  }
  if (!Array.isArray(source)) return [{ source, alt }];
  return [
    { source: source[0], alt: `${alt}, parte 1 de 2` },
    { source: source[1], alt: `${alt}, parte 2 de 2` },
  ];
}

// Provisional: the same text for every letter until a Libras specialist writes each one.
const letterDescription = 'Mão na altura do ombro, palma voltada para quem conversa com você.';

export const letters: readonly HandSign[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  .split('')
  .map((letter) => ({
    id: `letter-${letter}`,
    kind: 'letter',
    label: letter,
    images: handSignImages(`letter-${letter}`, `Configuração de mão da letra ${letter}`),
    description: letterDescription,
  }));

const numberDescriptions = [
  'Com a mão direita, curve os quatro dedos até as pontas tocarem a ponta do polegar, formando um círculo. A palma fica de lado, voltada para o centro do corpo. É a mesma configuração da letra O. O sinal fica parado, sem movimento.',
  'Indicador estendido, demais dedos fechados. Palma para o interlocutor.',
  'Indicador e médio estendidos, em V. Palma para o interlocutor.',
  'Indicador, médio e anelar estendidos. Palma para o interlocutor.',
  'Quatro dedos estendidos, polegar dobrado sobre a palma.',
  'Indicador e médio levantados e curvados nas pontas, como ganchos; anelar e mínimo fechados, presos pelo polegar. Palma para o interlocutor.',
  'Mão de lado, com o polegar estendido para cima e os outros dedos curvados, formando um círculo.',
  'Dorso da mão voltado para o interlocutor, indicador apontando para baixo e polegar estendido para o lado; demais dedos fechados.',
  'Mão fechada, com o polegar dobrado à frente, por cima dos dedos. Palma para o interlocutor.',
  'Mão de lado, com os dedos curvados e a ponta do indicador encostada na ponta do polegar, formando um pequeno círculo.',
  'Comece com a mão direita fechada e o polegar esticado para cima, com a palma de lado. Sem mudar o lugar da mão, à frente do ombro direito, abra os dedos e curve-os até tocarem a ponta do polegar, formando um círculo, como a letra O.',
] as const;

export const numbers: readonly HandSign[] = numberDescriptions.map((description, value) => ({
  id: `number-${value}`,
  kind: 'number',
  label: String(value),
  images: handSignImages(`number-${value}`, `Configuração de mão do número ${value}`),
  description,
}));

export function findHandSign(id: string): HandSign | undefined {
  return [...letters, ...numbers].find((sign) => sign.id === id);
}
