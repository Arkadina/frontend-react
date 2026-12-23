import "@/pages/questoes/components/edit/editor.styles.css";
import Image from "@tiptap/extension-image";
import Paragraph from "@tiptap/extension-paragraph";
import { Dropcursor } from "@tiptap/extensions";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { Extension } from "@tiptap/core";
import { Toolbar } from "@/pages/questoes/components/edit/Toolbar";
import DOMPurify from "dompurify";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import EditImageContainer from "@/pages/questoes/components/edit/EditImageContainer";
import type { Question } from "@/types";
import type { Dispatch } from "react";
import RefMark from "@/pages/questoes/components/edit/RefMark";
import { Check } from "lucide-react";
import NumberedLines from "@/pages/questoes/components/edit/NumberedLines";
import MergeParagraph from "@/pages/questoes/components/edit/MergeParagraph";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    numberedLines: {
      toggleNumberedLines: () => ReturnType;
    };
  }
}

const TextAlign = Extension.create({
  name: "textAlign",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => element.style.textAlign || null,
            renderHTML: (attributes) => (attributes.textAlign ? { style: `text-align: ${attributes.textAlign}` } : {}),
          },
        },
      },
    ];
  },
});

// Parágrafo que preserva o atributo "class" do HTML original.
const CustomParagraph = Paragraph.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: {
        default: null,
        parseHTML: (element) => element.getAttribute("class"),
        renderHTML: (attributes) => (attributes.class ? { class: attributes.class } : {}),
      },
    };
  },
});

export default function EditContentQuestion({
  content,
  question,
  setIsEditing,
}: {
  content: string | Promise<string>;
  question: Question;
  setIsEditing: Dispatch<React.SetStateAction<boolean>>;
  isEditing: boolean;
}) {
  const supabase = createClient();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        paragraph: false,
      }),
      Underline,
      TextAlign,
      CustomParagraph,
      Image,
      Dropcursor,
      TableKit,
      RefMark,
      NumberedLines,
      MergeParagraph,
    ],
    content,
    immediatelyRender: true,
    editorProps: {
      attributes: {
        class: "prose max-w-none min-h-[260px] p-4 focus:outline-none tiptap",
      },
    },
  });

  const handleSave = async () => {
    const purifiedHTML = DOMPurify.sanitize(editor.getHTML());

    await supabase
      .from("questions")
      .update({
        content: purifiedHTML,
      })
      .eq("id", question.id);
  };

  if (!editor) return null;

  return (
    <div className="rounded-xl bg-card p-5">
      <div className="mb-2 flex items-center gap-2">
        <span
          aria-label={`Número da questão ${question.exam_question_number}`}
          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-foreground/85 border border-border"
        >
          Exam questino number Nº {question.exam_question_number}
        </span>
        <span
          aria-label={`Número da questão ${question.exam_question_number}`}
          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-foreground/85 border border-border"
        >
          ID {question.id}
        </span>
      </div>
      <div className="flex items-center justify-between pb-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Enunciado</h2>
            <p className="text-xs text-muted-foreground">Edite o conteúdo da questão</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setIsEditing(false)}>
            Cancelar
          </Button>

          <Button size="sm" onClick={handleSave} className="gap-2">
            <Check size={15} />
            Salvar
          </Button>
        </div>
      </div>

      <div className="divide-y divide-border">
        <div className="pb-4">
          <Toolbar editor={editor} />
          <div className="mt-3 rounded-lg bg-muted/50 transition focus-within:bg-card focus-within:ring-1 focus-within:ring-border">
            <EditorContent editor={editor} />
          </div>
        </div>

        <div className="pt-4">
          <p className="mb-3 text-xs font-medium text-foreground/75">Imagens da questão</p>
          <EditImageContainer id={question.id} />
        </div>
      </div>
    </div>
  );
}
