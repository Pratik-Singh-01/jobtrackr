import { Link } from 'react-router-dom';

// appliedDate is a calendar date stored as UTC midnight; format in UTC so it never
// shifts to the previous day for users west of Greenwich.
const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function ApplicationTable({ items, onDelete, onStatusChange, statuses }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th className="hide-sm">Location</th>
            <th>Applied</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td>
                <strong>{a.company}</strong>
                {a.jobUrl && (
                  <a href={a.jobUrl} target="_blank" rel="noopener noreferrer" className="link-ext" title="Open job posting">
                    ↗
                  </a>
                )}
              </td>
              <td>{a.role}</td>
              <td className="hide-sm muted">{a.location || '—'}</td>
              <td className="muted">{formatDate(a.appliedDate)}</td>
              <td>
                <label className="sr-only" htmlFor={`status-${a.id}`}>
                  Status for {a.company}
                </label>
                <select
                  id={`status-${a.id}`}
                  className={`status-select badge-${a.status}`}
                  value={a.status}
                  onChange={(e) => onStatusChange(a, e.target.value)}
                >
                  {statuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </td>
              <td className="row-actions">
                <Link to={`/applications/${a.id}/edit`} className="btn btn-sm btn-ghost">
                  Edit
                </Link>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => onDelete(a)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

