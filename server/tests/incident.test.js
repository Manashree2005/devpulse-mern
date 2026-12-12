process.env.JWT_SECRET = 'pulseops-test-secret';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { app } = require('../server');

const userId = '507f1f77bcf86cd799439011';
const user = {
  _id: userId,
  name: 'Test Responder',
  email: 'responder@example.com',
  matchPassword: jest.fn(),
};

function token() {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET);
}

afterEach(() => {
  jest.restoreAllMocks();
  user.matchPassword.mockReset();
});

describe('PulseOps frontend API contract', () => {
  test('serves the health endpoint', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, status: 'ok' });
  });

  test('registers a user using the frontend response envelope', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue(null);
    jest.spyOn(User, 'create').mockResolvedValue(user);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test Responder', email: 'RESPONDER@example.com', password: 'securepass' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      data: {
        user: { id: userId, name: user.name, email: user.email },
        token: expect.any(String),
      },
    });
    expect(User.create).toHaveBeenCalledWith({
      name: 'Test Responder',
      email: 'responder@example.com',
      password: 'securepass',
    });
  });

  test('logs in and returns the current user without exposing password', async () => {
    user.matchPassword.mockResolvedValue(true);
    jest.spyOn(User, 'findOne').mockReturnValue({
      select: jest.fn().mockResolvedValue(user),
    });
    jest.spyOn(User, 'findById').mockResolvedValue(user);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'securepass' });
    const currentUser = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);

    expect(login.status).toBe(200);
    expect(login.body.data.user).toEqual({ id: userId, name: user.name, email: user.email });
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user.email).toBe(user.email);
    expect(currentUser.body.data.user.password).toBeUndefined();
  });

  test('rejects missing and invalid bearer tokens on incident routes', async () => {
    const missing = await request(app).get('/api/incidents');
    const invalid = await request(app)
      .get('/api/incidents')
      .set('Authorization', 'Bearer invalid-token');

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
  });

  test('creates an incident in the shape used by the dashboard', async () => {
    const incident = {
      _id: 'incident-1',
      title: 'API latency',
      description: 'Requests are slow',
      severity: 'SEV-2',
      status: 'Investigating',
      service: 'Public API',
      createdBy: userId,
      timeline: [],
      populate: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(User, 'findById').mockResolvedValue(user);
    jest.spyOn(Incident, 'create').mockResolvedValue(incident);

    const response = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token()}`)
      .send({
        title: incident.title,
        description: incident.description,
        severity: incident.severity,
        service: incident.service,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.incident).toMatchObject({
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
    });
    expect(Incident.create).toHaveBeenCalledWith(expect.objectContaining({
      title: incident.title,
      createdBy: userId,
    }));
  });

  test('posts timeline updates and status transitions through expected envelopes', async () => {
    const incident = {
      status: 'Investigating',
      timeline: [],
      save: jest.fn().mockResolvedValue(undefined),
      populate: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(User, 'findById').mockResolvedValue(user);
    jest.spyOn(Incident, 'findById').mockResolvedValue(incident);

    const update = await request(app)
      .post('/api/incidents/incident-1/timeline')
      .set('Authorization', `Bearer ${token()}`)
      .send({ message: 'Mitigation deployed' });
    const transition = await request(app)
      .patch('/api/incidents/incident-1')
      .set('Authorization', `Bearer ${token()}`)
      .send({ status: 'Resolved', postmortem: { rootCause: 'Connection pool exhausted' } });

    expect(update.status).toBe(201);
    expect(update.body.data.incident).toBeDefined();
    expect(transition.status).toBe(200);
    expect(transition.body).toHaveProperty('data.incident');
    expect(incident.timeline).toEqual([
      { message: 'Mitigation deployed', author: userId },
      { message: 'Status changed to Resolved', author: userId },
    ]);
  });

  test('validates incident severity and password matching', async () => {
    const invalidIncident = new Incident({
      title: 'Invalid severity',
      description: 'Test description',
      severity: 'SEV-5',
      createdBy: userId,
    });
    const hash = await bcrypt.hash('securepass', 4);
    const candidate = new User({ name: 'Test', email: 'test@example.com', password: hash });

    expect(invalidIncident.validateSync().errors.severity).toBeDefined();
    await expect(candidate.matchPassword('securepass')).resolves.toBe(true);
    await expect(candidate.matchPassword('incorrect')).resolves.toBe(false);
  });
});