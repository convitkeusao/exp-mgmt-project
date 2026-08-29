import { Text, type TextProps } from 'react-native';

type Variant = 'title' | 'subtitle' | 'body' | 'caption' | 'mono';

const variantClassName: Record<Variant, string> = {
  title: 'font-poppins-semibold text-2xl text-black dark:text-white',
  subtitle:
    'font-poppins-medium text-base text-neutral-700 dark:text-neutral-300',
  body: 'font-lato-regular text-base text-black dark:text-white',
  caption: 'font-lato-regular text-xs text-neutral-500 dark:text-neutral-400',
  mono: 'font-mono-regular text-sm text-black dark:text-white',
};

type TypographyProps = TextProps & {
  variant?: Variant;
};

export function Typography({
  variant = 'body',
  className,
  ...props
}: TypographyProps) {
  const classes = className
    ? `${variantClassName[variant]} ${className}`
    : variantClassName[variant];

  return <Text className={classes} {...props} />;
}

export function Title(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="title" {...props} />;
}

export function Subtitle(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="subtitle" {...props} />;
}

export function Body(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="body" {...props} />;
}

export function Caption(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="caption" {...props} />;
}

export function Mono(props: Omit<TypographyProps, 'variant'>) {
  return <Typography variant="mono" {...props} />;
}
