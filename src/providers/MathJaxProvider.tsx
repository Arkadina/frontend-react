import { MathJaxContext } from "better-react-mathjax";

import { MATHJAX } from "@/constants/config/mathjax.config";

export function MathJaxProvider({ children }: { children: React.ReactNode }) {
  return <MathJaxContext config={MATHJAX}>{children}</MathJaxContext>;
}
