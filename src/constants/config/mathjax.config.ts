export const MATHJAX = {
  loader: { load: ["input/asciimath", "output/chtml"] },
  tex: {
    inlineMath: [["$", "$"]],
  },
  // Sem a varredura automática da página: cada <MathJax> já formata o próprio conteúdo.
  startup: { typeset: false },
};
