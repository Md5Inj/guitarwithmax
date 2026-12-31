import { expect, it, vi } from 'vitest';
import { notifyReview } from '../src/server/reviewMail';

const details = Buffer.from(JSON.stringify({
  channel: 'Instagram', contact: '@student', email: '', question: 'Как сменить аккорд?',
  link: 'https://example.org/private',
})).toString('base64');

it.each(['link', 'mp4'])('notifies the owner for a saved %s review', async ext => {
  const send = vi.fn();
  const key = 'reviews/' + crypto.randomUUID() + '.' + ext;
  await notifyReview({REVIEW_MAIL: {send}, REVIEW_RECIPIENT:'owner@example.org'}, key, details);
  expect(send).toHaveBeenCalledOnce();
  const message = send.mock.calls[0][0];
  expect(message.to).toBe('owner@example.org');
  expect(message.text).toContain('/admin/reviews/?review=' + encodeURIComponent(key));
  expect(message.text).toContain('@student');
  expect(message.text).toContain('Как сменить аккорд?');
  expect(message.text).not.toContain('example.org/private');
});

it('does not fail the submission when mail fails', async () => {
  const log = vi.spyOn(console,'error').mockImplementation(()=>{});
  try {
    const send = vi.fn().mockRejectedValue(new Error('mail unavailable'));
    await notifyReview({REVIEW_MAIL:{send}, REVIEW_RECIPIENT:'owner@example.org'}, 'reviews/test.mp4', details);
    expect(log).toHaveBeenCalledOnce();
  } finally { log.mockRestore(); }
});
