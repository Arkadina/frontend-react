import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** Tempo até a próxima atualização do ranking. Ao zerar, chama onDone. */
export default function UpdateCountdown({ target, onDone }: { target: number; onDone: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  const done = seconds === 0;

  useEffect(() => {
    if (done) {
      onDone();
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [done, onDone]);

  return (
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground" role="timer">
      <Clock className="size-4" aria-hidden />
      Atualiza em
      <span className="font-semibold tabular-nums text-foreground">
        {twoDigits(Math.floor(seconds / 60))}:{twoDigits(seconds % 60)}
      </span>
    </p>
  );
}
