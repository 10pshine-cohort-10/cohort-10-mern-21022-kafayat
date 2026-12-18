BEGIN;

ALTER TABLE public.users
ADD COLUMN auth_id UUID NOT NULL
DEFAULT gen_random_uuid();

ALTER TABLE public.users
ADD CONSTRAINT users_auth_id_unique
UNIQUE (auth_id);

COMMIT;