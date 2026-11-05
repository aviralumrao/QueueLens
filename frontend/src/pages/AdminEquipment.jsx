import { useState } from 'react';
import { api } from '../api.js';
import { useLoad } from '../hooks.js';
import { Loading, Notice } from '../components/Bits.jsx';

const EMPTY = { name: '', category: '', quantity: 1, status: 'AVAILABLE' };

export default function AdminEquipment() {
  const { data, error, loading, reload } = useLoad(() => api.equipment(), []);
  const [form, setForm] = useState(EMPTY);
  const [notice, setNotice] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function run(fn, message) {
    try {
      await fn();
      setNotice({ type: 'ok', text: message });
      return true;
    } catch (err) {
      setNotice({ type: 'err', text: err.message });
      return false;
    } finally {
      reload();
    }
  }

  async function add(e) {
    e.preventDefault();
    const ok = await run(
      () => api.addEquipment({ ...form, quantity: Number(form.quantity) }),
      'Equipment added.'
    );
    if (ok) setForm(EMPTY);
  }

  function toggle(item) {
    const next = item.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
    run(
      () => api.updateEquipment(item.id, { name: item.name, category: item.category, quantity: item.quantity, status: next }),
      `${item.name} is now ${next.toLowerCase()}.`
    );
  }

  function remove(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    run(() => api.deleteEquipment(item.id), 'Equipment deleted.');
  }

  return (
    <>
      <h1>Manage equipment</h1>
      <Notice notice={notice} />

      <section className="section">
        <h2>Add equipment</h2>
        <form className="add-form" onSubmit={add}>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" required placeholder="Oscilloscope #2" value={form.name} onChange={set('name')} />
          </div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <input id="category" required placeholder="Electronics" value={form.category} onChange={set('category')} />
          </div>
          <div className="field">
            <label htmlFor="quantity">Quantity</label>
            <input id="quantity" type="number" min="1" required value={form.quantity} onChange={set('quantity')} />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" value={form.status} onChange={set('status')}>
              <option value="AVAILABLE">Available</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </div>
          <button className="btn" type="submit">Add equipment</button>
        </form>
      </section>

      <section className="section">
        <h2>All equipment</h2>
        {!data ? (
          <Loading error={loading ? null : error} />
        ) : data.length === 0 ? (
          <div className="empty-block">No equipment yet. Add the first item above.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Category</th><th>Quantity</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>{item.status === 'AVAILABLE' ? 'Available' : 'Under maintenance'}</td>
                    <td className="actions">
                      <button className="btn ghost small" onClick={() => toggle(item)}>
                        {item.status === 'AVAILABLE' ? 'Set to maintenance' : 'Set to available'}
                      </button>
                      <span className="inline-form" />
                      <button className="btn danger small" onClick={() => remove(item)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
