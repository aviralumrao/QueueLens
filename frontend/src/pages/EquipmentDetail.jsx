import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../hooks.js';
import { longDay, shortDay, todayISO } from '../format.js';
import { DayNav, Loading, Notice } from '../components/Bits.jsx';
import { HourLabels, Legend, Track } from '../components/Timeline.jsx';
import { useBookingUpdates } from '../useBookingUpdates.js';

export default function EquipmentDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const date = params.get('date') || todayISO();

  const { data, error, loading, reload } = useLoad(
    () => Promise.all([api.equipmentById(id), api.schedule(date), api.upcomingBookings(id)]),
    [id, date]
  );
  useBookingUpdates((update) => {
    if (
      update.equipmentId === id
      && update.startTime.slice(0, 10) <= date
      && update.endTime.slice(0, 10) >= date
    ) {
      reload();
    }
  }, { schedule: true });

  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setFormError(null);
    if (end <= start) {
      setFormError('Start time must be before end time');
      return;
    }
    const [equipment, , bookings] = data;
    const requestedStart = new Date(`${date}T${start}:00`);
    const requestedEnd = new Date(`${date}T${end}:00`);
    const points = [
      { time: requestedStart, delta: 1 },
      { time: requestedEnd, delta: -1 },
    ];
    for (const booking of bookings) {
      const bookingStart = new Date(booking.startTime);
      const bookingEnd = new Date(booking.endTime);
      if (bookingStart < requestedEnd && bookingEnd > requestedStart) {
        points.push(
          { time: bookingStart > requestedStart ? bookingStart : requestedStart, delta: 1 },
          { time: bookingEnd < requestedEnd ? bookingEnd : requestedEnd, delta: -1 },
        );
      }
    }
    points.sort((a, b) => a.time - b.time || a.delta - b.delta);
    let concurrent = 0;
    for (const point of points) {
      concurrent += point.delta;
      if (concurrent > equipment.quantity) {
        setFormError(`Only ${equipment.quantity} ${equipment.quantity === 1 ? 'unit is' : 'units are'} available during part of that time.`);
        return;
      }
    }
    setBusy(true);
    try {
      await api.createBooking({ equipmentId: id, startTime: `${date}T${start}:00`, endTime: `${date}T${end}:00` });
      navigate('/bookings', { state: { success: 'Booking requested. An admin will approve it.' } });
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
      reload(); // the timeline may have changed since it was loaded
    }
  }

  if (!data) return <Loading error={loading ? null : error} />;
  const [equipment, schedule] = data;
  const blocks = schedule.blocks[id] || [];
  const off = equipment.status === 'MAINTENANCE';

  return (
    <>
      <Link className="back" to={`/equipment?date=${date}`}>All equipment</Link>
      <div className="page-head">
        <div>
          <h1>{equipment.name}</h1>
          <p className="sub">{equipment.category}</p>
        </div>
        <DayNav date={date} onChange={(d) => setParams({ date: d })} />
      </div>

      <div className="split">
        <section>
          <h2>{longDay(date)}</h2>
          <Legend />
          <div className="col-strip">
            <HourLabels startHour={schedule.startHour} endHour={schedule.endHour} />
            <Track blocks={blocks} nowPercent={schedule.nowPercent} tall />
          </div>

          <h3 style={{ marginTop: 28 }}>Taken on this day</h3>
          {blocks.length > 0 ? (
            <ul className="taken">
              {blocks.map((b, i) => (
                <li key={i}>
                  <span>{b.label}</span>
                  <span className={`tag${b.mine ? ' mine' : ''}`}>
                    {(b.mine ? 'Yours' : 'Booked') + (b.pending ? ', awaiting approval' : '')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Nothing is booked yet. The whole day is free.</p>
          )}
          <p className="hint">
            The timeline shows {schedule.startHour}:00 to {schedule.endHour}:00. A booking can start right when another one ends.
          </p>
        </section>

        <aside className="panel">
          <h2>Request a booking</h2>
          {off ? (
            <p className="maint">This equipment is under maintenance and can't be booked right now.</p>
          ) : (
            <form onSubmit={submit}>
              <Notice notice={formError && { type: 'err', text: formError }} />
              <div className="field">
                <label>Date</label>
                <p className="value">{shortDay(date)}</p>
                <p className="hint">Change the date above the timeline to book another day.</p>
              </div>
              <div className="two">
                <div className="field">
                  <label htmlFor="start">Start</label>
                  <input id="start" type="time" step="900" required value={start} onChange={(e) => setStart(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="end">End</label>
                  <input id="end" type="time" step="900" required value={end} onChange={(e) => setEnd(e.target.value)} />
                </div>
              </div>
              <button className="btn" type="submit" disabled={busy}>{busy ? 'Requesting' : 'Request booking'}</button>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
