type TwValue = string | number | false | null | undefined;

export const tw = (
  strings: TemplateStringsArray,
  ...values: TwValue[]
): string =>
  strings.raw
    .reduce((classNames, part, index) => {
      const value = values[index];
      return `${classNames}${part}${value === false || value == null ? '' : value}`;
    }, '')
    .trim()
    .replace(/\s+/g, ' ');
