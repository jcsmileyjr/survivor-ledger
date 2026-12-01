// Loads the two data files. In the browser this uses fetch(). Tests build the same object from files.

export const buildData = (game, events) => ({ ...game, ev: events });

export async function loadData(base = './data/') {
  const [game, events] = await Promise.all(
    ['game_data.json', 'events.json'].map((f) => fetch(base + f).then((r) => {
      if (!r.ok) throw new Error('Could not load ' + f);
      return r.json();
    })),
  );
  return buildData(game, events);
}
