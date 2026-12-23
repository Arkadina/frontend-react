/**
 * Base dos botões do menu. Recolhido, o botão vira um quadrado de 40px com o mesmo recuo à esquerda,
 * então o ícone não sai do lugar durante a animação: o texto só some e é cortado.
 */
export const SIDEBAR_BUTTON_CLASS =
  "h-10 gap-3 rounded-lg px-[11px] font-medium text-muted-foreground transition-[width,height,padding,color,background-color,box-shadow] duration-200 hover:text-foreground group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:px-[11px]! [&_svg]:size-[18px]";

/** Texto que some quando o menu é recolhido (continua disponível para leitores de tela). */
export const SIDEBAR_TEXT_CLASS =
  "whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0";
