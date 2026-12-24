import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { getForecast, listAttendance, saveAttendance } from '../api/manager';
import { deleteMenu, listMenus } from '../api/menu';
import { rsvpSummary } from '../api/rsvp';
import { wastePerDay } from '../components/WasteChart';
import ManagerHome from '../pages/ManagerHome';
import MenuList from '../pages/MenuList';
import { accuracySentence } from '../utils/accuracy';
import { todayInKolkata } from '../utils/date';

vi.mock('../api/manager');
vi.mock('../api/menu');
vi.mock('../api/rsvp');

const today = todayInKolkata();
const summary = (answered) => ({
  yes: { breakfast: 30, lunch: 41, dinner: 35 },
  answered: { breakfast: 54, lunch: answered, dinner: 48 },
  capacity: 75,
});
const forecast = {
  enoughData: true,
  prediction: { regression: 43.6, baseline: 39.2 },
  mae: { regression: 3.1, baseline: 4.5 },
  better: 'regression',
  testRows: [{ date: today, mealType: 'lunch', actual: 40, regression: 42, baseline: 38 }],
};

beforeEach(() => {
  vi.resetAllMocks();
  // Recharts needs this browser feature, which the test environment lacks.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  rsvpSummary.mockResolvedValue(summary(40));
  getForecast.mockResolvedValue(forecast);
  listAttendance.mockResolvedValue([]);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const cards = (name) => screen.findAllByRole('article', { name });

describe('dashboard', () => {
  test('shows both days with counts and predictions', async () => {
    render(<ManagerHome />);
    const lunches = await cards('Lunch');

    expect(lunches).toHaveLength(2);
    for (const text of ['41 students', '40 of 75','44 students', '39 students']) {
      expect(within(lunches[0]).getByText(text)).toBeTruthy();
    }
    expect(getForecast).toHaveBeenCalledTimes(6);
  });

  test('warns only when fewer than 80% (60 of 75) have answered', async () => {
    rsvpSummary.mockResolvedValue({
      ...summary(59),
      answered: { breakfast: 70, lunch: 59, dinner: 60 },
    });
    render(<ManagerHome />);
    const [lunch] = await cards('Lunch'); // 59 answered
    const [dinner] = await cards('Dinner'); // 60 answered

    expect(within(lunch).getByText(/may be too low/)).toBeTruthy();
    expect(within(dinner).queryByText(/may be too low/)).toBeNull();
  });

  test('shows both MAEs, the plain sentence and the chart table', async () => {
    render(<ManagerHome />);

    expect(await screen.findByText(/closer than the recent average by 1.40 students/)).toBeTruthy();
    expect(screen.getByText('3.1 students')).toBeTruthy();
    expect(screen.getByText('4.5 students')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Recent average' })).toBeTruthy();
    expect(screen.getByText(/No food waste logged/)).toBeTruthy();
  });

  test('says so when there is not enough data', async () => {
    getForecast.mockResolvedValue({ enoughData: false, message: 'Not enough data to forecast yet.' });
    render(<ManagerHome />);

    expect(await screen.findByText('Not enough data to measure accuracy yet.')).toBeTruthy();
    expect(screen.getAllByText('Not enough data to forecast yet.')).toHaveLength(6);
  });

  test('a load error shows a message and can be retried', async () => {
    rsvpSummary.mockRejectedValue(new Error('Network Error'));
    render(<ManagerHome />);
    expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach the server');

    rsvpSummary.mockResolvedValue(summary(50));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await cards('Lunch')).toHaveLength(2);
  });

  test('the attendance maximum is the capacity from the summary', async () => {
    render(<ManagerHome />);
    await cards('Lunch');

    expect(screen.getByLabelText('Students who ate').getAttribute('max')).toBe('75');
  });

  test('logging attendance saves numbers and refreshes', async () => {
    saveAttendance.mockResolvedValue({ expectedCount: 41 });
    render(<ManagerHome />);
    await cards('Lunch');

    fireEvent.change(screen.getByLabelText('Students who ate'), { target: { value: '38' } });
    fireEvent.change(screen.getByLabelText('Food wasted (kg)'), { target: { value: '2.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save log' }));

    expect(await screen.findByText('Saved. 41 students had said yes.')).toBeTruthy();
    expect(saveAttendance).toHaveBeenCalledWith({
      date: today,
      mealType: 'lunch',
      actualCount: 38,
      wasteKg: 2.5,
    });
    await waitFor(() => expect(listAttendance).toHaveBeenCalledTimes(2));
  });
});

describe('deleting a menu', () => {
  const open = async () => {
    listMenus.mockResolvedValue([{ _id: 'm1', date: `${today}T00:00:00.000Z`, meals: [] }]);
    render(
      <MemoryRouter>
        <MenuList />
      </MemoryRouter>
    );
    return screen.findByRole('button', { name: /^Delete menu for/ });
  };

  test.each([
    [false, 0],
    [true, 1],
  ])('when the confirmation is %s, delete is called %i times', async (answer, calls) => {
    window.confirm = vi.fn(() => answer);
    fireEvent.click(await open());

    expect(window.confirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(deleteMenu).toHaveBeenCalledTimes(calls));
  });
});

describe('helpers', () => {
  test('the sentence names the better method or a tie', () => {
    const mae = { regression: 5, baseline: 3 };
    expect(accuracySentence({ mae, better: 'baseline' })).toContain('The recent average is better');
    expect(accuracySentence({ mae, better: 'tie' })).toContain('equally accurate');
  });

  test('waste is added up per day, oldest first', () => {
    const rows = wastePerDay([
      { date: '2026-12-02T00:00:00.000Z', wasteKg: 1.2 },
      { date: '2026-12-01T00:00:00.000Z', wasteKg: 2 },
      { date: '2026-12-02T00:00:00.000Z', wasteKg: 0.3 },
    ]);
    expect(rows.map((r) => r.kg)).toEqual([2, 1.5]);
  });
});
