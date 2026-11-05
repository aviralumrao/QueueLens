import { addDays, titleCase } from '../format.js';

export function StatusBadge({ status }) {
  return (
    <span className={`status ${status.toLowerCase()}`}>
      <i />
      <span>{titleCase(status)}</span>
    </span>
  );
}

export function Notice({ notice }) {
  if (!notice) return null;
  return (
    <p className={`notice ${notice.type === 'ok' ? 'ok' : 'err'}`} role={notice.type === 'ok' ? 'status' : 'alert'}>
      {notice.text}
    </p>
  );
}

export function Loading({ error }) {
  if (error) return <p className="notice err" role="alert">{error}</p>;
  return <p className="loading">Loading</p>;
}

export function DayNav({ date, onChange }) {
  return (
    <div className="day-nav">
      <button type="button" className="btn ghost small" onClick={() => onChange(addDays(date, -1))}>Previous day</button>
      <div>
        <label className="sr" htmlFor="date">Choose a date</label>
        <input id="date" type="date" value={date} onChange={(e) => e.target.value && onChange(e.target.value)} />
      </div>
      <button type="button" className="btn ghost small" onClick={() => onChange(addDays(date, 1))}>Next day</button>
    </div>
  );
}
