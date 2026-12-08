import { TableCell, mergeClasses } from "@fluentui/react-components";
import { useSheetStyles } from "./sheetStyles.js";

// One set: today's weight and rep goal, an optional note, and what was actually
// lifted once it is reported. No goal means a blank cell (never "none" or a dash).
export default function SetCell({ label, goal, did }) {
  const s = useSheetStyles();
  if (!goal) return <TableCell className={s.td} />;
  return (
    <TableCell className={mergeClasses(s.td, s.setCell)} data-l={label}>
      <div>
        <div className={s.set}>
          <span className={s.kg}>{goal.kg}<i className={s.unit}>kg</i></span>
          <span className={s.reps}>× {goal.reps}</span>
        </div>
        {goal.note && <span className={s.note}>{goal.note}</span>}
        {did && <span className={s.did}>Did {did}</span>}
      </div>
    </TableCell>
  );
}
