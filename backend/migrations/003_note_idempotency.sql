BEGIN;

CREATE TABLE public.note_creation_requests (
    auth_id UUID NOT NULL,
    idempotency_key UUID NOT NULL,
    request_hash CHAR(64) NOT NULL,
    response_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (auth_id, idempotency_key),

    CONSTRAINT fk_note_creation_user
        FOREIGN KEY (auth_id)
        REFERENCES public.users(auth_id)
        ON DELETE CASCADE
);

GRANT SELECT, INSERT, UPDATE
ON public.note_creation_requests
TO notes_app_user;

COMMIT;
