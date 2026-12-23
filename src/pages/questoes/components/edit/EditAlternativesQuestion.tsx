import { singleChoiceModel } from "@/constants/alternatives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Question } from "@/types";
import { isImageURL } from "@/utils/isImageURL";
import { createClient } from "@/utils/supabase/client";
import { useState } from "react";
import { Check, Image } from "lucide-react";
import { toast } from "sonner";

function EditAlternativesQuestion({ question }: { question: Question }) {
  const [alternativesFields, setAlternativesFields] = useState(question.alternatives);

  const supabase = createClient();

  const handleSave = async () => {
    const { error } = await supabase
      .from("questions")
      .update({
        alternatives: alternativesFields,
      })
      .eq("id", question.id);

    if (error) {
      toast.error("Não foi possível salvar as propriedades da questão.");
      return;
    }

    toast.success("Alternativas da questão foram salvas com sucesso!");
  };

  const handleOnChange = (value: string, index: number) => {
    setAlternativesFields((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  return (
    <div className="space-y-5 rounded-xl bg-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Alternativas</h2>
          <p className="text-xs text-muted-foreground">Edite as opções da questão</p>
        </div>

        <Button size="sm" onClick={handleSave} className="gap-2">
          <Check size={15} />
          Salvar
        </Button>
      </div>

      <div className="divide-y divide-border">
        {alternativesFields.map((alternative, index) => {
          const isImage = isImageURL(alternative);

          return (
            <div key={index} className="flex gap-4 py-4 first:pt-0 last:pb-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground/85">
                {singleChoiceModel[index]}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/75">Alternativa {singleChoiceModel[index]}</span>

                  {isImage && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Image size={13} />
                      Imagem
                    </span>
                  )}
                </div>

                <Textarea
                  value={alternative}
                  onChange={(e) => handleOnChange(e.target.value, index)}
                  className="min-h-[90px] resize-none border-border bg-muted/50 text-sm focus:bg-card"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default EditAlternativesQuestion;
