/**
 * Seeds a demo account with sample applications.
 * Usage: npm run seed   (uses MONGO_URI from .env)
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Application } from '../src/models/Application.js';

const DEMO = { name: 'Demo User', email: 'demo@jobtrackr.dev', password: 'Demo1234' };

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

const samples = [
  { company: 'Frigga Cloud Labs', role: 'Software Developer Intern', status: 'interview', location: 'Remote', appliedDate: daysAgo(2), notes: 'Take-home MERN assignment in progress.' },
  { company: 'Northwind Systems', role: 'Full Stack Intern', status: 'applied', location: 'Bengaluru', salary: '₹30k/month', appliedDate: daysAgo(4) },
  { company: 'Lumen Analytics', role: 'Backend Developer Intern', status: 'applied', location: 'Pune', appliedDate: daysAgo(6) },
  { company: 'Quantix', role: 'React Developer Intern', status: 'offer', location: 'Hyderabad', salary: '₹35k/month', appliedDate: daysAgo(15), notes: 'Offer letter received - respond by Friday.' },
  { company: 'Bluepeak Software', role: 'Node.js Intern', status: 'rejected', location: 'Remote', appliedDate: daysAgo(20) },
  { company: 'Orbital Labs', role: 'SDE Intern', status: 'wishlist', location: 'Mumbai', jobUrl: 'https://example.com/careers/sde-intern', appliedDate: daysAgo(1) },
  { company: 'Cobalt Fintech', role: 'Frontend Intern', status: 'interview', location: 'Gurugram', appliedDate: daysAgo(9), notes: 'Round 2 (system design) scheduled.' },
  { company: 'Greenleaf Health', role: 'MERN Stack Intern', status: 'applied', location: 'Remote', appliedDate: daysAgo(11) },
];

await mongoose.connect(env.mongoUri);

// Remove any previous demo user AND their applications, so re-running is idempotent.
const existing = await User.findOne({ email: DEMO.email });
if (existing) {
  await Application.deleteMany({ user: existing._id });
  await existing.deleteOne();
}

const user = await User.create(DEMO);
await Application.insertMany(samples.map((s) => ({ ...s, user: user._id })));
console.log(`Seeded ${samples.length} applications for ${DEMO.email} / ${DEMO.password}`);

await mongoose.disconnect();
