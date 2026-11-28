import { joinAt, splitAt } from "../lib/interviews";

/**
 * "Haastattelun ajankohta": an optional day and time for the next interview (one per application). The time can wait
 * until it is known; clearing the day removes the interview from Tulevat haastattelut.
 */
export function InterviewField({
  id,
  value,
  min,
  onChange,
  dateRef,
}: {
  id: string;
  value: string;
  /** The earliest day to offer (the send date). */
  min?: string;
  onChange: (at: string) => void;
  dateRef?: React.Ref<HTMLInputElement>;
}) {
  const { date, time } = splitAt(value);
  return (
    <fieldset className="interview-at">
      <legend>Haastattelun ajankohta</legend>
      <div className="interview-row">
        <div className="field s">
          <label htmlFor={`${id}-date`}>Päivä</label>
          <input
            ref={dateRef}
            id={`${id}-date`}
            type="date"
            min={min}
            value={date}
            onChange={(e) => onChange(joinAt(e.target.value, time))}
          />
        </div>
        <div className="field s">
          <label htmlFor={`${id}-time`}>Kellonaika</label>
          <input
            id={`${id}-time`}
            type="time"
            step={300}
            disabled={!date}
            value={time}
            onChange={(e) => onChange(joinAt(date, e.target.value))}
          />
        </div>
        {date && (
          <button type="button" className="linkbtn" onClick={() => onChange("")}>
            Tyhjennä
          </button>
        )}
      </div>
      <span className="hint">Vapaaehtoinen. Näkyy Tänään-näkymässä kohdassa Tulevat haastattelut.</span>
    </fieldset>
  );
}
