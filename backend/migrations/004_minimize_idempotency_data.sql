BEGIN;

ALTER TABLE public.note_creation_requests
ADD COLUMN note_id INTEGER;

UPDATE public.note_creation_requests
SET note_id = (response_data->>'id')::INTEGER
WHERE response_data IS NOT NULL;

ALTER TABLE public.note_creation_requests
DROP COLUMN response_data;

COMMIT;