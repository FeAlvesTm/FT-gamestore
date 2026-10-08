import * as Progress from "@radix-ui/react-progress";
import classes from "./ProgressBar.module.css";

interface ProgressBarProps {
  value: number; // Recebe o número de 0 a 100
}

export function ProgressBar({ value }: ProgressBarProps) {
  return (
    <Progress.Root className={classes.tracker} value={value}>
      <Progress.Indicator
        className={classes.indicator}
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </Progress.Root>
  );
}
