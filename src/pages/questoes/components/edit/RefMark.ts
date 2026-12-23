import { Mark, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    ref: {
      setRef: () => ReturnType;
      toggleRef: () => ReturnType;
      unsetRef: () => ReturnType;
    };
  }
}

const RefMark = Mark.create({
  name: "ref",

  parseHTML() {
    return [{ tag: "span.ref" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { class: "ref" }), 0];
  },

  addCommands() {
    return {
      setRef:
        () =>
        ({ commands }) =>
          commands.setMark(this.name),
      toggleRef:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
      unsetRef:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});

export default RefMark;
