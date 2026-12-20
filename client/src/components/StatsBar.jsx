import { STATUSES } from '../api/applications';

export default function StatsBar({ stats, activeStatus, onSelect }) {
  if (!stats) return null;

  return (
    <section className="stats" aria-label="Application statistics">
      <button
        type="button"
        className={`stat ${!activeStatus ? 'active' : ''}`}
        onClick={() => onSelect('')}
      >
        <span className="stat-value">{stats.total}</span>
        <span className="stat-label">All</span>
      </button>
      {STATUSES.map((s) => (
        <button
          type="button"
          key={s.value}
          className={`stat stat-${s.value} ${activeStatus === s.value ? 'active' : ''}`}
          onClick={() => onSelect(s.value)}
        >
          <span className="stat-value">{stats.byStatus[s.value]}</span>
          <span className="stat-label">{s.label}</span>
        </button>
      ))}
      <div className="stat stat-rate" title="Share of submitted applications that got a response">
        <span className="stat-value">{stats.responseRate}%</span>
        <span className="stat-label">Response rate</span>
      </div>
    </section>
  );
}
