import { Application, STATUSES } from '../models/Application.js';
import { ApiError } from '../utils/ApiError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Loads an application owned by the current user, or throws 404 (never leaks others' data). */
async function findOwned(id, userId) {
  const app = await Application.findOne({ _id: id, user: userId });
  if (!app) throw ApiError.notFound('Application not found');
  return app;
}

export async function listApplications(req, res) {
  const { status, search, sort, page, limit } = req.validatedQuery;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

export async function getApplication(req, res) {
  const app = await findOwned(req.params.id, req.user._id);
  res.json(app);
}

export async function createApplication(req, res) {
  const app = await Application.create({ ...req.body, user: req.user._id });
  res.status(201).json(app);
}

export async function updateApplication(req, res) {
  const app = await findOwned(req.params.id, req.user._id);
  Object.assign(app, req.body);
  await app.save();
  res.json(app);
}

export async function deleteApplication(req, res) {
  const app = await findOwned(req.params.id, req.user._id);
  await app.deleteOne();
  res.status(204).end();
}

export async function getStats(req, res) {
  const rows = await Application.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Always return every status, even those with zero applications.
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => {
    byStatus[r._id] = r.count;
  });
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  // Response rate = share of submitted applications that got past "applied".
  const submitted = total - byStatus.wishlist;
  const responded = byStatus.interview + byStatus.offer + byStatus.rejected;
  const responseRate = submitted ? Math.round((responded / submitted) * 100) : 0;

  res.json({ total, byStatus, responseRate });
}
