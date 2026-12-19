import Svg, { Path } from 'react-native-svg';

import shapes from '@/data/continent-shapes.json';
import type { ContinenteId } from '@/domain/paises';

type Props = { id: ContinenteId; color: string; size?: number };

/** The silhouette of a continent, drawn from the outlines the globe uses (`pnpm world`). */
export function ContinenteIcon({ id, color, size = 22 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      {/* The stroke fattens the shape a little, so thin coasts survive at this size. */}
      <Path d={shapes[id]} fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}
