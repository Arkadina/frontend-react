import { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Image as ImageIcon,
  Underline as UnderlineIcon,
  ListOrdered,
  Pilcrow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type ToolbarProps = {
  editor: Editor;
};

export function Toolbar({ editor }: ToolbarProps) {
  if (!editor) return null;

  const buttonBase = "flex items-center justify-center rounded-md p-2 text-sm transition-colors";
  const active = "bg-primary-soft text-primary-soft-foreground";
  const inactive = "text-foreground/75 hover:bg-muted";

  return (
    <div className="flex gap-1 rounded-md border bg-muted/50 p-2">
      {/* Bold */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={cn(buttonBase, editor.isActive("bold") ? active : inactive)}
        title="Negrito"
      >
        <Bold className="h-4 w-4" />
      </button>

      {/* Italic */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={cn(buttonBase, editor.isActive("italic") ? active : inactive)}
        title="Itálico"
      >
        <Italic className="h-4 w-4" />
      </button>

      {/* Underline */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        disabled={!editor.can().chain().focus().toggleUnderline().run()}
        className={cn(buttonBase, editor.isActive("underline") ? active : inactive)}
        title="Sublinhado"
      >
        <UnderlineIcon className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => editor.chain().focus().toggleRef().run()}
        disabled={!editor.can().chain().focus().toggleRef().run()}
        className={cn(buttonBase, editor.isActive("ref") ? active : inactive, "px-2.5 font-semibold")}
        title="Referência"
      >
        Ref
      </button>

      {/* Divider */}
      <div className="mx-1 w-px bg-border" />

      {/* Text alignment */}
      {(
        [
          ["left", AlignLeft, "Alinhar à esquerda"],
          ["center", AlignCenter, "Centralizar"],
          ["right", AlignRight, "Alinhar à direita"],
          ["justify", AlignJustify, "Justificar"],
        ] as const
      ).map(([alignment, Icon, title]) => {
        const isActive =
          editor.isActive("paragraph", { textAlign: alignment }) ||
          editor.isActive("heading", { textAlign: alignment });

        return (
          <button
            key={alignment}
            type="button"
            onClick={() => {
              const nodeType = editor.state.selection.$from.parent.type.name;

              if (nodeType === "paragraph" || nodeType === "heading") {
                editor.chain().focus().updateAttributes(nodeType, { textAlign: alignment }).run();
              }
            }}
            className={cn(buttonBase, isActive ? active : inactive)}
            title={title}
            aria-label={title}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}

      <div className="mx-1 w-px bg-border" />

      {/* Image */}
      <button
        type="button"
        onClick={() => {
          const url = prompt("URL da imagem");
          if (!url) return;
          editor.chain().focus().setImage({ src: url }).run();
        }}
        className={cn(buttonBase, inactive)}
        title="Inserir imagem"
      >
        <ImageIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleNumberedLines().run()}
        className={cn(buttonBase, inactive)}
        title="Numerar linhas selecionadas"
      >
        <ListOrdered className="h-4 w-4" />
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Juntar em um parágrafo"
        onClick={() => editor.chain().focus().mergeIntoOneParagraph().run()}
      >
        <Pilcrow className="h-4 w-4" />
      </Button>
    </div>
  );
}
