const { buildMessage, notifyTeam } = require('../src/services/notify');

describe('buildMessage', () => {
  const proposal = { title: 'Proposal for Ali Khan' };

  test('accepted', () => {
    const m = buildMessage('accepted', proposal, { name: 'Ali Khan' });
    expect(m.subject).toBe('Proposal accepted: Proposal for Ali Khan');
    expect(m.text).toContain('Ali Khan');
  });

  test('declined', () => {
    const m = buildMessage('declined', proposal, { name: 'Ali Khan' });
    expect(m.subject).toBe('Proposal declined: Proposal for Ali Khan');
  });

  test('comment', () => {
    const m = buildMessage('comment', proposal, { name: 'Ali Khan', text: 'Can we start Monday?' });
    expect(m.subject).toBe('New comment on: Proposal for Ali Khan');
    expect(m.text).toContain('Can we start Monday?');
  });

  test('unknown event', () => {
    expect(() => buildMessage('nope', proposal, {})).toThrow();
  });
});

describe('notifyTeam', () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    process.env = { ...OLD_ENV, TEAM_EMAIL: 'team@example.com' };
  });

  afterEach(() => {
    process.env = OLD_ENV;
    jest.restoreAllMocks();
  });

  test('sends one email to the team address', async () => {
    const transport = { sendMail: jest.fn().mockResolvedValue({}) };
    const result = await notifyTeam('Subject', 'Body', transport);
    expect(result.sent).toBe(true);
    expect(transport.sendMail).toHaveBeenCalledTimes(1);
    expect(transport.sendMail.mock.calls[0][0]).toMatchObject({
      to: 'team@example.com',
      subject: 'Subject',
      text: 'Body',
    });
  });

  test('does not throw when sending fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const transport = { sendMail: jest.fn().mockRejectedValue(new Error('SMTP down')) };
    const result = await notifyTeam('S', 'B', transport);
    expect(result.sent).toBe(false);
  });

  test('does nothing without a team address', async () => {
    delete process.env.TEAM_EMAIL;
    delete process.env.ADMIN_EMAIL;
    const transport = { sendMail: jest.fn() };
    const result = await notifyTeam('S', 'B', transport);
    expect(result.sent).toBe(false);
    expect(transport.sendMail).not.toHaveBeenCalled();
  });
});