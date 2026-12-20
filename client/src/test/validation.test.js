import { describe, it, expect } from 'vitest';
import { validateApplication } from '../pages/ApplicationForm';
import { parseError } from '../api/client';

const valid = {
  company: 'Acme', role: 'Intern', status: 'applied', location: '', jobUrl: '',
  salary: '', appliedDate: '2026-12-01', notes: '',
};

describe('validateApplication', () => {
  it('accepts a valid form', () => {
    expect(validateApplication(valid)).toEqual({});
  });

  it('requires company and role', () => {
    const errs = validateApplication({ ...valid, company: '  ', role: '' });
    expect(errs).toHaveProperty('company');
    expect(errs).toHaveProperty('role');
  });

  it('rejects non-http URLs', () => {
    expect(validateApplication({ ...valid, jobUrl: 'javascript:alert(1)' })).toHaveProperty('jobUrl');
    expect(validateApplication({ ...valid, jobUrl: 'https://acme.com/jobs' })).toEqual({});
  });
});

describe('parseError', () => {
  it('maps API validation details to field errors', () => {
    const err = {
      response: {
        data: { error: { message: 'Validation failed', details: [{ field: 'email', message: 'Invalid email' }] } },
      },
    };
    expect(parseError(err)).toEqual({ message: 'Validation failed', fields: { email: 'Invalid email' } });
  });

  it('reports network failures clearly', () => {
    expect(parseError(new Error('Network Error')).message).toMatch(/Cannot reach the server/);
  });
});
