import fs from 'fs';

const optimalCovers = JSON.parse(fs.readFileSync('./scripts/optimal_taaghche_covers.json', 'utf8'));

// 1. Update data/library_db.json
const dbPath = './data/library_db.json';
if (fs.existsSync(dbPath)) {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  let updatedCount = 0;

  db.books = (db.books || []).map(book => {
    const matched = optimalCovers.find(c => c.id === book.id);
    if (matched && matched.coverUrl) {
      updatedCount++;
      return {
        ...book,
        coverUrl: matched.coverUrl,
        coverSource: matched.taaghcheId ? `https://taaghche.com/book/${matched.taaghcheId}` : book.coverSource,
        taaghcheId: matched.taaghcheId || book.taaghcheId,
      };
    }
    return book;
  });

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log(`Updated ${updatedCount} books in ${dbPath}`);
}

// 2. Update server/seedData.ts
const seedPath = './server/seedData.ts';
let seedContent = fs.readFileSync(seedPath, 'utf8');

optimalCovers.forEach(item => {
  if (!item.coverUrl) return;
  // Match the book block by title or id and replace coverUrl
  // e.g., id: 'book-1', ... coverUrl: '...'
  const idRegex = new RegExp(`(id:\\s*'${item.id}'[\\s\\S]*?coverUrl:\\s*')([^']+)(')`, 'g');
  seedContent = seedContent.replace(idRegex, `$1${item.coverUrl}$3`);
});

fs.writeFileSync(seedPath, seedContent);
console.log(`Updated seedData.ts with new Taaghche covers!`);
