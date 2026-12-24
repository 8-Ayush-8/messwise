import { useCallback } from 'react';
import { listMenus } from '../api/menu';
import { myRatings } from '../api/ratings';
import { myRsvps } from '../api/rsvp';
import LoadState from '../components/LoadState';
import RatingForm from '../components/RatingForm';
import RsvpButtons from '../components/RsvpButtons';
import { addDays, dayLabel, toDay, todayInKolkata } from '../utils/date';
import { MEAL_LABELS, MEAL_TYPES } from '../utils/meals';
import { useLoad } from '../utils/useLoad';

const keyOf = (date, mealType) => `${toDay(date)} ${mealType}`;
const byKey = (items) => new Map(items.map((item) => [keyOf(item.date, item.mealType), item]));

const sortedMeals = (menu) =>
  [...menu.meals].sort((a, b) => MEAL_TYPES.indexOf(a.type) - MEAL_TYPES.indexOf(b.type));

const dayName = (day, today) => {
  if (day === today) return `Today, ${dayLabel(day)}`;
  if (day === addDays(today, 1)) return `Tomorrow, ${dayLabel(day)}`;
  if (day === addDays(today, -1)) return `Yesterday, ${dayLabel(day)}`;
  return dayLabel(day);
};

function Dishes({ dishes }) {
  return <p className="dishes">{dishes.map((d) => d.name).join(', ')}</p>;
}

// Today and the next six days, with Yes / No buttons.
function Week({ today }) {
  const load = useCallback(async () => {
    const [menus, rsvps] = await Promise.all([listMenus(today, addDays(today, 6)), myRsvps()]);
    return { menus: new Map(menus.map((m) => [toDay(m.date), m])), rsvps: byKey(rsvps) };
  }, [today]);
  const state = useLoad(load);

  return (
    <LoadState {...state}>
      {({ menus, rsvps }) =>
        Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((day) => (
          <section className="panel" key={day}>
            <h3>{dayName(day, today)}</h3>
            {!menus.has(day) && <p className="hint">No menu yet.</p>}
            <div className="meals">
              {menus.has(day) &&
                sortedMeals(menus.get(day)).map((meal) => (
                  <article className="meal" key={meal.type}>
                    <h4>{MEAL_LABELS[meal.type]}</h4>
                    <Dishes dishes={meal.dishes} />
                    <RsvpButtons
                      date={day}
                      mealType={meal.type}
                      saved={rsvps.get(keyOf(day, meal.type))?.status}
                      label={`${MEAL_LABELS[meal.type].toLowerCase()} on ${dayLabel(day)}`}
                    />
                  </article>
                ))}
            </div>
          </section>
        ))
      }
    </LoadState>
  );
}

// Today and the six days before, newest first, with rating forms.
function RecentMeals({ today }) {
  const load = useCallback(async () => {
    const from = addDays(today, -6);
    const [menus, ratings] = await Promise.all([listMenus(from, today), myRatings(from, today)]);
    return { menus: [...menus].reverse(), ratings: byKey(ratings) };
  }, [today]);
  const state = useLoad(load);

  return (
    <LoadState {...state}>
      {({ menus, ratings }) =>
        menus.length === 0 ? (
          <p className="panel hint">No recent meals to rate.</p>
        ) : (
          menus.map((menu) => {
            const day = toDay(menu.date);
            return (
              <details className="panel" key={day} open={day === today}>
                <summary>{dayName(day, today)}</summary>
                <div className="meals">
                  {sortedMeals(menu).map((meal) => (
                    <article className="meal" key={meal.type}>
                      <h4>{MEAL_LABELS[meal.type]}</h4>
                      <Dishes dishes={meal.dishes} />
                      <RatingForm
                        date={day}
                        mealType={meal.type}
                        saved={ratings.get(keyOf(day, meal.type))}
                        label={`${MEAL_LABELS[meal.type].toLowerCase()} on ${dayLabel(day)}`}
                      />
                    </article>
                  ))}
                </div>
              </details>
            );
          })
        )
      }
    </LoadState>
  );
}

export default function StudentHome() {
  const today = todayInKolkata();

  return (
    <div className="stack">
      <h1>Mess menu</h1>
      <h2>This week</h2>
      <Week today={today} />
      <h2>Rate recent meals</h2>
      <RecentMeals today={today} />
    </div>
  );
}
