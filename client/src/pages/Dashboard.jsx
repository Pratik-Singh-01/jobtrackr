import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { applicationsApi, STATUSES } from '../api/applications';
import { parseError } from '../api/client';
import { useDebounce } from '../hooks';
import StatsBar from '../components/StatsBar';
import ApplicationTable from '../components/ApplicationTable';
import Pagination from '../components/Pagination';

const SORTS = [
  { value: '-appliedDate', label: 'Newest first' },
  { value: 'appliedDate', label: 'Oldest first' },
  { value: 'company', label: 'Company A–Z' },
  { value: '-company', label: 'Company Z–A' },
];

export default function Dashboard() {
  // Filters live in the URL so they survive refresh and can be bookmarked.
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const sort = params.get('sort') || '-appliedDate';
  const page = Number(params.get('page')) || 1;

  const [search, setSearch] = useState(params.get('search') || '');
  const debouncedSearch = useDebounce(search.trim());

  const [data, setData] = useState({ items: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const updateParams = useCallback(
    (changes) => {
      const next = new URLSearchParams(params);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (!('page' in changes)) next.delete('page'); // any filter change resets to page 1
      setParams(next, { replace: true });
    },
    [params, setParams]
  );

  // Keep the debounced search box in sync with the URL.
  useEffect(() => {
    if ((params.get('search') || '') !== debouncedSearch) updateParams({ search: debouncedSearch });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = { sort, page, limit: 10 };
      if (status) query.status = status;
      if (params.get('search')) query.search = params.get('search');
      const [list, s] = await Promise.all([applicationsApi.list(query), applicationsApi.stats()]);
      setData(list);
      setStats(s);
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  }, [status, sort, page, params]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete your application to ${app.company}?`)) return;
    try {
      await applicationsApi.remove(app.id);
      // If we just removed the last row on this page, step back a page.
      if (data.items.length === 1 && page > 1) updateParams({ page: String(page - 1) });
      else load();
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  const handleStatusChange = async (app, newStatus) => {
    // Optimistic update: change the row now, roll back if the request fails.
    const previous = data.items;
    setData((d) => ({ ...d, items: d.items.map((a) => (a.id === app.id ? { ...a, status: newStatus } : a)) }));
    try {
      await applicationsApi.update(app.id, { status: newStatus });
      setStats(await applicationsApi.stats());
      if (status && status !== newStatus) load(); // row no longer matches the filter
    } catch (err) {
      setData((d) => ({ ...d, items: previous }));
      setError(parseError(err).message);
    }
  };

  const hasFilters = Boolean(status || params.get('search'));

  return (
    <main className="container">
      <StatsBar stats={stats} activeStatus={status} onSelect={(s) => updateParams({ status: s })} />

      <div className="toolbar">
        <input
          type="search"
          className="input"
          placeholder="Search company, role or location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search applications"
        />
        <select className="input" value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select className="input" value={sort} onChange={(e) => updateParams({ sort: e.target.value })} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-ghost" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {loading && !data.items.length ? (
        <p className="center muted">Loading applications…</p>
      ) : data.items.length === 0 ? (
        <div className="card empty">
          {hasFilters ? (
            <>
              <h2>No matches</h2>
              <p className="muted">No applications match your filters.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSearch('');
                  setParams({}, { replace: true });
                }}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h2>No applications yet</h2>
              <p className="muted">Add the first job you&apos;ve applied to, or one you&apos;re eyeing.</p>
              <Link to="/applications/new" className="btn btn-primary">
                + Add application
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <ApplicationTable
            items={data.items}
            statuses={STATUSES}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
          <Pagination
            page={data.pagination.page}
            pages={data.pagination.pages}
            onChange={(p) => updateParams({ page: String(p) })}
          />
        </>
      )}
    </main>
  );
}
