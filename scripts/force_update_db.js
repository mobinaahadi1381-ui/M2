import fs from 'fs';

const optimalCovers = JSON.parse(fs.readFileSync('./scripts/optimal_taaghche_covers.json', 'utf8'));
const db = JSON.parse(fs.readFileSync('./data/library_db.json', 'utf8'));

let updated = 0;
db.books = db.books.map(b => {
  const match = optimalCovers.find(c => c.id === b.id || c.title === b.title);
  if (match && match.coverUrl) {
    updated++;
    return {
      ...b,
      coverUrl: match.coverUrl,
      coverSource: match.taaghcheId ? `https://taaghche.com/book/${match.taaghcheId}` : b.coverSource,
      taaghcheId: match.taaghcheId,
    };
  }
  return b;
});

fs.writeFileSync('./data/library_db.json', JSON.stringify(db, null, 2));
console.log(`Updated ${updated} books in library_db.json`);
