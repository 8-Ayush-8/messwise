import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteMenu, listMenus } from '../api/menu';
import ErrorMessage from '../components/ErrorMessage';
import FormField from '../components/FormField';
import LoadState from '../components/LoadState';
import { addDays, dayLabel, toDay, todayInKolkata } from '../utils/date';
import { errorMessage } from '../utils/errorMessage';
import { MEAL_LABELS } from '../utils/meals';
import { useLoad } from '../utils/useLoad';

export default function MenuList() {
  const today = todayInKolkata();
  const [from, setFrom] = useState(addDays(today, -7));
  const [to, setTo] = useState(addDays(today, 14));
  const [error, setError] = useState('');

  const load = useCallback(() => listMenus(from || undefined, to || undefined), [from, to]);
  const state = useLoad(load);

  async function remove(menu) {
    const day = dayLabel(toDay(menu.date));
    if (!window.confirm(`Delete the menu for ${day}? This cannot be undone.`)) return;
    setError('');
    try {
      await deleteMenu(menu._id);
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="stack">
      <h1>Menus</h1>
      <Link className="button" to="/manager/menus/new">
        Add menu
      </Link>
      <div className="panel row">
        <FormField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <FormField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <ErrorMessage message={error} />
      <LoadState {...state}>
        {(menus) =>
          menus.length === 0 ? (
            <p className="panel hint">No menus between these dates.</p>
          ) : (
            menus.map((menu) => {
              const day = dayLabel(toDay(menu.date));
              return (
                <section className="panel" key={menu._id}>
                  <h2>{day}</h2>
                  <dl>
                    {menu.meals.map((meal) => (
                      <div key={meal.type}>
                        <dt>{MEAL_LABELS[meal.type]}</dt>
                        <dd>{meal.dishes.map((d) => d.name).join(', ')}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="row">
                    <Link
                      className="button secondary"
                      to={`/manager/menus/${menu._id}/edit`}
                      aria-label={`Edit menu for ${day}`}
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="danger"
                      aria-label={`Delete menu for ${day}`}
                      onClick={() => remove(menu)}
                    >
                      Delete
                    </button>
                  </div>
                </section>
              );
            })
          )
        }
      </LoadState>
    </div>
  );
}
