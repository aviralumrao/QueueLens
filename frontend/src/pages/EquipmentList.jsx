import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad } from '../hooks.js';
import { longDay, todayISO } from '../format.js';
import { DayNav, Loading } from '../components/Bits.jsx';
import { HourLabels, Legend, Track } from '../components/Timeline.jsx';
import { useBookingUpdates } from '../useBookingUpdates.js';

export default function EquipmentList() {
  const [params, setParams] = useSearchParams();
  const date = params.get('date') || todayISO();
  const { data, error, loading, reload } = useLoad(
    () => Promise.all([api.equipment(), api.schedule(date)]),
    [date]
  );
  useBookingUpdates((update) => {
    if (update.startTime.slice(0, 10) <= date && update.endTime.slice(0, 10) >= date) {
      reload();
    }
  }, { schedule: true });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Equipment</h1>
          <p className="sub">{longDay(date)}</p>
        </div>
        <DayNav date={date} onChange={(d) => setParams({ date: d })} />
      </div>
      <Legend />

      {!data ? (
        <Loading error={loading ? null : error} />
      ) : (
        <List equipment={data[0]} schedule={data[1]} date={date} />
      )}
    </>
  );
}

function List({ equipment, schedule, date }) {
  if (equipment.length === 0) return <div className="empty-block">No equipment has been added yet.</div>;
  return (
    <div className="sheet">
      <div className="row head">
        <div />
        <div className="col-strip"><HourLabels startHour={schedule.startHour} endHour={schedule.endHour} /></div>
        <div />
      </div>
      {equipment.map((e) => {
        const off = e.status === 'MAINTENANCE';
        return (
          <div key={e.id} className={`row${off ? ' off' : ''}`}>
            <div className="who">
              <Link to={`/equipment/${e.id}?date=${date}`}>{e.name}</Link>
              <span>{e.category}</span>
            </div>
            <div className="col-strip">
              {off ? (
                <p className="maint">Under maintenance, not bookable</p>
              ) : (
                <Track blocks={schedule.blocks[e.id]} nowPercent={schedule.nowPercent} />
              )}
            </div>
            <div className="act">
              {!off && <Link className="btn small" to={`/equipment/${e.id}?date=${date}`}>Book</Link>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
