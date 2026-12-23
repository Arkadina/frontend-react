import { Extension } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    mergeIntoOneParagraph: {
      mergeIntoOneParagraph: () => ReturnType;
    };
  }
}

const MergeIntoOneParagraph = Extension.create({
  name: "mergeIntoOneParagraph",

  addCommands() {
    return {
      mergeIntoOneParagraph:
        () =>
        ({ state, dispatch }) => {
          const { from, to } = state.selection;
          const { doc, schema } = state;

          const paragraphs: {
            pos: number;
            node: any;
          }[] = [];

          doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === "paragraph") {
              paragraphs.push({ pos, node });
            }
          });

          if (paragraphs.length < 2) {
            return false;
          }

          const first = paragraphs[0];
          const last = paragraphs[paragraphs.length - 1];

          const content: any[] = [];

          paragraphs.forEach((paragraph, index) => {
            paragraph.node.content.forEach((child: any) => {
              content.push(child);
            });

            // Mantém a quebra visual entre os antigos parágrafos
            if (index < paragraphs.length - 1) {
              content.push(schema.nodes.hardBreak.create());
            }
          });

          const newParagraph = schema.nodes.paragraph.create(first.node.attrs, content);

          const tr = state.tr.replaceWith(first.pos, last.pos + last.node.nodeSize, newParagraph);

          dispatch?.(tr);

          return true;
        },
    };
  },
});

export default MergeIntoOneParagraph;
