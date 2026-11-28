import type { Schedule } from "../../shared/types";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Props {
  schedule: Schedule;
  onChange: (schedule: Schedule) => void;
}

export function ScheduleForm({ schedule, onChange }: Props) {
  const update = (patch: Partial<Schedule>) =>
    onChange({ ...schedule, ...patch });

  const handleDayToggle = (day: number) => {
    const days = schedule.days.includes(day)
      ? schedule.days.filter((d) => d !== day)
      : [...schedule.days, day].sort();
    update({ days });
  };

  return (
    <>
      <div className="toggle-row">
        <div>
          <div className="toggle-label">Enable blocking schedule</div>
          <div className="toggle-sublabel">
            Sites will only be blocked during the window below.
          </div>
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={schedule.enabled}
            onChange={(e) => update({ enabled: e.target.checked })}
          />
          <span className="toggle-track" />
        </label>
      </div>

      <div className={schedule.enabled ? undefined : "schedule-disabled"}>
        <div className="time-row">
          <label>From</label>
          <input
            className="time-input"
            type="time"
            value={`${String(schedule.startHour).padStart(2, "0")}:${String(schedule.startMinute).padStart(2, "0")}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              update({ startHour: h, startMinute: m });
            }}
          />
          <span className="time-sep">to</span>
          <input
            className="time-input"
            type="time"
            value={`${String(schedule.endHour).padStart(2, "0")}:${String(schedule.endMinute).padStart(2, "0")}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              update({ endHour: h, endMinute: m });
            }}
          />
        </div>

        <div className="days-row">
          {DAY_LABELS.map((label, i) => (
            <label key={i} className="day-chip">
              <input
                type="checkbox"
                checked={schedule.days.includes(i)}
                onChange={() => handleDayToggle(i)}
              />
              <span className="day-chip-label">{label}</span>
            </label>
          ))}
        </div>
      </div>
    </>
  );
}
