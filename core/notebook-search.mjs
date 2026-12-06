import { normalizeLibrarySearch } from './library-search.mjs';

export function notebookAttrs(esc, {text, schools = [], states = [], favorite = false}) {
  const fields = [...text, ...schools].filter(Boolean).join(' ');
  return 'data-book-item data-search="'+esc(normalizeLibrarySearch(fields))+'" data-school="'+
    esc(schools.filter(Boolean).join('|'))+'" data-status="'+esc(states.filter(Boolean).join(' '))+
    '" data-fav="'+Number(Boolean(favorite))+'"';
}

export function notebookMatches(row, tokens, school, status, favoriteOnly) {
  return tokens.every(token => row.search.includes(token)) &&
    (!school || row.school.split('|').includes(school)) &&
    (!status || row.status.split(' ').includes(status)) &&
    (!favoriteOnly || row.fav === '1');
}
