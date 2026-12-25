import { AppText } from './AppText';
import { NAME_SPACING, fitName } from './fitName';

type Props = {
  children: string;
  /** The room it has, and the size it takes when it is short. */
  width: number;
  size: number;
  testID?: string;
};

/**
 * A country's name in large capitals, in two lines at most and never broken inside a word. It
 * keeps its size when Android's text is larger: it already takes the room there is.
 */
export function BigName({ children, width, size, testID }: Props) {
  const name = children.toLocaleUpperCase('pt-BR');
  const fontSize = fitName(name, width, size);
  return (
    <AppText
      variant="display"
      allowFontScaling={false}
      style={{ fontSize, lineHeight: fontSize, letterSpacing: NAME_SPACING }}
      testID={testID}
    >
      {name}
    </AppText>
  );
}
