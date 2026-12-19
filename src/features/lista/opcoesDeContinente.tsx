import { Globe } from 'lucide-react-native';

import { CONTINENTES, TODOS } from '@/domain/paises';
import type { Filtro } from '@/domain/paises';
import type { MenuOption } from '@/ui/Menu';

import { ContinenteIcon } from './ContinenteIcon';

/** The continent menu, the same in the list and on the first screen: every continent, then each. */
export const OPCOES_DE_CONTINENTE: readonly MenuOption<Filtro>[] = [
  { id: 'todos', label: TODOS.nome, icon: (color) => <Globe size={20} color={color} /> },
  ...CONTINENTES.map((continente) => ({
    id: continente.id,
    label: continente.nome,
    icon: (color: string) => <ContinenteIcon id={continente.id} color={color} />,
  })),
];
