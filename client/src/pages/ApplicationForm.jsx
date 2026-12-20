import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationsApi, STATUSES } from '../api/applications';
import { parseError } from '../api/client';
import FormField from '../components/FormField';

// Local calendar date as YYYY-MM-DD (toISOString would give the UTC date, which can be off by one).
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const EMPTY = {
  company: '',
  role: '',
  status: 'applied',
  location: '',
  jobUrl: '',
  salary: '',
  appliedDate: today(),
  notes: '',
};

export function validateApplication(form) {
  const errs = {};
  if (!form.company.trim()) errs.company = 'Company is required';
  if (!form.role.trim()) errs.role = 'Role is required';
  if (form.jobUrl && !/^https?:\/\/\S+$/i.test(form.jobUrl.trim()))
    errs.jobUrl = 'Must be a valid URL starting with http:// or https://';
  if (!form.appliedDate) errs.appliedDate = 'Date is required';
  if (form.notes.length > 2000) errs.notes = 'Notes must be 2000 characters or less';
  return errs;
}

/** Create and edit share one form; the presence of :id in the URL decides which. */
export default function ApplicationForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    applicationsApi
      .get(id)
      .then((app) => {
        const filled = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, app[k] ?? EMPTY[k]]));
        setForm({ ...filled, appliedDate: app.appliedDate?.slice(0, 10) || today() });
      })
      .catch((err) => setFormError(parseError(err).message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((errs) => ({ ...errs, [e.target.name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validateApplication(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      if (isEdit) await applicationsApi.update(id, form);
      else await applicationsApi.create(form);
      navigate('/');
    } catch (err) {
      const { message, fields } = parseError(err);
      setFormError(message);
      setErrors(fields);
      setSaving(false);
    }
  };

  if (loading) return <p className="center muted">Loading…</p>;

  return (
    <main className="container narrow">
      <Link to="/" className="back-link">
        ← Back to dashboard
      </Link>
      <form className="card" onSubmit={onSubmit} noValidate>
        <h1>{isEdit ? 'Edit application' : 'New application'}</h1>

        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}

        <div className="grid-2">
          <FormField label="Company *" name="company" value={form.company} onChange={onChange} error={errors.company} />
          <FormField label="Role *" name="role" value={form.role} onChange={onChange} error={errors.role} />
          <FormField label="Status" name="status" as="select" value={form.status} onChange={onChange} error={errors.status}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </FormField>
          <FormField
            label="Date applied *"
            name="appliedDate"
            type="date"
            value={form.appliedDate}
            onChange={onChange}
            error={errors.appliedDate}
          />
          <FormField label="Location" name="location" value={form.location} onChange={onChange} error={errors.location} placeholder="e.g. Remote, Pune" />
          <FormField label="Salary / stipend" name="salary" value={form.salary} onChange={onChange} error={errors.salary} placeholder="e.g. ₹25k/month" />
        </div>
        <FormField
          label="Job posting URL"
          name="jobUrl"
          type="url"
          value={form.jobUrl}
          onChange={onChange}
          error={errors.jobUrl}
          placeholder="https://…"
        />
        <FormField
          label="Notes"
          name="notes"
          as="textarea"
          rows={4}
          value={form.notes}
          onChange={onChange}
          error={errors.notes}
          placeholder="Recruiter name, interview rounds, follow-up dates…"
        />

        <div className="form-actions">
          <Link to="/" className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </main>
  );
}
