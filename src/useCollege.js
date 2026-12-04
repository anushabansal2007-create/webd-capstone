import { useEffect, useState } from 'react';
import api from './api';

// The college name comes from the backend (COLLEGE_NAME in backend/.env) so it is configured in one place.
let cached = null;
export function useCollege() {
  const [name, setName] = useState(cached || '');
  useEffect(() => {
    if (cached) return;
    api.get('/college').then((r) => { cached = r.data.name; setName(cached); }).catch(() => {});
  }, []);
  return name;
}
