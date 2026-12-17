-- 05_car_photos.sql: miejsce na zdjęcia aut (Supabase Storage).
-- Odczyt: publiczny link z losową nazwą pliku. Zapis: tylko akcja serwerowa
-- administratora kluczem serwisowym, bo nie ma żadnej zasady RLS dla zapisu.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos', 'car-photos', true, 1000000, array['image/jpeg'])
on conflict (id) do nothing;
