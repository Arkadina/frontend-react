import { motion } from "motion/react";
import { MathJax } from "better-react-mathjax";
import { singleChoiceModel } from "@/constants/alternatives";
import { cn } from "@/lib/utils";
import type { Question } from "@/types";
import { isImageURL } from "@/utils/isImageURL";

export default function ExamViewQuestionAlternatives({ question }: { question: Question }) {
  return (
    <div className="flex flex-col gap-3 mt-4">
      {question.alternatives.map((alternative: any, index: number) => {
        const isImage = isImageURL(alternative);

        return (
          <div
            key={index}
            className={cn(
              "flex items-center gap-2 w-full p-3 rounded-xl text-left transition-all relative",
              "hover:bg-muted/50 hover:border-muted-foreground/40",
              "hover:ring-2 hover:ring-offset-1 hover:ring-primary/50 cursor-pointer",
            )}
          >
            <button
              className={cn(
                "flex items-center justify-center h-8 w-8 rounded-full border text-sm font-semibold transition-all duration-200 dark:border-none",
              )}
            >
              {singleChoiceModel[index]}
            </button>

            <div className="flex-1">
              {!isImage ? (
                <MathJax hideUntilTypeset="first">
                  <span className="text-base">{alternative}</span>
                </MathJax>
              ) : (
                <motion.img src={alternative} className="max-h-32 rounded-md object-contain" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
