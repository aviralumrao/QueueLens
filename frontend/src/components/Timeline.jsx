export function HourLabels({ startHour, endHour }) {
  const span = endHour - startHour;
  const hours = [];
  for (let h = startHour; h <= endHour; h += 2) hours.push(h);
  return (
    <div className="hours" aria-hidden="true">
      {hours.map((h) => (
        <span key={h} style={{ left: `${((h - startHour) * 100) / span}%` }}>{h}:00</span>
      ))}
    </div>
  );
}

export function Track({ blocks = [], nowPercent, tall = false }) {
  return (
    <div className={`strip-track${tall ? ' tall' : ''}`}>
      {blocks.map((b, i) => (
        <span
          key={i}
          className={`block${b.mine ? ' mine' : ''}${b.pending ? ' pending' : ''}`}
          style={{ left: `${b.left}%`, width: `${b.width}%` }}
          title={b.description}
        />
      ))}
      {nowPercent != null && <span className="now" style={{ left: `${nowPercent}%` }} title="Now" />}
    </div>
  );
}

export function Legend() {
  return (
    <div className="legend">
      <span><i className="swatch mine" />Your booking</span>
      <span><i className="swatch" />Booked by someone else</span>
      <span><i className="swatch pending" />Awaiting approval</span>
    </div>
  );
}
