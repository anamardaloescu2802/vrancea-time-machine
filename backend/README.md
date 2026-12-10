# Backend

```bash
cd backend
npm install
npm start     # http://localhost:3000
```

Fisierul `.env` sta in `backend/` (vezi `.env.example`).

Cont admin (SQL Editor in Supabase):

```sql
update public.profiles set role = 'admin'
where user_id = (select id from auth.users where email = 'email@exemplu.ro');
```
