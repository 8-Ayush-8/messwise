import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { listMenus } from '../api/menu';
import { myRatings, saveRating } from '../api/ratings';
import { myRsvps, saveRsvp } from '../api/rsvp';
import StudentHome from '../pages/StudentHome';
import { dayLabel, todayInKolkata } from '../utils/date';

vi.mock('../api/menu');
vi.mock('../api/rsvp');
vi.mock('../api/ratings');

const today = todayInKolkata();
const stored = `${today}T00:00:00.000Z`;
const menu = {
  _id: 'm1',
  date: stored,
  meals: [{ type: 'lunch', dishes: [{ name: 'Dal Tadka' }, { name: 'Roti' }] }],
};
const question = `Will you eat lunch on ${dayLabel(today)}?`;

const buttons = async () => {
  const group = within(await screen.findByRole('group', { name: question }));
  return {
    yes: group.getByRole('button', { name: 'Yes' }),
    no: group.getByRole('button', { name: 'No' }),
  };
};
const pressed = (button) => button.getAttribute('aria-pressed');

beforeEach(() => {
  vi.resetAllMocks();
  listMenus.mockResolvedValue([menu]);
  myRsvps.mockResolvedValue([{ date: stored, mealType: 'lunch', status: 'yes' }]);
  myRatings.mockResolvedValue([]);
});
afterEach(cleanup);

describe('RSVP', () => {
  test('shows the dishes and the saved answer', async () => {
    render(<StudentHome />);
    const { yes, no } = await buttons();

    expect(pressed(yes)).toBe('true');
    expect(pressed(no)).toBe('false');
    expect(screen.getByText('Your answer: Yes')).toBeTruthy();
    expect(screen.getAllByText('Dal Tadka, Roti').length).toBeGreaterThan(0);
  });

  test('pressing No saves it and shows the new answer', async () => {
    saveRsvp.mockResolvedValue({ status: 'no' });
    render(<StudentHome />);
    const { no } = await buttons();
    fireEvent.click(no);

    expect(await screen.findByText('Your answer: No')).toBeTruthy();
    expect(saveRsvp).toHaveBeenCalledWith({ date: today, mealType: 'lunch', status: 'no' });
    expect(pressed(no)).toBe('true');
  });

  test('a failed save shows the error and keeps the old answer', async () => {
    saveRsvp.mockRejectedValue(new Error('Network Error'));
    render(<StudentHome />);
    const { yes, no } = await buttons();
    fireEvent.click(no);

    expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach the server');
    expect(pressed(yes)).toBe('true');
  });

  test('days without a menu have no buttons', async () => {
    render(<StudentHome />);
    await buttons();

    expect(screen.getAllByText('No menu yet.')).toHaveLength(6);
    expect(screen.getAllByRole('group', { name: /Will you eat/ })).toHaveLength(1);
  });

  test('a load error can be retried', async () => {
    myRsvps.mockRejectedValueOnce(new Error('Network Error'));
    render(<StudentHome />);
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect((await buttons()).yes).toBeTruthy();
  });
});

describe('rating', () => {
  const form = () => screen.findByRole('form', { name: `Rate lunch on ${dayLabel(today)}` });

  test('saves a score with a comment', async () => {
    saveRating.mockResolvedValue({});
    render(<StudentHome />);
    const rating = within(await form());
    fireEvent.click(rating.getByRole('radio', { name: '4' }));
    fireEvent.change(rating.getByLabelText('Comment (optional)'), { target: { value: 'Nice' } });
    fireEvent.click(rating.getByRole('button', { name: 'Save rating' }));

    await waitFor(() => expect(rating.getByRole('status').textContent).toBe('Saved'));
    expect(saveRating).toHaveBeenCalledWith({
      date: today,
      mealType: 'lunch',
      score: 4,
      comment: 'Nice',
    });
  });

  test('shows a saved rating, and needs a score', async () => {
    myRatings.mockResolvedValue([{ date: stored, mealType: 'lunch', score: 2, comment: 'Cold' }]);
    render(<StudentHome />);
    const rating = within(await form());

    expect(rating.getByRole('radio', { name: '2' }).checked).toBe(true);
    expect(rating.getByLabelText('Comment (optional)').value).toBe('Cold');

    cleanup();
    myRatings.mockResolvedValue([]);
    render(<StudentHome />);
    fireEvent.click(within(await form()).getByRole('button', { name: 'Save rating' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Choose a score from 1 to 5.');
    expect(saveRating).not.toHaveBeenCalled();
  });
});
