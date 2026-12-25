import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "motion/react";

import LevelBadge from "@/components/shared/LevelBadge";
import { Button } from "@/components/ui/button";
import { useLevelUp } from "@/stores/levelUp";
import { LEVEL_TIERS, levelColor } from "@/utils/levels";

/** Quando a insígnia antiga estoura e a nova aparece, em segundos. */
const REVEAL = 0.9;

/** Partículas em volta da insígnia: posições fixas, espalhadas em dois anéis. */
const PARTICLES = Array.from({ length: 36 }, (_, i) => {
  const angle = (i / 36) * Math.PI * 2;
  const distance = i % 2 ? 190 : 270;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: 6 + (i % 3) * 3,
    color: levelColor(LEVEL_TIERS[i % LEVEL_TIERS.length].from),
    delay: REVEAL + (i % 4) * 0.04,
  };
});

function Celebration({ from, to }: { from: number; to: number }) {
  const reduceMotion = useReducedMotion();
  const color = levelColor(to);
  const textDelay = reduceMotion ? 0 : REVEAL + 0.35;

  return (
    <>
      <div className="relative grid size-48 place-items-center" aria-hidden>
        {!reduceMotion && (
          <>
            {/* Raios girando ao fundo */}
            <motion.div
              className="absolute size-[640px] rounded-full"
              style={{
                background: `repeating-conic-gradient(${color} 0deg 10deg, transparent 10deg 30deg)`,
                maskImage: "radial-gradient(circle, black 10%, transparent 68%)",
              }}
              initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
              animate={{ opacity: 0.45, scale: 1, rotate: 360 }}
              transition={{
                opacity: { delay: REVEAL, duration: 0.5 },
                scale: { delay: REVEAL, duration: 0.6, ease: "easeOut" },
                rotate: { duration: 40, ease: "linear", repeat: Infinity },
              }}
            />
            {/* Onda de choque */}
            <motion.div
              className="absolute size-40 rounded-full border-4"
              style={{ borderColor: color }}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 4] }}
              transition={{ delay: REVEAL, duration: 0.9, ease: "easeOut" }}
            />
            {PARTICLES.map((particle, index) => (
              <motion.span
                key={index}
                className="absolute rounded-full"
                style={{ width: particle.size, height: particle.size, backgroundColor: particle.color }}
                initial={{ opacity: 0, x: 0, y: 0 }}
                animate={{ opacity: [0, 1, 1, 0], x: particle.x, y: [0, particle.y, particle.y + 60] }}
                transition={{ delay: particle.delay, duration: 1.5, ease: "easeOut" }}
              />
            ))}
            {/* Insígnia antiga: treme e estoura */}
            <motion.div
              className="absolute"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{
                opacity: [0, 1, 1, 0],
                scale: [0.6, 1, 1.1, 1.6],
                rotate: [0, 0, -8, 8, -8, 8, 0],
              }}
              transition={{ duration: REVEAL, times: [0, 0.3, 0.85, 1], rotate: { duration: REVEAL } }}
            >
              <LevelBadge level={from} className="size-32" />
            </motion.div>
          </>
        )}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.2 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: REVEAL, type: "spring", stiffness: 260, damping: 12, opacity: { delay: REVEAL, duration: 0.1 } }}
        >
          <LevelBadge level={to} className="size-44 drop-shadow-2xl" />
        </motion.div>
      </div>

      <motion.div
        className="relative mt-8 flex flex-col items-center"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: textDelay, duration: 0.4 }}
      >
        <Dialog.Title className="text-3xl font-bold tracking-tight sm:text-4xl">Nível {to}!</Dialog.Title>
        <Dialog.Description className="mt-2 max-w-sm text-base text-white/80">
          Você ganhou uma insígnia nova.
        </Dialog.Description>
        <Dialog.Close render={<Button size="lg" className="mt-8 px-8" />}>Continuar</Dialog.Close>
      </motion.div>
    </>
  );
}

/** Comemoração em tela cheia ao trocar de insígnia. Fecha no botão, com Esc ou clicando em qualquer lugar. */
export default function LevelUpOverlay() {
  const { open, from, to, close } = useLevelUp();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && close()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-sm transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          onClick={close}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white outline-none transition-opacity duration-300 data-ending-style:opacity-0"
        >
          {/* A chave reinicia a animação se outro nível chegar com a tela aberta. */}
          <Celebration key={to} from={from} to={to} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
