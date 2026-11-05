import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../hooks.js';
import { range } from '../format.js';
import { Loading, Notice, StatusBadge } from '../components/Bits.jsx';
import { useBookingUpdates } from '../useBookingUpdates.js';

export default function MyBookings() {
  const location = useLocation();
  const { data, error, loading, reload } = useLoad(() => api.myBookings(), []);
  const [notice, setNotice] = useState(
    location.state?.success ? { type: 'ok', text: location.state.success } : null
  );
  const connected = useBookingUpdates(() => reload(), { personal: true });

  async function cancel(id) {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await api.cancel(id);
      setNotice({ type: 'ok', text: 'Booking cancelled.' });
    } catch (err) {
      setNotice({ type: 'err', text: err.message });
    }
    reload();
  }

  if (!data) return <><h1>My bookings</h1><Loading error={loading ? null : error} /></>;

  const now = new Date();
  const isUpcoming = (b) => (b.status === 'PENDING' || b.status === 'APPROVED') && new Date(b.endTime) > now;
  const upcoming = data.filter(isUpcoming).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const past = data.filter((b) => !isUpcoming(b));

  return (
    <>
      <h1>My bookings</h1>
      <p className={`realtime-status${connected ? ' connected' : ''}`} role="status">
        <span /> {connected ? 'Live updates on' : 'Connecting to live updates'}
      </p>
      <Notice notice={notice} />

      <section className="section">
        <h2>Upcoming</h2>
        {upcoming.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Equipment</th><th>When</th><th>Status</th><th /></tr></thead>
              <tbody>
                {upcoming.map((b) => (
                  <tr key={b.id}>
                    <td>{b.equipmentName}</td>
                    <td>{range(b.startTime, b.endTime)}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td className="actions">
                      <button className="btn danger small" onClick={() => cancel(b.id)}>Cancel</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-block">
            You have no upcoming bookings. <Link to="/equipment">Browse equipment</Link> to book a slot.
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="section">
          <h2>History</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Equipment</th><th>When</th><th>Status</th></tr></thead>
              <tbody>
                {past.map((b) => (
                  <tr key={b.id}>
                    <td>{b.equipmentName}</td>
                    <td>{range(b.startTime, b.endTime)}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
