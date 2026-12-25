const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "3 de novembro de 2026". */
export function formatarDataLonga(quando: number): string {
  const data = new Date(quando);
  return `${data.getDate()} de ${MESES[data.getMonth()]} de ${data.getFullYear()}`;
}

/** "3 de novembro", the month going from 0 to 11. */
export function formatarDiaEMes(dia: number, mes: number): string {
  return `${dia} de ${MESES[mes]}`;
}

/** "novembro de 2026". */
export function formatarMes(ano: number, mes: number): string {
  return `${MESES[mes]} de ${ano}`;
}

/** "3 nov", with the year when it is not the one of `hoje`: "3 nov 2025". */
export function formatarDataCurta(quando: number, hoje: number = Date.now()): string {
  const data = new Date(quando);
  const curta = `${data.getDate()} ${MESES[data.getMonth()]!.slice(0, 3)}`;
  return data.getFullYear() === new Date(hoje).getFullYear()
    ? curta
    : `${curta} ${data.getFullYear()}`;
}

const umaCasa = (valor: number) => {
  const arredondado = Math.round(valor * 10) / 10;
  return arredondado >= 10 || Number.isInteger(arredondado)
    ? String(Math.round(arredondado))
    : String(arredondado).replace('.', ',');
};

/** "124 milhões", "1,4 bilhão", "825 mil", "640 habitantes". */
export function formatarPopulacao(habitantes: number): string {
  if (habitantes >= 1_000_000_000) {
    const valor = umaCasa(habitantes / 1_000_000_000);
    return `${valor} ${valor === '1' || valor.startsWith('1,') ? 'bilhão' : 'bilhões'}`;
  }
  if (habitantes >= 1_000_000) {
    const valor = umaCasa(habitantes / 1_000_000);
    return `${valor} ${valor === '1' || valor.startsWith('1,') ? 'milhão' : 'milhões'}`;
  }
  if (habitantes >= 1_000) return `${Math.round(habitantes / 1_000)} mil`;
  return `${habitantes} habitantes`;
}

/** "Malgaxe e francês": at most three, the first one with a capital letter. */
export function formatarIdiomas(idiomas: readonly string[]): string {
  const lista = idiomas.slice(0, 3);
  if (lista.length === 0) return '';
  const texto =
    lista.length === 1
      ? lista[0]!
      : `${lista.slice(0, -1).join(', ')} e ${lista[lista.length - 1]}`;
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

/** Names that take a plural verb: "Filipinas entraram nos vistos". */
const PLURAL =
  /^(Ilhas|Países|Estados|Emirados|Bahamas|Bermudas|Comores|Filipinas|Maldivas|Seicheles)( |$)/;

/** What the notice says after a mark ("Japão entrou nos vistos") or an unmark. */
export function descreverMarcacao(nome: string, visto: boolean): string {
  const plural = PLURAL.test(nome);
  if (visto) return `${nome} ${plural ? 'entraram' : 'entrou'} nos vistos`;
  return `${nome} ${plural ? 'saíram' : 'saiu'} dos vistos`;
}

/** What the notice says when the next country is put aside: "Japão voltou para o sorteio". */
export function descreverDispensa(nome: string): string {
  return `${nome} ${PLURAL.test(nome) ? 'voltaram' : 'voltou'} para o sorteio`;
}

/** "1 país", "23 países". */
export function contarPaises(quantos: number): string {
  return quantos === 1 ? '1 país' : `${quantos} países`;
}
