/** Orders per day as plain bars: the count above, the day of the month below, today picked out. */
export function DayBars({ days }) {
  const most = Math.max(1, ...days.map((d) => d.orders));
  return (
    <ol className="day-bars" aria-label="Orders per day">
      {days.map((d, i) => (
        <li key={d.day} title={`${d.day}: ${d.orders} orders`}>
          <span className="day-count">{d.orders || ''}</span>
          <span className="day-bar" data-today={i === days.length - 1 || undefined} style={{ height: `${(d.orders / most) * 100}%`, animationDelay: `${i * 35}ms` }} />
          <span className="day-name">{Number(d.day.slice(8))}<span className="sr-only">: {d.orders} orders</span></span>
        </li>
      ))}
    </ol>
  );
}
