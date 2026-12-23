import { Mark, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    numberedLine: {
      toggleNumberedLines: () => ReturnType;
    };
  }
}

const NumberedLine = Mark.create({
  name: "numberedLine",

  inclusive: false,

  addAttributes() {
    return {
      number: {
        default: null,

        parseHTML: (element) => {
          const value = element.getAttribute("data-line-number");

          return value ? Number(value) : null;
        },

        renderHTML: (attributes) => {
          if (attributes.number == null) {
            return {};
          }

          return {
            "data-line-number": String(attributes.number),
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span.numbered-line",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(
        {
          class: "numbered-line",
        },
        HTMLAttributes,
      ),
      0,
    ];
  },

  addCommands() {
    return {
      toggleNumberedLines:
        () =>
        ({ state, dispatch }) => {
          const { from, to } = state.selection;

          if (from === to) {
            return false;
          }

          const paragraphLines: {
            from: number;
            to: number;
          }[] = [];

          /*
           * Encontra cada linha dentro dos <p>.
           *
           * Exemplo:
           *
           * texto 1<br>texto 2<br>texto 3
           *
           * vira:
           *
           * [texto 1]
           * [texto 2]
           * [texto 3]
           */
          state.doc.descendants((node, pos) => {
            if (node.type.name !== "paragraph") {
              return;
            }

            let lineStart = pos + 1;

            node.forEach((child, offset) => {
              const childPos = pos + 1 + offset;

              if (child.type.name === "hardBreak") {
                const lineEnd = childPos;

                /*
                 * Verifica se essa linha
                 * intersecta a seleção.
                 */
                if (lineStart < to && lineEnd > from) {
                  paragraphLines.push({
                    from: lineStart,
                    to: lineEnd,
                  });
                }

                // Próxima linha começa depois do <br>
                lineStart = childPos + child.nodeSize;
              }
            });

            /*
             * Última linha do parágrafo.
             */
            const lineEnd = pos + node.nodeSize - 1;

            if (lineStart < to && lineEnd > from) {
              paragraphLines.push({
                from: lineStart,
                to: lineEnd,
              });
            }
          });

          if (!paragraphLines.length) {
            return false;
          }

          /*
           * Verifica se as linhas selecionadas
           * já estão numeradas.
           */
          const allNumbered = paragraphLines.every(({ from, to }) => {
            let found = false;

            state.doc.nodesBetween(from, to, (node) => {
              if (node.marks?.some((mark) => mark.type.name === "numberedLine")) {
                found = true;
              }

              return !found;
            });

            return found;
          });

          if (!dispatch) {
            return true;
          }

          let tr = state.tr;

          /*
           * Se já está numerado:
           * remove a numeração das linhas selecionadas.
           */
          if (allNumbered) {
            paragraphLines
              .slice()
              .reverse()
              .forEach(({ from, to }) => {
                tr = tr.removeMark(from, to, this.type);
              });

            dispatch(tr);

            return true;
          }

          /*
           * Primeiro remove qualquer numeração
           * existente no documento.
           *
           * Assim a nova seleção sempre começa
           * em 1.
           */
          state.doc.descendants((node, pos) => {
            if (!node.isText) {
              return;
            }

            const hasNumberedMark = node.marks.some((mark) => mark.type.name === "numberedLine");

            if (!hasNumberedMark) {
              return;
            }

            tr = tr.removeMark(pos, pos + node.nodeSize, this.type);
          });

          /*
           * Aplica 1, 2, 3, 4...
           * às linhas selecionadas.
           */
          paragraphLines.forEach(({ from, to }, index) => {
            tr = tr.addMark(
              from,
              to,
              this.type.create({
                number: index + 1,
              }),
            );
          });

          dispatch(tr);

          return true;
        },
    };
  },
});

export default NumberedLine;
