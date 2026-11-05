import { useState } from 'react';
import { api } from '../api.js';
import { useLoad } from '../hooks.js';
import { range, stamp } from '../format.js';
import { Loading, Notice, StatusBadge } from '../components/Bits.jsx';
import { useBookingUpdates } from '../useBookingUpdates.js';

export default function AdminRequests() {
  const { data, error, loading, reload } = useLoad(
    () => Promise.all([api.dashboard(), api.allBookings()]),
    []
  );
  const [notice, setNotice] = useState(null);
  const connected = useBookingUpdates(() => reload(), { admin: true });

  async function act(fn, message, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await fn();
      setNotice({ type: 'ok', text: message });
    } catch (err) {
      setNotice({ type: 'err', text: err.message });
    }
    reload();
  }

  if (!data) return <><h1>Requests</h1><Loading error={loading ? null : error} /></>;

  const [stats, bookings] = data;
  const byStart = (a, b) => a.startTime.localeCompare(b.startTime);
  const pending = bookings.filter((b) => b.status === 'PENDING').sort(byStart);
  const approved = bookings.filter((b) => b.status === 'APPROVED').sort(byStart);
  const history = bookings
    .filter((b) => b.status === 'COMPLETED' || b.status === 'CANCELLED')
    .sort((a, b) => b.startTime.localeCompare(a.startTime))
    .slice(0, 20);
  const now = new Date();
  const top = stats.topEquipment;

  return (
    <>
      <h1>Requests</h1>
      <p className={`realtime-status${connected ? ' connected' : ''}`} role="status">
        <span /> {connected ? 'Live updates on' : 'Connecting to live updates'}
      </p>
      <Notice notice={notice} />

      <dl className="figures">
        <div><dt>Total bookings</dt><dd>{stats.total}</dd></div>
        <div><dt>Active</dt><dd>{stats.active}</dd></div>
        <div><dt>Awaiting approval</dt><dd>{stats.pending}</dd></div>
        <div><dt>Completed</dt><dd>{stats.completed}</dd></div>
        <div><dt>Cancelled</dt><dd>{stats.cancelled}</dd></div>
      </dl>

      <section className="section">
        <h2>Awaiting approval</h2>
        {pending.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Equipment</th><th>Student</th><th>When</th><th>Requested</th><th /></tr></thead>
              <tbody>
                {pending.map((b) => (
                  <tr key={b.id}>
                    <td>{b.equipmentName}</td>
                    <td>{b.userName}</td>
                    <td>{range(b.startTime, b.endTime)}</td>
                    <td>{stamp(b.createdAt)}</td>
                    <td className="actions">
                      <button className="btn small" onClick={() => act(() => api.approve(b.id), 'Booking approved.')}>Approve</button>
                      <span className="inline-form" />
                      <button className="btn danger small"
                              onClick={() => act(() => api.cancel(b.id), 'Booking rejected.', 'Reject this request?')}>Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-block">No requests are waiting for approval.</div>
        )}
      </section>

      <section className="section">
        <h2>Approved and not yet returned</h2>
        {approved.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Equipment</th><th>Student</th><th>When</th><th /></tr></thead>
              <tbody>
                {approved.map((b) => (
                  <tr key={b.id}>
                    <td>{b.equipmentName}</td>
                    <td>{b.userName}</td>
                    <td>
                      {range(b.startTime, b.endTime)}
                      {new Date(b.endTime) < now && <span className="overdue">Overdue</span>}
                    </td>
                    <td className="actions">
                      <button className="btn small" onClick={() => act(() => api.complete(b.id), 'Marked as returned.')}>Mark returned</button>
                      <span className="inline-form" />
                      <button className="btn danger small"
                              onClick={() => act(() => api.cancel(b.id), 'Booking cancelled.', 'Cancel this approved booking?')}>Cancel</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-block">Nothing is currently approved.</div>
        )}
      </section>

      <section className="section">
        <h2>Most booked equipment</h2>
        {top.length > 0 ? (
          <ul className="bars">
            {top.map((t) => (
              <li key={t.name}>
                <span>{t.name}</span>
                <span className="bar"><b style={{ width: `${(t.count * 100) / top[0].count}%` }} /></span>
                <span className="n">{t.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-block">Usage will appear here after the first booking.</div>
        )}
      </section>

      {history.length > 0 && (
        <section className="section">
          <h2>Recent history</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Equipment</th><th>Student</th><th>When</th><th>Status</th></tr></thead>
              <tbody>
                {history.map((b) => (
                  <tr key={b.id}>
                    <td>{b.equipmentName}</td>
                    <td>{b.userName}</td>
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
